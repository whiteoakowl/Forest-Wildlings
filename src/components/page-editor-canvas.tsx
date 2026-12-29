'use client'
import '@puckeditor/core/no-external.css'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import Link from 'next/link'
import { FieldLabel, Puck, RichTextMenu, type Config, type Data, type Field as PuckField } from '@puckeditor/core'
import { ArrowLeft, Eye, Link2, Save, Send } from 'lucide-react'
import { savePage } from '@/app/actions/pages'
import { browserDb } from '@/lib/supabase/client'
import { Live, views, type P } from '@/site/blocks'
import { blocks, goodLink, imageUrl, pageNames, type Field } from '@/site/spec'
import { clean } from './file-field'
import type { EditorProps } from './page-editor'

type Ctx = { save: (publish?: boolean) => Promise<boolean>; look: () => void; leave: (e: React.MouseEvent) => void; state: string; busy: boolean; path: string }
const Actions = createContext<Ctx>(null!)

function LinkField({ value, onChange, label }: { value?: string; onChange: (v: string) => void; label: string }) {
  const v = value ?? '', bad = !!v && !goodLink(v)
  return <FieldLabel label={label}><input className="input" list="site-addresses" value={v} aria-invalid={bad} placeholder="Choose a page or type an address" onChange={e => onChange(e.target.value.trimStart())} /><small role="status">{bad ? 'Start with / for a page here, or https:// for another site.' : ''}</small></FieldLabel>
}
function ImageField({ value, onChange, label }: { value?: string; onChange: (v: string) => void; label: string }) {
  const [msg, setMsg] = useState(''), [ok, setOk] = useState(false), [old, setOld] = useState<string[] | null>(null)
  const add = async (f?: File) => {
    if (!f) return
    setMsg('Uploading…')
    try {
      const body = await clean(f), name = `${crypto.randomUUID()}.jpg`
      if (body.size > 5e6) return setMsg('That picture is too large. Please choose one under 5 MB.')
      const { error } = await browserDb().storage.from('site-images').upload(name, body, { contentType: 'image/jpeg' })
      if (error) throw error
      onChange(name); setMsg('Added'); setOld(null)
    } catch { setMsg('That picture could not be uploaded. Please try a JPG or PNG.') }
  }
  const show = async () => { setMsg('Looking…'); const { data, error } = await browserDb().storage.from('site-images').list('', { limit: 200, sortBy: { column: 'created_at', order: 'desc' } }); setOld((data ?? []).map(x => x.name)); setMsg(error ? 'The pictures could not be loaded.' : data?.length ? '' : 'No pictures yet.') }
  // eslint-disable-next-line @next/next/no-img-element -- small previews inside the editor
  const pic = (n: string, c: string) => <img src={imageUrl(n)} alt="" className={c} />
  return <FieldLabel label={label} el="div"><div className="grid gap-3">
    {value && <div className="grid gap-2 justify-items-start">{pic(value, 'rounded-lg max-h-40')}<button type="button" className="link" onClick={() => onChange('')}>Take this picture off</button></div>}
    <label className="check text-sm"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} /><span>No child can be recognized in this picture, or their family has said yes to public photos.</span></label>
    <input className="input" type="file" aria-label={`Upload: ${label}`} accept="image/jpeg,image/png,image/webp" disabled={!ok} onChange={e => add(e.target.files?.[0])} />
    <button type="button" className="btn btn-sm btn-line" onClick={() => old ? setOld(null) : show()}>{old ? 'Hide pictures' : 'Use one already uploaded'}</button>
    {!!old?.length && <ul className="grid grid-cols-3 gap-2 max-h-64 overflow-auto">{old.map((n, i) => <li key={n}><button type="button" aria-label={`Picture ${i + 1}`} onClick={() => { onChange(n); setOld(null) }}>{pic(n, 'rounded aspect-square object-cover w-full')}</button></li>)}</ul>}
    <small role="status">{msg}</small></div></FieldLabel>
}
type Tools = { children: ReactNode; editor: { isActive: (n: string) => boolean; getAttributes: (n: string) => Record<string, string>; chain: () => unknown } | null; readOnly: boolean }
const Words = ({ children, editor, readOnly }: Tools) => <RichTextMenu>{children}<RichTextMenu.Group><RichTextMenu.Control title="Link" active={!!editor?.isActive('link')} disabled={readOnly} icon={<Link2 size={16} />} onClick={() => {
  if (!editor) return
  const to = window.prompt('Where should these words go? Use / for a page here, such as /groups, or a full https:// address. Leave it empty to take the link off.', editor.getAttributes('link').href ?? '')
  if (to === null) return
  if (to && !goodLink(to.trim())) return window.alert('That address will not work. Start with / for a page here, or https:// for another site.')
  const c = editor.chain() as { focus: () => { extendMarkRange: (m: string) => { setLink: (a: object) => { run: () => void }; unsetLink: () => { run: () => void } } } }, r = c.focus().extendMarkRange('link')
  if (to) r.setLink({ href: to.trim() }).run(); else r.unsetLink().run()
}} /></RichTextMenu.Group></RichTextMenu>
const Bar = () => <RichTextMenu.Group><RichTextMenu.HeadingSelect /><RichTextMenu.ListSelect /><RichTextMenu.Bold /><RichTextMenu.Italic /><RichTextMenu.Underline /><RichTextMenu.AlignSelect /></RichTextMenu.Group>

