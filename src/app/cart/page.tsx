import Link from 'next/link'
import { cancelCheckout, checkout, removeItem, setQuantity } from '@/app/actions/commerce'
import { Form } from '@/components/form'
import { familyNav, Shell } from '@/components/shell'
import { Card, Empty, Input, PageHead } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
import { getSettings } from '@/lib/content'
import { money, sum } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Basket' }
export default async function Cart({ searchParams }: { searchParams: Promise<{ cancelled?: string }> }) {
  const me = await requireAdult(), s = await db(), { cancelled } = await searchParams
  const [{ data }, { data: held }, org] = await Promise.all([s.from('cart_items').select('*, product_variants(name, price_cents, stock, products(name)), earned_badges(children(first_name))').order('created_at'), s.from('orders').select('id, number').eq('user_id', me.id).eq('status', 'pending'), getSettings()])
  const sub = sum((data ?? []).map(i => i.quantity * (i.product_variants?.price_cents ?? 0)))
  return <Shell me={me} name="Family portal" nav={familyNav}><PageHead title="Your basket" />{cancelled && <p className="panel mb-4">Checkout was cancelled and nothing was charged. Your basket is still here.</p>}{held?.map(o => <div key={o.id} className="panel mb-4 flex flex-wrap gap-3 items-center justify-between"><span>Order {o.number} is waiting for payment and holding its items.</span><Form action={cancelCheckout} hidden={{ order: o.id }} submit="Cancel that order" small tone="line" /></div>)}
    {data?.length ? <div className="grid gap-6 lg:grid-cols-[1.7fr_1fr] items-start"><ul className="grid gap-3">{data.map(i => { const v = i.product_variants; if (!v?.products) return <li key={i.id} className="card p-4! flex flex-wrap items-center justify-between gap-4"><p>Something in your basket is no longer for sale. Remove it to check out.</p><Form action={removeItem} hidden={{ id: i.id }} submit="Remove" small tone="line" /></li>; return <li key={i.id} className="card p-4! flex flex-wrap items-end justify-between gap-4"><div><strong>{v.products.name}</strong><p className="muted">{i.earned_badges ? `Earned by ${i.earned_badges.children?.first_name}` : v.name}</p><p>{money(v.price_cents)} each</p>{v.stock < i.quantity && <p className="text-[#8a2f1d] font-bold">Only {v.stock} left</p>}</div><div className="flex flex-wrap items-end gap-2">{!i.earned_badge_id && <Form action={setQuantity} hidden={{ id: i.id }} submit="Update" small tone="line" className="flex items-end gap-2"><Input label="Quantity" name="quantity" type="number" min={1} max={50} defaultValue={i.quantity} className="w-24" /></Form>}<Form action={removeItem} hidden={{ id: i.id }} submit="Remove" small tone="line" /></div></li> })}</ul>
      <Card title="Total"><dl className="grid grid-cols-2 gap-2 mb-4"><dt>Items</dt><dd className="text-right">{money(sub)}</dd><dt>Shipping</dt><dd className="text-right">{money(org.shipping_cents)}</dd><dt className="font-bold">Total</dt><dd className="text-right font-bold">{money(sub + org.shipping_cents)}</dd></dl><Form action={checkout} submit="Check out" /><p className="muted text-sm mt-3">You will pay on Stripe’s secure page. We never see your card number. Items are held for about half an hour.</p></Card></div> : <Empty action={<Link className="btn" href="/shop">Visit the shop</Link>}>Your basket is empty.</Empty>}</Shell>
}
