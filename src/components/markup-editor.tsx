'use client'
import { useRef, useState } from 'react'
import { saveSection } from '@/app/actions/admin'
import { BookText } from './book'
import { Form } from './form'
const tools = [['Heading', '### Heading'], ['Bold', '**bold words**'], ['List', '- First\n- Second'], ['Steps', '1. First\n2. Next'], ['Tick list', '[ ] First\n[ ] Second'], ['Safety note', '! Safety advice'], ['Quote', '> Words to remember'], ['Writing lines', '~lines 4'], ['Drawing box', '~box Draw it here 200'], ['Table', '~table Date|What I saw x6'], ['Picture hunt', '~grid leaf:Leaf, bird:Bird, acorn:Acorn, snail:Snail'], ['Picture', '~art tree'], ['Coloring page', '~make scene\nfox-forest\n~end'], ['Word search', '~make search 12\nFOREST\nACORN\nRABBIT\n~end'], ['Chart with words', '~make chart\nPlant|Where|Seen\nFern| |[]\n~end']]
export function MarkupEditor({ book, s }: { book: string; s?: { id: string; title: string; body: string } }) {
  const [body, setBody] = useState(s?.body ?? ''), ref = useRef<HTMLTextAreaElement>(null)
  const add = (t: string) => { const e = ref.current!, a = e.selectionStart, before = body.slice(0, a), gap = before && !before.endsWith('\n') ? '\n' : ''; setBody(before + gap + t + '\n' + body.slice(e.selectionEnd)); e.focus() }
  return <Form action={saveSection} hidden={{ id: s?.id, book }} submit="Save chapter"><label className="field"><span>Chapter title</span><input className="input" name="title" required maxLength={140} defaultValue={s?.title} /></label><div role="group" aria-label="Insert" className="flex flex-wrap gap-2">{tools.map(([n, t]) => <button key={n} type="button" className="btn btn-sm btn-line" onClick={() => add(t)}>{n}</button>)}</div><div className="grid gap-5 xl:grid-cols-2 items-start"><label className="field"><span>Text</span><textarea ref={ref} name="body" className="input font-mono text-sm" rows={26} required value={body} onChange={e => setBody(e.target.value)} /></label><div><p className="font-bold mb-1">Preview</p><div className="card max-h-[42rem] overflow-auto" tabIndex={0} aria-label="Preview"><BookText body={body} /></div></div></div></Form>
}