function field(f: Field): PuckField {
  switch (f.k) {
    case 'text': return { type: 'text', label: f.l, contentEditable: f.inline }
    case 'area': return { type: 'textarea', label: f.l, contentEditable: f.inline }
    case 'rich': return { type: 'richtext', label: f.l, contentEditable: true, options: { code: false, codeBlock: false, heading: { levels: [2, 3, 4] }, link: { openOnClick: false, autolink: false } }, renderMenu: p => <Words {...p as unknown as Tools}><Bar /></Words>, renderInlineMenu: p => <Words {...p as unknown as Tools}><Bar /></Words> }
    case 'pick': return { type: f.o.length < 4 ? 'radio' : 'select', label: f.l, options: f.o.map(([value, label]) => ({ value, label })) }
    case 'link': return { type: 'custom', label: f.l, render: p => <LinkField label={f.l} value={p.value} onChange={p.onChange} /> }
    case 'image': return { type: 'custom', label: f.l, render: p => <ImageField label={f.l} value={p.value} onChange={p.onChange} /> }
    case 'slot': return { type: 'slot' }
    case 'list': return { type: 'array', label: f.l, max: f.max, defaultItemProps: f.d, getItemSummary: (i: Record<string, string>, n) => i[f.one] || `${f.l} ${(n ?? 0) + 1}`, arrayFields: Object.fromEntries(Object.entries(f.f).map(([k, g]) => [k, field(g)])) } as PuckField
  }
}
const holdsMain = (d: unknown) => JSON.stringify(d).includes('"type":"Main"')
function config(parts: Record<string, ReactNode>, own: boolean, main?: string): Config {
  const groups = [...new Set(Object.values(blocks).map(b => b.group))].filter(g => g !== 'This page')
  return {
    categories: { ...Object.fromEntries(groups.map((g, i) => [g, { title: g, components: Object.keys(blocks).filter(t => blocks[t].group === g), defaultExpanded: i < 2 }])), other: { visible: false } },
    root: {
      fields: { title: { type: 'text', label: 'Page name, shown in browser tabs and searches' }, description: { type: 'textarea', label: 'A sentence about the page, for search engines' }, ...(own && { menu: { type: 'radio', label: 'Show in the menus', options: [{ value: 'none', label: 'No' }, { value: 'top', label: 'Top, under More' }, { value: 'bottom', label: 'Bottom' }] } }) },
      render: ({ children }: { children?: ReactNode }) => <div className="page-root min-h-screen">{children}</div>,
    },
    components: Object.fromEntries(Object.entries(blocks).map(([type, b]) => [type, {
      label: type === 'Main' ? `Working part: ${main}` : b.l, fields: Object.fromEntries(Object.entries(b.f).map(([k, f]) => [k, field(f)])), defaultProps: structuredClone(b.d),
      ...(type === 'Main' ? { permissions: { delete: false, duplicate: false } } : Object.values(b.f).some(f => f.k === 'slot') ? { resolvePermissions: (d: unknown) => holdsMain(d) ? { delete: false, duplicate: false } : {} } : {}),
      render: (props: Record<string, unknown>) => {
        const p = props as unknown as P, View = views[type]
        if (!View) return <Live p={p} full={type === 'NextEvents' && !!parts[type]}><div inert>{parts[type] ?? <p className="rounded-xl border-2 border-dashed border-sage p-6 text-center muted">{b.l}: nothing to show just now, so visitors see nothing here.</p>}</div></Live>
        return <View p={p} edit slot={(name, className = '') => { const S = props[name] as ComponentType<{ className: string; minEmptyHeight: number }>; return <S className={`slot ${className}`} minEmptyHeight={64} /> }} />
      },
    }])),
  } as Config
}
function Header({ children }: { children?: ReactNode }) {
  const a = useContext(Actions)
  void children
  return <><span role="status" className="text-sm max-w-52 self-center">{a.state}</span>
    <button type="button" className="btn btn-sm btn-line" disabled={a.busy} onClick={() => a.save()}><Save size={16} aria-hidden />Save draft</button>
    <button type="button" className="btn btn-sm btn-line" disabled={a.busy} onClick={a.look}><Eye size={16} aria-hidden />Preview</button>
    <button type="button" className="btn btn-sm btn-clay" disabled={a.busy} onClick={() => a.save(true)}><Send size={16} aria-hidden />Publish</button>
    <Link href="/admin/pages" className="btn btn-sm btn-line" onClick={a.leave}><ArrowLeft size={16} aria-hidden />Close</Link></>
}
/** Links and forms inside the page being edited must not carry the editor away. */
function Frame({ children, document: d }: { children: ReactNode; document?: Document }) {
  useEffect(() => {
    if (!d) return
    const stop = (e: Event) => { if (e.type === 'submit' || (e.target as Element)?.closest?.('a[href]')) e.preventDefault() }
    d.addEventListener('click', stop, true); d.addEventListener('submit', stop, true)
    return () => { d.removeEventListener('click', stop, true); d.removeEventListener('submit', stop, true) }
  }, [d])
  return <>{children}</>
}
const overrides = { headerActions: Header, iframe: Frame }
// The library's own words, where plainer ones help.
const words = { 'plugin-fields': 'Settings', 'plugin-outline': 'List', 'outline-header-title': 'Everything on this page', 'action-selectparent': 'Choose the block around this one', 'action-duplicate': 'Copy', 'header-undo': 'Undo', 'header-redo': 'Redo', 'field-arrayitem-duplicate': 'Copy' }
const viewports = [{ width: 390, label: 'Phone', icon: 'Smartphone' as const }, { width: 820, label: 'Tablet', icon: 'Tablet' as const }, { width: 1280, label: 'Computer', icon: 'Monitor' as const }]

