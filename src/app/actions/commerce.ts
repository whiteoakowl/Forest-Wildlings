'use server'
import { redirect } from 'next/navigation'
import { action, explain, id, z } from '@/lib/action'
import { NO_PAYMENTS, site, stripe } from '@/lib/stripe'
import { slot, SLOW_DOWN } from '@/lib/guard'
import { report } from '@/lib/report'
import { adminDb } from '@/lib/supabase/server'

export const addToCart = action(z.object({ variant: id, earned: id.optional(), quantity: z.coerce.number().int().min(1).max(50).default(1) }), async (d, { s, me }) => {
  if (me.isChild) return { error: 'Please ask your parent to order this.' }
  let q = s.from('cart_items').select('id, quantity').eq('variant_id', d.variant)
  q = d.earned ? q.eq('earned_badge_id', d.earned) : q.is('earned_badge_id', null)
  const { data: have } = await q.maybeSingle()
  if (have) return d.earned ? { ok: 'Already in your basket' } : s.from('cart_items').update({ quantity: Math.min(50, have.quantity + d.quantity) }).eq('id', have.id)
  return s.from('cart_items').insert({ variant_id: d.variant, earned_badge_id: d.earned, quantity: d.quantity })
}, 'Added to your basket')
export const setQuantity = action(z.object({ id, quantity: z.coerce.number().int().min(1).max(50) }), async (d, { s }) => s.from('cart_items').update({ quantity: d.quantity }).eq('id', d.id), 'Updated')
export const removeItem = action(z.object({ id }), async (d, { s }) => s.from('cart_items').delete().eq('id', d.id), 'Removed')

/** Lets go of the stock and patches held by an unpaid checkout. Does nothing if it was in fact paid. */
async function release(order: { id: string; stripe_session_id: string | null }) {
  const st = stripe()
  if (order.stripe_session_id && st) {
    const session = await st.checkout.sessions.retrieve(order.stripe_session_id)
    if (session.status === 'complete') return
    if (session.status === 'open') await st.checkout.sessions.expire(session.id)
  }
  await adminDb().rpc('release_order', { p_order: order.id, p_status: 'cancelled' })
}
const BUSY = 'You already have a checkout open, or a payment is being confirmed. Please look again in a minute.'
export const checkout = action(z.object({}), async (_, { s, me }) => {
  if (me.isChild) return { error: 'Only an adult can check out.' }
  const st = stripe()
  if (!st) return { error: NO_PAYMENTS }
  if (!await slot('checkout', me.id, 12, 60)) return { error: SLOW_DOWN } // stolen cards are tested by trying many
  const { data: old } = await s.from('orders').select('id, stripe_session_id').eq('user_id', me.id).eq('status', 'pending')
  for (const o of old ?? []) await release(o)
  const made = await s.rpc('create_order')
  if (made.error) return made.error.code === '23505' ? { error: BUSY } : made
  const { data: o } = await s.from('orders').select('*, order_items(*)').eq('id', made.data).single()
  if (!o) return { error: 'We could not start the checkout. Please try again.' }
  let url: string | null = null
  try {
    const session = await st.checkout.sessions.create({
      mode: 'payment', customer_email: me.email, client_reference_id: o.id, metadata: { order_id: o.id }, payment_intent_data: { metadata: { order_id: o.id } },
      line_items: o.order_items.map(i => ({ quantity: i.quantity, price_data: { currency: o.currency, unit_amount: i.unit_cents, product_data: { name: i.description } } })),
      shipping_address_collection: { allowed_countries: ['US'] },
      shipping_options: [{ shipping_rate_data: { type: 'fixed_amount', display_name: 'Standard shipping', fixed_amount: { amount: o.shipping_cents, currency: o.currency } } }],
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      success_url: `${site()}/family/orders?paid=1`, cancel_url: `${site()}/cart?cancelled=1`,
    }, { idempotencyKey: `order-${o.id}` })
    await adminDb().from('orders').update({ stripe_session_id: session.id }).eq('id', o.id)
    url = session.url
  } catch (e) {
    await report('checkout', e)
    await adminDb().rpc('release_order', { p_order: o.id, p_status: 'cancelled' })
  }
  if (!url) return { error: 'We could not reach the payment service. Nothing was charged. Please try again.' }
  redirect(url)
})
export const cancelCheckout = action(z.object({ order: id }), async (d, { s, me }) => {
  const { data } = await s.from('orders').select('id, stripe_session_id').eq('id', d.order).eq('user_id', me.id).eq('status', 'pending').maybeSingle()
  if (data) await release(data)
}, 'Order cancelled')

