import Link from 'next/link'
import type { ComponentProps, CSSProperties, ReactNode } from 'react'
import { Leaf } from 'lucide-react'

export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={`field ${className}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>
}
export function Input({ label, hint, className, ...p }: ComponentProps<'input'> & { label: string; hint?: string }) {
  return <Field label={label} hint={hint} className={className}><input className="input" {...p} /></Field>
}
export function Area({ label, hint, ...p }: ComponentProps<'textarea'> & { label: string; hint?: string }) {
  return <Field label={label} hint={hint}><textarea className="input" rows={4} {...p} /></Field>
}
export function Select({ label, hint, options, blank, ...p }: ComponentProps<'select'> & { label: string; hint?: string; options: Record<string, string> | (string | number)[][]; blank?: string }) {
  const list = Array.isArray(options) ? options : Object.entries(options)
  return <Field label={label} hint={hint}><select className="input" {...p}>{blank != null && <option value="">{blank}</option>}{list.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></Field>
}
export function Check({ children, ...p }: ComponentProps<'input'>) { return <label className="check"><input type="checkbox" {...p} /><span>{children}</span></label> }
export function LevelChecks({ levels, name = 'level_ids[]', value = [] }: { levels: { id: number; name: string }[]; name?: string; value?: number[] }) {
  return <fieldset className="grid gap-2"><legend className="font-bold mb-2">Wildlings levels</legend><div className="grid sm:grid-cols-2 gap-2">{levels.map(l => <Check key={l.id} name={name} value={l.id} defaultChecked={value.includes(l.id)}>{l.name}</Check>)}</div></fieldset>
}
export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`card ${className}`}>{title && <header className="flex flex-wrap items-center justify-between gap-2 mb-4"><h2 className="text-lg!">{title}</h2>{action}</header>}{children}</section>
}
export function Stat({ n, label, href, icon }: { n: ReactNode; label: string; href?: string; icon?: ReactNode }) {
  const inner = <><span className="text-forest">{icon}</span><strong className="font-serif text-3xl leading-none">{n}</strong><span className="muted text-sm">{label}</span></>
  const cls = 'card p-4! grid gap-1 content-start'
  return href ? <Link href={href} className={`${cls} hover:border-forest`}>{inner}</Link> : <div className={cls}>{inner}</div>
}
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className="panel text-center grid justify-items-center gap-3 py-8"><Leaf className="text-leaf" aria-hidden /><p className="muted max-w-prose">{children}</p>{action}</div>
}
export function PageHead({ title, children, action }: { title: ReactNode; children?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-4 mb-6"><div className="grid gap-1 min-w-0"><h1 className="text-[1.75rem]!">{title}</h1>{children && <div className="muted max-w-prose">{children}</div>}</div>{action}</div>
}
export function Meter({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0
  return <div role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} className="h-3 rounded-full bg-soft overflow-hidden"><div className="h-full bg-forest rounded-full" style={{ width: `${pct}%` }} /></div>
}
const tones: Record<string, string> = { pending: 'tag-clay', requested: 'tag-clay', open: 'tag-clay', ready: 'tag-clay', waitlisted: 'tag-clay', declined: 'tag-sand', cancelled: 'tag-sand', ended: 'tag-sand', suspended: 'tag-sand' }
export function Status({ s }: { s: string }) { return <span className={`tag ${tones[s] ?? ''}`}>{(s[0].toUpperCase() + s.slice(1)).replaceAll('_', ' ')}</span> }
export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: string }) {
  const none = Array.isArray(children) && children.length === 0
  return none && empty ? <Empty>{empty}</Empty> : <div className="scroll"><table className="table stack" style={Object.fromEntries(head.map((h, i) => [`--h${i + 1}`, JSON.stringify(h && `${h}: `)])) as CSSProperties}><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
}
export function List({ items, className = '' }: { items: string[]; className?: string }) { return <ul className={`ticks ${className}`}>{items.map(i => <li key={i}>{i}</li>)}</ul> }
export function More({ label, children }: { label: string; children: ReactNode }) { return <details className="border-t border-pale pt-3 mt-3"><summary className="link w-fit min-h-9 content-center">{label}</summary><div className="pt-4">{children}</div></details> }
