import Link from 'next/link'
import { notFound } from 'next/navigation'
import { deleteSection } from '@/app/actions/admin'
import { Form } from '@/components/form'
import { MarkupEditor } from '@/components/markup-editor'
import { Card, More, PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Chapter({ params }: { params: Promise<{ id: string; section: string }> }) { await requirePerm('curriculum.manage'); const p = await params, { data: x } = await (await db()).from('guidebook_sections').select('*, guidebooks(title)').eq('id', p.section).eq('guidebook_id', p.id).maybeSingle(); if (!x) notFound(); return <><PageHead title={x.title} action={<Link className="btn btn-sm btn-line" href={`/admin/history/guidebook_sections/${x.id}`}>Version history</Link>}><Link className="link" href={`/admin/guidebooks/${p.id}`}>{x.guidebooks?.title}</Link></PageHead><Card><MarkupEditor key={x.body} book={p.id} s={x} /><More label="Delete this chapter"><Form action={deleteSection} hidden={{ id: x.id, book: p.id }} submit="Delete chapter" tone="line" confirm="Delete this chapter? You can bring it back from the book’s deleted chapters." /></More></Card></> }