export default function Canvas({ id, path, name, own, version, data, parts, main, others }: EditorProps) {
  const [state, setState] = useState(version ? 'Draft opened' : ''), [busy, setBusy] = useState(false), [wrong, setWrong] = useState<string[]>([])
  const now = useRef<Data>(data as unknown as Data), at = useRef(version), saved = useRef(JSON.stringify(data)), running = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const changed = () => JSON.stringify(now.current) !== saved.current
  const save = useCallback(async (publish = false) => {
    if (running.current) return false
    if (publish && !window.confirm(`Put this page on the public site now? Everyone will see it at ${path}.`)) return false
    clearTimeout(timer.current); running.current = true; setBusy(true); setWrong([]); setState(publish ? 'Publishing…' : 'Saving…')
    const sent = JSON.stringify(now.current)
    try {
      const r = await savePage({ id, version: at.current, data: sent, publish })
      if (r.version) { at.current = r.version; saved.current = sent }
      setWrong(r.problems ?? []); setState(r.error ?? (r.problems?.length ? 'Saved, but not published' : publish ? 'Published' : 'Draft saved'))
      return !r.error && !r.problems?.length
    } catch { setState('Not saved. Please check your connection and try again.'); return false }
    finally { running.current = false; setBusy(false) }
  }, [id, path])
  const change = useCallback((d: Data) => { now.current = d; if (!changed()) return; setState('Changes not saved yet'); clearTimeout(timer.current); timer.current = setTimeout(() => save(), 20000) }, [save])
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (changed()) e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => { window.removeEventListener('beforeunload', warn); clearTimeout(timer.current) }
  }, [])
  const made = useMemo(() => config(parts, own, main), [parts, own, main]), pages = useMemo<[string, string][]>(() => [...pageNames, ...others, ['/register', 'Join'], ['/login', 'Log in']], [others])
  const ctx = useMemo<Ctx>(() => ({
    save, state, busy, path,
    look: async () => { const tab = window.open('', '_blank'); if (!changed() || await save()) { const to = `/admin/pages/${id}/preview`; if (tab) tab.location.href = to; else setState('Your browser blocked the preview tab. Please allow it and try again.') } else tab?.close() },
    leave: e => { if (changed() && !window.confirm('Leave without saving your last changes?')) e.preventDefault() },
  }), [save, state, busy, path, id])
  return <div className="fixed inset-0 z-50 bg-white" role="region" aria-label="Page editor"><Actions.Provider value={ctx}>
    <datalist id="site-addresses">{pages.map(([p, t]) => <option key={p} value={p}>{t}</option>)}</datalist>
    {!!wrong.length && <div role="alert" className="absolute z-60 left-1/2 -translate-x-1/2 top-20 w-[min(32rem,calc(100vw-2rem))] card border-2 border-terracotta grid gap-3"><h2 className="text-lg!">Please put these right, then publish</h2><ul className="ticks">{wrong.map(w => <li key={w}>{w}</li>)}</ul><button type="button" className="btn btn-sm w-fit" onClick={() => setWrong([])}>Close this</button></div>}
    <Puck config={made} data={data as unknown as Data} onChange={change} overrides={overrides} viewports={viewports} headerTitle={name} headerPath={path} height="100dvh" dictionary={words} />
  </Actions.Provider></div>
}