export const startMembership = action(z.object({ plan: id }), async (d, { s, me }) => {
  if (me.isChild) return { error: 'Only an adult can buy a membership.' }
  const { data: p } = await s.from('membership_plans').select('*').eq('id', d.plan).eq('active', true).maybeSingle()
  if (!p) return { error: 'That plan is no longer offered.' }
  if (p.audience === 'group' && !me.leads.some(l => l.role === 'leader')) return { error: 'Group registration is paid by an approved group leader.' }
  if (p.audience === 'family' && !me.familyId) return { error: 'Set up your family first.' }
  const { data: have } = await s.from('subscriptions').select('id, stripe_customer_id, stripe_session_id, status, membership_plans!inner(audience)').eq('user_id', me.id)
  if (have?.some(x => ['active', 'trialing', 'past_due'].includes(x.status) && x.membership_plans.audience === p.audience)) return { error: 'You already have a membership. Manage it under Orders and membership.' }
  const st = stripe()
  if (!st) return { error: NO_PAYMENTS }
  if (!await slot('checkout', me.id, 12, 60)) return { error: SLOW_DOWN }
  // Close earlier unfinished checkouts, so nobody can pay twice from two open tabs.
  for (const x of have?.filter(h => h.status === 'incomplete') ?? []) {
    try {
      const open = x.stripe_session_id ? await st.checkout.sessions.retrieve(x.stripe_session_id) : null
      if (open?.status === 'complete') return { error: 'Your payment is being confirmed. Please look again in a minute.' }
      if (open?.status === 'open') await st.checkout.sessions.expire(open.id)
    } catch (e) { await report('membership', e); return { error: 'We could not reach the payment service. Nothing was charged. Please try again.' } }
    await adminDb().from('subscriptions').delete().eq('id', x.id).eq('status', 'incomplete')
  }
  const { data: row, error } = await adminDb().from('subscriptions').insert({ user_id: me.id, plan_id: p.id }).select('id').single()
  if (error) return { error: error.code === '23505' ? BUSY : explain(error) }
  const customer = have?.find(x => x.stripe_customer_id)?.stripe_customer_id, meta = { membership_id: row.id }
  let url: string | null = null
  try {
    const session = await st.checkout.sessions.create({
      mode: p.billing === 'once' ? 'payment' : 'subscription', ...(customer ? { customer } : { customer_email: me.email }), metadata: meta,
      ...(p.billing === 'once' ? { payment_intent_data: { metadata: meta }, ...(!customer && { customer_creation: 'always' as const }) } : { subscription_data: { metadata: meta } }),
      line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: p.price_cents, product_data: { name: `Forest Wildlings: ${p.name}` }, ...(p.billing !== 'once' && { recurring: { interval: p.billing as 'month' | 'year' } }) } }],
      expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
      success_url: `${site()}/family/orders?paid=1`, cancel_url: `${site()}/pricing`,
    }, { idempotencyKey: `membership-${row.id}` })
    await adminDb().from('subscriptions').update({ stripe_session_id: session.id }).eq('id', row.id)
    url = session.url
  } catch (e) { await report('membership', e); await adminDb().from('subscriptions').delete().eq('id', row.id) }
  if (!url) return { error: 'We could not reach the payment service. Nothing was charged. Please try again.' }
  redirect(url)
})
export const manageBilling = action(z.object({ customer: z.string().startsWith('cus_') }), async (d, { s, me }) => {
  const { data } = await s.from('subscriptions').select('id').eq('user_id', me.id).eq('stripe_customer_id', d.customer).limit(1), st = stripe()
  if (!data?.length || !st) return { error: st ? 'No membership was found.' : NO_PAYMENTS }
  let url = ''
  try { url = (await st.billingPortal.sessions.create({ customer: d.customer, return_url: `${site()}/family/orders` })).url } catch (e) { await report('billing', e); return { error: 'We could not open the billing page. Please try again.' } }
  redirect(url)
})
/** The form carries a one-time key, so pressing twice, or sending it again, refunds once. */
export const refund = action(z.object({ order: id, key: id, amount: z.union([z.literal(''), z.coerce.number().positive()]).default('') }), async (d, { s, me }) => {
  if (!me.perms.has('shop.manage')) return { error: 'You do not have permission to do that.' }
  const { data: o } = await s.from('orders').select('*').eq('id', d.order).maybeSingle(), st = stripe()
  if (!o?.stripe_payment_intent) return { error: 'This order has no payment to refund.' }
  if (!st) return { error: NO_PAYMENTS }
  const cents = d.amount === '' ? o.total_cents - o.refunded_cents : Math.round(d.amount * 100)
  if (cents < 1 || cents > o.total_cents - o.refunded_cents) return { error: 'That is more than is left to refund.' }
  try { await st.refunds.create({ payment_intent: o.stripe_payment_intent, amount: cents, metadata: { refunded_by: me.id } }, { idempotencyKey: `refund-${o.id}-${d.key}` }) } catch (e) { return { error: e instanceof Error ? e.message : 'The refund failed.' } }
}, 'Refund sent to Stripe. The order updates when Stripe confirms it.')
