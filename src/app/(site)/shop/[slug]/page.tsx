import Link from 'next/link'
import { notFound } from 'next/navigation'
import { addToCart } from '@/app/actions/commerce'
import { Form } from '@/components/form'
import { ProductImage } from '@/components/product-image'
import { Input, Select } from '@/components/ui'
import { getViewer } from '@/lib/auth'
import { money } from '@/lib/format'
import { db } from '@/lib/supabase/server'
const load = async (slug: string) => (await (await db()).from('products').select('*, product_categories(slug, name), product_variants(*)').eq('slug', slug).eq('status', 'active').is('badge_id', null).maybeSingle()).data
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) { const p = await load((await params).slug); return { title: p?.name ?? 'Shop', description: p?.description.slice(0, 150) } }
export default async function Product({ params }: { params: Promise<{ slug: string }> }) {
  const [p, me] = await Promise.all([load((await params).slug), getViewer()])
  if (!p) notFound()
  const v = p.product_variants.filter(x => x.active && x.stock > 0).sort((a, b) => a.price_cents - b.price_cents)
  return <div className="wrap band grid gap-10 md:grid-cols-2"><ProductImage path={p.image_path} category={p.product_categories?.slug} /><div className="grid gap-4 content-start"><p><Link className="link" href={`/shop?category=${p.product_categories?.slug}`}>{p.product_categories?.name}</Link></p><h1>{p.name}</h1><p className="whitespace-pre-line text-lg">{p.description}</p>{!v.length ? <p className="tag tag-sand w-fit">Sold out</p> : !me ? <><strong className="font-serif text-2xl">{money(v[0].price_cents)}</strong><Link className="btn w-fit" href={`/login?next=/shop/${p.slug}`}>Log in to buy</Link></> : me.isChild ? <p>Ask your parent to order this.</p> : <><Form action={addToCart} submit="Add to basket" className="grid gap-4 max-w-sm"><Select label="Choice" name="variant" options={v.map(x => [x.id, `${x.name}, ${money(x.price_cents)}${x.stock < 5 ? ` (${x.stock} left)` : ''}`])} /><Input label="How many?" name="quantity" type="number" min={1} max={50} defaultValue={1} /></Form><Link className="link w-fit" href="/cart">Go to basket</Link></>}</div></div>
}
