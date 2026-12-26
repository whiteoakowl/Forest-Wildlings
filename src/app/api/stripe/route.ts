import Stripe from 'stripe'
import { adminDb } from '@/lib/supabase/server'
import { report } from '@/lib/report'
import { stripe } from '@/lib/stripe'

const idOf = (x: string | { id: string } | null | undefined) => typeof x === 'string' ? x : x?.id ?? null
const iso = (n?: number | null) => n ? new Date(n * 1000).toISOString() : null
const must = (r: { error: { message: string } | null }) => { if (r.error) throw new Error(r.error.message) }

/** Stripe is the only thing that can mark anything as paid. Each event is handled once. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!secret) return new Response('Payments are not configured', { status: 503 })
  let ev: Stripe.Event
  try { ev = await (stripe() ?? new Stripe('sk_test_signature_check_only')).webhooks.constructEventAsync(await req.text(), req.headers.get('stripe-signature') ?? '', secret) } catch { return new Response('Bad signature', { status: 400 }) }
  const key = process.env.STRIPE_SECRET_KEY
  if (key && ev.livemode !== undefined && /_live_/.test(key) !== ev.livemode) return new Response('Test and live events do not mix', { status: 400 })
  // Claim, work, then mark done. A repeat is ignored only once the work is finished, so a crash halfway is retried, never lost.
  const a = adminDb(), claim = await a.from('stripe_events').insert({ id: ev.id, type: ev.type })
  if (claim.error) {
    if (claim.error.code !== '23505') return new Response('Try again', { status: 500 })
    const { data: was } = await a.from('stripe_events').select('done_at').eq('id', ev.id).maybeSingle()
    if (was?.done_at) return Response.json({ received: true, repeat: true })
    const { data: mine } = await a.from('stripe_events').update({ processed_at: new Date().toISOString() }).eq('id', ev.id).is('done_at', null).lt('processed_at', new Date(Date.now() - 60_000).toISOString()).select('id')
    if (!mine?.length) return new Response('Still working on it', { status: 503 })
  }
  try { await handle(ev); must(await a.from('stripe_events').update({ done_at: new Date().toISOString() }).eq('id', ev.id)) } catch (e) {
    await report(`stripe ${ev.type}`, e)
    await a.from('stripe_events').delete().eq('id', ev.id) // so Stripe's retry is processed
    return new Response('Try again', { status: 500 })
  }
  return Response.json({ received: true })
}

async function handle(ev: Stripe.Event) {
  const a = adminDb()
  switch (ev.type) {
    case 'checkout.session.completed': case 'checkout.session.async_payment_succeeded': {
      const c = ev.data.object
      if (c.payment_status === 'unpaid') return
      const pay = idOf(c.payment_intent)
      if (c.metadata?.order_id) {
        const { data: o, error } = await a.from('orders').select('*, order_items(variant_id)').eq('id', c.metadata.order_id).single()
        if (error) throw new Error(error.message)
        if (c.amount_total !== o.total_cents || c.currency !== o.currency) throw new Error(`Amount mismatch on order ${o.number}`)
        const { data: paid, error: e2 } = await a.from('orders').update({ status: 'paid', stripe_payment_intent: pay, shipping: JSON.parse(JSON.stringify(c.collected_information?.shipping_details ?? null)) }).eq('id', o.id).eq('status', 'pending').select('id')
        if (e2) throw new Error(e2.message)
        if (pay) must(await a.from('payments').upsert({ user_id: o.user_id, order_id: o.id, kind: 'order', amount_cents: c.amount_total, currency: o.currency, status: 'succeeded', stripe_ref: pay }, { onConflict: 'stripe_ref' }))
        if (paid.length) {
          await a.from('cart_items').delete().eq('user_id', o.user_id).in('variant_id', o.order_items.flatMap(i => i.variant_id ?? []))
          await a.from('notifications').insert({ user_id: o.user_id, title: `Thank you. Order ${o.number} is paid.`, href: '/family/orders' })
        } else if (o.status === 'cancelled' && pay) { // paid at the very moment it was released: give the money back
          must(await a.from('orders').update({ stripe_payment_intent: pay }).eq('id', o.id))
          await stripe()?.refunds.create({ payment_intent: pay }, { idempotencyKey: `late-${o.id}` })
        }
      } else if (c.metadata?.membership_id) {
        const once = c.mode === 'payment'
        const { data: m, error } = await a.from('subscriptions').update({ stripe_customer_id: idOf(c.customer), stripe_subscription_id: idOf(c.subscription), status: 'active' }).eq('id', c.metadata.membership_id).eq('status', 'incomplete').select('id, user_id')
        if (error) throw new Error(error.message)
        if (once && m[0] && pay) must(await a.from('payments').upsert({ user_id: m[0].user_id, subscription_id: m[0].id, kind: 'membership', amount_cents: c.amount_total ?? 0, currency: c.currency ?? 'usd', status: 'succeeded', stripe_ref: pay }, { onConflict: 'stripe_ref' }))
      }
      return
    }
    case 'checkout.session.expired': case 'checkout.session.async_payment_failed': {
      const c = ev.data.object
      if (c.metadata?.order_id) must(await a.rpc('release_order', { p_order: c.metadata.order_id, p_status: 'cancelled' }))
      if (c.metadata?.membership_id) must(await a.from('subscriptions').delete().eq('id', c.metadata.membership_id).eq('status', 'incomplete'))
      return
    }
    case 'customer.subscription.created': case 'customer.subscription.updated': case 'customer.subscription.deleted': {
      // Events can arrive out of order, so ask Stripe for the current state when we can.
      let x = ev.data.object
      const st = stripe()
      if (st) x = await st.subscriptions.retrieve(x.id)
      if (x.metadata.membership_id) must(await a.from('subscriptions').update({ stripe_subscription_id: x.id, stripe_customer_id: idOf(x.customer), status: x.status, cancel_at_period_end: x.cancel_at_period_end, current_period_end: iso(x.items.data[0]?.current_period_end) }).eq('id', x.metadata.membership_id))
      return
    }
    case 'invoice.paid': case 'invoice.payment_failed': {
      const v = ev.data.object, sub = v.parent?.subscription_details, ok = ev.type === 'invoice.paid'
      let q = a.from('subscriptions').select('id, user_id')
      if (sub?.metadata?.membership_id) q = q.eq('id', sub.metadata.membership_id); else if (idOf(sub?.subscription)) q = q.eq('stripe_subscription_id', idOf(sub?.subscription)!); else return
      const { data: m, error } = await q.maybeSingle()
      if (error || !m) throw new Error('Membership not found for invoice')
      must(await a.from('payments').upsert({ user_id: m.user_id, subscription_id: m.id, kind: 'membership', amount_cents: ok ? v.amount_paid : v.amount_due, currency: v.currency, status: ok ? 'succeeded' : 'failed', stripe_ref: v.id!, receipt_url: v.hosted_invoice_url }, { onConflict: 'stripe_ref' }))
      if (!ok) await a.from('notifications').insert({ user_id: m.user_id, title: 'Your membership payment did not go through. Please update your card.', href: '/family/orders' })
      return
    }
    case 'charge.succeeded': {
      const c = ev.data.object, pay = idOf(c.payment_intent)
      if (pay && c.receipt_url) await a.from('payments').update({ receipt_url: c.receipt_url }).eq('stripe_ref', pay)
      return
    }
    case 'charge.dispute.created': // a bank is taking the money back, and there is a deadline to answer
      must(await a.rpc('notify_staff', { p_perm: 'shop.manage', p_title: 'A payment is disputed. Answer it in Stripe before the deadline.', p_href: '/admin/payments' }))
      return
    case 'charge.refunded': {
      const c = ev.data.object, pay = idOf(c.payment_intent)
      if (!pay) return
      const { data: o } = await a.from('orders').select('*').eq('stripe_payment_intent', pay).maybeSingle()
      const { data: p } = await a.from('payments').select('user_id, subscription_id').eq('stripe_ref', pay).maybeSingle()
      if (!o && !p) return
      must(await a.from('payments').upsert({ user_id: o?.user_id ?? p?.user_id, order_id: o?.id, subscription_id: p?.subscription_id, kind: 'refund', amount_cents: -c.amount_refunded, currency: c.currency, status: 'succeeded', stripe_ref: `refund_${pay}` }, { onConflict: 'stripe_ref' }))
      if (o) {
        must(await a.from('orders').update({ refunded_cents: c.amount_refunded }).eq('id', o.id))
        if (c.amount_refunded >= o.total_cents) { // stock returns only if it never shipped
          must(await a.rpc('release_order', { p_order: o.id, p_status: 'refunded' }))
          must(await a.from('orders').update({ status: 'refunded' }).eq('id', o.id).neq('status', 'cancelled'))
        }
        await a.from('notifications').insert({ user_id: o.user_id, title: `A refund was made on order ${o.number}`, href: '/family/orders' })
      } else if (p?.subscription_id && c.refunded) must(await a.from('subscriptions').update({ status: 'canceled' }).eq('id', p.subscription_id).is('stripe_subscription_id', null))
    }
  }
}
