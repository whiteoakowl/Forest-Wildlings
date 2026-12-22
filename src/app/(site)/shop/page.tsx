import Link from 'next/link'
import { ShoppingBasket } from 'lucide-react'
import { addToCart } from '@/app/actions/commerce'
import { Patch } from '@/components/badge'
import { Form } from '@/components/form'
import { ProductImage } from '@/components/product-image'
import { Hero } from '@/components/site-header'
import { Empty } from '@/components/ui'
import { getViewer } from '@/lib/auth'
import { money, stages } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export const metadata = { title: 'Shop', description: 'Forest Wildlings uniforms, patches, guidebooks and supplies.' }
export default async function Shop({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams, me = await getViewer(), s = await db()
  const [{ data: cats }, { data }, { data: earned }] = await Promise.all([s.from('product_categories').select('*').order('id'), s.from('products').select('*, product_categories(slug, name), product_variants(*)').eq('status', 'active').order('name'), me?.familyId ? s.from('earned_badges').select('id, badge_id, badge_name, stage, badges(motif, badge_categories(color)), children!inner(first_name, family_id)').eq('children.family_id', me.familyId).eq('patch_status', 'eligible') : Promise.resolve({ data: [] })])
  const list = (data ?? []).filter(p => !p.badge_id && (!category || p.product_categories?.slug === category) && p.product_variants.some(v => v.active)), patches = (data ?? []).filter(p => p.badge_id)
  return <><Hero title="Shop" action={me && !me.isChild && <Link className="btn btn-line" href="/cart"><ShoppingBasket size={18} aria-hidden />Basket</Link>}>Useful things, made to last. Badge patches are sold only when a child has earned them.</Hero><div className="wrap band grid gap-10">
    <nav aria-label="Categories" className="flex flex-wrap gap-2">{[{ slug: '', name: 'Everything' }, ...(cats ?? [])].map(c => <Link key={c.slug} className={`btn btn-sm ${(category ?? '') === c.slug ? '' : 'btn-line'}`} aria-current={(category ?? '') === c.slug ? 'page' : undefined} href={c.slug ? `/shop?category=${c.slug}` : '/shop'}>{c.name}</Link>)}</nav>
    {(!category || category === 'patches') && <section className="grid gap-4"><h2>Earned patches</h2>{!me || me.isChild ? <p className="muted">{me ? 'Ask your parent to order your patches.' : <><Link className="link" href="/login?next=/shop?category=patches">Log in</Link> as a parent to order patches your child has earned.</>}</p> : earned?.length ? <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{earned.map(e => { const v = patches.find(p => p.badge_id === e.badge_id)?.product_variants.find(x => x.active); return <li key={e.id} className="card grid gap-3 justify-items-center text-center"><Patch motif={e.badges?.motif ?? 'leaf'} color={e.badges?.badge_categories?.color} stage={e.stage} size={110} /><h3>{e.badge_name}</h3><p className="muted">{stages[e.stage]}, earned by {e.children.first_name}</p>{v && v.stock > 0 ? <><strong>{money(v.price_cents)}</strong><Form action={addToCart} hidden={{ variant: v.id, earned: e.id }} submit="Add to basket" small /></> : <p className="tag tag-sand">Patch not in stock yet</p>}</li> })}</ul> : <p className="muted">No patches are waiting to be ordered.</p>}</section>}
    {list.length ? <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{list.map(p => { const prices = p.product_variants.filter(v => v.active).map(v => v.price_cents), lo = Math.min(...prices); return <li key={p.id}><Link href={`/shop/${p.slug}`} className="card block p-4! hover:border-forest"><ProductImage path={p.image_path} category={p.product_categories?.slug} /><h2 className="text-lg! mt-3">{p.name}</h2><p>{new Set(prices).size > 1 && 'From '}<strong>{money(lo)}</strong></p>{p.product_variants.every(v => v.stock < 1) && <p className="tag tag-sand">Sold out</p>}</Link></li> })}</ul> : category !== 'patches' && <Empty>The shelves are being stocked. Please look again soon.</Empty>}</div></>
}
