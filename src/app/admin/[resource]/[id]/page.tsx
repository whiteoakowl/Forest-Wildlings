import Link from 'next/link'
import { notFound } from 'next/navigation'
import { copyBook, moveSection, saveRequirement, saveVariant } from '@/app/actions/admin'
import { Form } from '@/components/form'
import { discardBook } from '@/app/actions/books'
import { Patch } from '@/components/badge'
import { BadgeSwitch } from '@/components/badge-switch'
import { MarkupEditor } from '@/components/markup-editor'
import { RowForm } from '@/components/row-form'
import { Card, Check, Input, More, PageHead, Select, Status } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { money, stages } from '@/lib/format'
import { resources } from '@/lib/resources'
import { db } from '@/lib/supabase/server'
export default async function Row({ params }: { params: Promise<{ resource: string; id: string }> }) {
  const { resource, id } = await params, r = Object.hasOwn(resources, resource) ? resources[resource] : null
  if (!r) notFound()
  await requirePerm(r.perm)
  if (id === 'new') { if (!r.create) notFound(); return <><PageHead title={`New ${r.one}`} /><Card><RowForm resource={resource} /></Card></> }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const s = await db(), { data: row } = await (s as any).from(r.table).select('*').eq(r.pk ?? 'id', id).maybeSingle()
  if (!row) notFound()
  const slug = String(row.slug ?? '')
  return <><PageHead title={resource === 'badges' ? <span className="flex flex-wrap items-center gap-4"><Patch motif={row.motif} color={(await s.from('badge_categories').select('color').eq('id', row.category_id).maybeSingle()).data?.color} size={104} art={row.artwork_path} />{row.name}</span> : String(row[r.name])} action={<div className="flex flex-wrap gap-2">{resource === 'badges' && <BadgeSwitch id={id} status={row.status} name={row.name} />}{r.history && <Link className="btn btn-sm btn-line" href={`/admin/history/${r.table}/${id}`}>Version history</Link>}{resource === 'badges' && <a className="btn btn-sm btn-line" href={`/api/pdf/badge/${slug}`} target="_blank">Preview PDF</a>}{resource === 'guidebooks' && <><Link className="btn btn-sm btn-line" href={`/library/${slug}`}>Read</Link><a className="btn btn-sm btn-line" href={`/api/pdf/book/${slug}`} target="_blank">Preview PDF</a></>}</div>}>{row.status && <Status s={row.status === 'retired' ? 'archived' : row.status} />}</PageHead>
    <div className="grid gap-6">{resource === 'guidebooks' && <Chapters book={id} />}{resource === 'badges' && <div id="requirements" className="scroll-mt-20"><Requirements badge={id} /></div>}{resource === 'products' && <Variants product={id} patch={!!row.badge_id} />}
      <Card title={resource === 'guidebooks' ? 'Book details, review and publishing' : 'Details'}><RowForm resource={resource} row={row} /></Card>
      {resource === 'guidebooks' && <Card title="Prepare a new edition"><p className="mb-4 max-w-prose">Changes to a published book appear at once. For a large revision, make a draft copy, edit it in peace, publish it, then archive this one.</p><Form action={copyBook} hidden={{ id }} submit="Make a draft copy" tone="line" /></Card>}</div></>
}
async function Chapters({ book }: { book: string }) {
  const { data } = await (await db()).from('guidebook_sections').select('id, title, body').eq('guidebook_id', book).order('position'), { data: d } = await (await db()).from('guidebook_drafts').select('waiting').eq('guidebook_id', book).maybeSingle()
  return <Card title={`Chapters (${data?.length ?? 0})`} action={<Link className="link" href={`/admin/history/guidebook_sections/${book}`}>Deleted chapters</Link>}><div className="panel flex flex-wrap items-center justify-between gap-3 mb-4"><p className="max-w-prose">{d?.waiting ? 'You have changes that are not in the book yet.' : 'Move chapters, words and pictures around by dragging.'}</p><div className="flex flex-wrap gap-2 items-center"><Link className="btn" href={`/admin/guidebooks/${book}/edit`}>{d?.waiting ? 'Carry on editing' : 'Open the book editor'}</Link>{d?.waiting && <Form action={discardBook} hidden={{ id: book }} submit="Throw the draft away" tone="line" confirm="Throw away every change that is not in the book yet? The book itself stays as it is." />}</div></div><ol className="grid gap-2">{data?.map((x, i) => <li key={x.id} className="panel p-3! flex flex-wrap items-center justify-between gap-2"><Link className="link" href={`/admin/guidebooks/${book}/${x.id}`}>{i + 1}. {x.title}</Link><div className="flex items-center gap-2"><span className="muted text-sm">{x.body.split(/\s+/).length} words</span>{i > 0 && <Form action={moveSection} hidden={{ id: x.id, by: -1 }} submit="Up" small tone="line" />}{i < data.length - 1 && <Form action={moveSection} hidden={{ id: x.id, by: 1 }} submit="Down" small tone="line" />}</div></li>)}</ol><More label="Add a chapter"><MarkupEditor book={book} /></More></Card>
}
async function Requirements({ badge }: { badge: string }) {
  const { data } = await (await db()).from('badge_requirements').select('*').eq('badge_id', badge).order('position'), order = Object.keys(stages)
  const row = (q?: NonNullable<typeof data>[number]) => <Form action={saveRequirement} hidden={{ id: q?.id, badge }} submit={q ? 'Save' : 'Add requirement'} small tone={q && 'line'} reset={!q} className="grid gap-3 sm:grid-cols-[9rem_6rem_1fr] items-end"><Select label="Stage" name="stage" options={stages} defaultValue={q?.stage} /><Input label="Order" name="position" type="number" min={1} max={99} defaultValue={q?.position ?? (data?.length ?? 0) + 1} /><Input label="Requirement" name="body" defaultValue={q?.body} required />{q && <Check name="retired" defaultChecked={q.retired}>Retired</Check>}</Form>
  return <Card title="Requirements"><p className="muted mb-4">Retire a requirement instead of removing it, so earlier records stay true. Badges already earned keep the wording they were earned under.</p><ul className="grid gap-4">{(data ?? []).toSorted((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage) || a.position - b.position).map(q => <li key={q.id} className={`panel p-4! ${q.retired ? 'opacity-60' : ''}`}>{row(q)}<Link className="link text-sm" href={`/admin/history/badge_requirements/${q.id}`}>History</Link></li>)}</ul><More label="Add a requirement">{row()}</More></Card>
}
async function Variants({ product, patch }: { product: string; patch: boolean }) {
  const { data } = await (await db()).from('product_variants').select('*').eq('product_id', product).order('name')
  const row = (v?: NonNullable<typeof data>[number]) => <Form action={saveVariant} hidden={{ id: v?.id, product }} submit={v ? 'Save' : 'Add choice'} small reset={!v} className="grid gap-3 sm:grid-cols-4 items-end"><Input label="Size or choice" name="name" defaultValue={v?.name ?? 'Standard'} required /><Input label="Stock code" name="sku" defaultValue={v?.sku} required /><Input label="Price in dollars" name="price" type="number" step="0.01" min="0.5" defaultValue={v ? (v.price_cents / 100).toFixed(2) : ''} required /><Input label="In stock" name="stock" type="number" min={0} defaultValue={v?.stock ?? 0} required /><Check name="active" defaultChecked={v?.active ?? true}>For sale</Check></Form>
  return <Card title="Choices, prices and stock">{patch && <p className="muted mb-3">This is an earned patch. Only a parent whose child holds the badge can order it.</p>}<ul className="grid gap-4">{data?.map(v => <li key={v.id} className="panel p-4!">{row(v)}<p className="muted text-sm">{money(v.price_cents)}, {v.stock} in stock</p></li>)}</ul><More label="Add a choice">{row()}</More></Card>
}
