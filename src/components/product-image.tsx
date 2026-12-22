import { Motif } from './book'
const art: Record<string, string> = { uniforms: 'backpack', patches: 'star', guidebooks: 'book', supplies: 'compass', merchandise: 'leaf' }
export function ProductImage({ path, category = '' }: { path: string | null; category?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <div className="rounded-xl bg-pale aspect-[4/3] grid place-items-center overflow-hidden">{path ? <img src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalog/${path}`} alt="" loading="lazy" className="w-full h-full object-cover" /> : <Motif name={art[category] ?? 'leaf'} size={96} />}</div>
}
