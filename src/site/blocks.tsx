// How each block looks. The public pages and the editor both draw blocks with these, so what you arrange is what visitors see.
import Link from 'next/link'
import type { ReactNode } from 'react'
import { ForestMasterPatch, Patch, WildlingsPatch } from '@/components/badge'
import { Woodland } from '@/components/brand'
import { imageUrl } from './spec'

type Row = Record<string, string>
/** A block's settings. Every one is a word or a piece of text, apart from the lists some blocks keep in "items". */
export type P = Record<string, string> & { items: Row[] }
export type ViewProps = { p: P; slot: (name: string, className?: string) => ReactNode; edit?: boolean }
const hidden: Row = { phone: 'max-md:hidden', computer: 'md:hidden' }
const gaps: Row = { small: 'gap-3', normal: 'gap-6', large: 'gap-10' }
const across: Row = { 1: '', 2: 'md:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3', 4: 'sm:grid-cols-2 lg:grid-cols-4' }
const side: Row = { left: 'text-left justify-items-start', center: 'text-center justify-items-center mx-auto', right: 'text-right justify-items-end ml-auto' }
const row: Row = { left: 'justify-start', center: 'justify-center', right: 'justify-end' }
const px: Row = { small: '64', normal: '110', large: '190' }
const Pic = ({ src, alt, className = '' }: { src: string; alt: string; className?: string }) =>
  // eslint-disable-next-line @next/next/no-img-element -- already resized when it was uploaded
  <img src={imageUrl(src)} alt={alt} loading="lazy" decoding="async" className={className} />
const Missing = ({ children }: { children: ReactNode }) => <div className="rounded-xl border-2 border-dashed border-sage p-6 text-center muted">{children}</div>
const Go = ({ href, className, children, edit }: { href: string; className: string; children: ReactNode; edit?: boolean }) => !href ? edit ? <span className={className}>{children}</span> : null : href.startsWith('/') ? <Link href={href} className={className}>{children}</Link> : <a href={href} rel="noopener" className={className}>{children}</a>
const Photo = ({ src }: { src: string }) => <><div className="absolute inset-0 -z-10 bg-deep">{src && <Pic src={src} alt="" className="w-full h-full object-cover" />}</div><div className="absolute inset-0 -z-10 bg-deep/70" /></>
const cls = (p: P, more = '', full = false) => `b ${full ? 'full' : ''} ${hidden[p.hide] ?? ''} ${more}`

export const views: Record<string, (v: ViewProps) => ReactNode> = {
  Hero: ({ p, slot }) => {
    const wood = p.look === 'woodland', dark = p.look === 'dark' || p.look === 'photo', mid = p.align === 'center'
    return <div className={cls(p, `relative isolate overflow-hidden ${dark ? `on-dark ${p.look === 'dark' ? 'bg-deep' : ''}` : wood ? '' : 'bg-pale border-b border-soft'}`, true)}>
      {wood && <Woodland className="absolute inset-0 -z-10 w-full h-full" />}{p.look === 'photo' && <Photo src={p.image} />}
      <div className={`wrap ${wood ? 'pt-14 pb-64 md:pt-20 md:pb-80 lg:pb-88' : p.look === 'photo' ? 'py-20 md:py-32' : 'py-10 md:py-14'} ${p.look === 'dark' ? 'grid gap-8 md:grid-cols-[auto_1fr] items-center' : ''}`}>
        {p.look === 'dark' && <ForestMasterPatch size={230} />}
        <div className={`grid gap-3 ${wood ? 'max-w-2xl gap-4' : ''} ${mid ? 'text-center justify-items-center mx-auto' : ''}`}>
          <h1 className={wood ? 'text-[clamp(2.5rem,7vw,4.25rem)]! font-extrabold' : ''}>{p.title}</h1>
          {p.tagline && <p className="font-serif text-2xl md:text-3xl">{p.tagline}</p>}
          <div className={`rich text-lg ${wood ? 'max-w-[46ch] font-semibold' : 'max-w-[62ch]'}`}>{p.text}</div>
          {slot('content', 'grid gap-3 mt-1')}
        </div>
      </div></div>
  },
  Section: ({ p, slot }) => {
    const bg: Row = { none: '', white: 'bg-white', pale: 'bg-pale', sand: 'bg-sand/55', deep: 'bg-deep on-dark', photo: 'relative isolate overflow-hidden on-dark' }, pad: Row = { none: '', small: 'py-6', normal: 'band', large: 'py-20 md:py-32' }
    return <section className={cls(p, `${bg[p.background]} ${pad[p.space]}`, true)}>{p.background === 'photo' && <Photo src={p.image} />}<div className={p.width === 'full' ? '' : 'wrap'}>{slot('content', `grid ${gaps[p.gap]} ${p.width === 'narrow' ? 'max-w-3xl' : ''}`)}</div></section>
  },
  Columns: ({ p, slot }) => {
    const at = p.phone === 'keep', n = p.layout.split('-').length
    const shape: Row = at ? { '1-1': 'grid-cols-2', '2-1': 'grid-cols-[2fr_1fr]', '1-2': 'grid-cols-[1fr_2fr]', '1-1-1': 'grid-cols-3', '1-1-1-1': 'grid-cols-4' } : { '1-1': 'lg:grid-cols-2', '2-1': 'lg:grid-cols-[1.6fr_1fr]', '1-2': 'lg:grid-cols-[1fr_1.6fr]', '1-1-1': 'md:grid-cols-3', '1-1-1-1': 'sm:grid-cols-2 lg:grid-cols-4' }
    const first = ['max-lg:order-4', 'max-lg:order-3', 'max-lg:order-2', 'max-lg:order-1'], up: Row = { top: 'items-stretch', middle: 'items-center', bottom: 'items-end' }
    return <div className={cls(p, `grid ${gaps[p.gap]} ${shape[p.layout]} ${up[p.valign]}`)}>{['a', 'b', 'c', 'e'].slice(0, n).map((k, i) => <div key={k} className={`min-w-0 ${p.phone === 'reverse' ? first[i] : ''}`}>{slot(k, `grid gap-4 ${p.valign === 'top' ? 'h-full content-start' : ''}`)}</div>)}</div>
  },
  Grid: ({ p, slot }) => <div className={cls(p)}>{slot('content', `grid ${gaps[p.gap]} ${across[p.cols]}`)}</div>,
  Box: ({ p, slot }) => <div className={cls(p)}><div className={`h-full ${{ card: 'card', panel: 'panel', line: 'border-l-4 border-light pl-5', alert: 'notice rounded-2xl border-2 border-terracotta p-5 bg-white' }[p.look]}`}>{slot('content', `grid gap-3 content-start ${p.align === 'left' ? '' : side[p.align]}`)}</div></div>,
  Space: ({ p }) => <div aria-hidden className={cls(p, { small: 'h-4', normal: 'h-10', large: 'h-24' }[p.size])} />,
  Divider: ({ p }) => <div className={cls(p)}><hr className="border-soft" /></div>,
  Heading: ({ p }) => { const H = p.level as 'h2'; return <div className={cls(p, { left: '', center: 'text-center', right: 'text-right' }[p.align])}><H className={{ small: 'text-lg!', normal: '', large: 'text-3xl!' }[p.size]}>{p.text}</H></div> },
  Text: ({ p }) => <div className={cls(p)}><div className={`rich ${{ normal: '', large: 'text-lg', story: 'font-serif text-lg', quiet: 'muted' }[p.size]} ${p.wide === 'yes' ? '' : 'max-w-[68ch]'} ${{ left: '', center: 'text-center mx-auto', right: 'text-right ml-auto' }[p.align]}`}>{p.text}</div></div>,
  Buttons: ({ p, edit }) => <div className={cls(p)}><div className={`flex flex-wrap items-center gap-3 ${row[p.align]}`}>{p.items.map((x, i) => <Go key={i} edit={edit} href={x.href} className={`${x.look === 'link' ? 'link' : `btn ${{ clay: 'btn-clay', line: 'btn-line' }[x.look] ?? ''}`} ${p.size === 'large' ? 'text-lg' : ''}`}>{x.label}</Go>)}{edit && !p.items.length && <Missing>Add a button in the settings</Missing>}</div></div>,
  Cards: ({ p, edit }) => { const H = p.level as 'h2', L = p.numbers === 'yes' ? 'ol' : 'ul'; return <div className={cls(p)}><L className={`grid gap-6 ${across[p.cols]}`}>{p.items.map((x, i) => <li key={i} className={`grid gap-2 content-start ${{ card: 'card', panel: 'panel', line: 'border-l-4 border-light pl-5' }[p.look]}`}>{x.image && <Pic src={x.image} alt={x.alt} className="rounded-xl w-full aspect-[4/3] object-cover mb-1" />}<H className="text-lg!">{p.numbers === 'yes' && `${i + 1}. `}{x.href && !edit ? <Go href={x.href} className="hover:underline">{x.title}</Go> : x.title}</H><div className="whitespace-pre-line">{x.text}</div></li>)}</L></div> },
  Checklist: ({ p }) => <div className={cls(p)}><ul className={`ticks ${{ 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' }[p.cols]}`}>{p.items.map((x, i) => <li key={i}>{x.text}</li>)}</ul></div>,
  Quote: ({ p }) => <figure className={cls(p)}><blockquote className="panel border-l-4 border-leaf rounded-l-none font-serif text-lg whitespace-pre-line">{p.text}</blockquote>{p.by && <figcaption className="muted mt-2">{p.by}</figcaption>}</figure>,
  Questions: ({ p }) => <div className={cls(p)}><div className="max-w-3xl grid gap-3">{p.items.map((x, i) => <details key={i} className="card p-0!"><summary className="p-5 font-serif font-bold text-lg">{x.q}</summary><p className="px-5 pb-5 whitespace-pre-line">{x.a}</p></details>)}</div></div>,
  Image: ({ p, edit }) => {
    if (!p.image) return edit ? <div className={cls(p)}><Missing>Choose a picture in the settings</Missing></div> : null
    const pic = <Pic src={p.image} alt={p.alt} className={`w-full ${{ natural: 'rounded-2xl', wide: 'rounded-2xl aspect-[21/9] object-cover', square: 'rounded-2xl aspect-square object-cover', round: 'rounded-full aspect-square object-cover' }[p.shape]}`} />
    return <figure className={cls(p)}><div className={`${{ small: 'max-w-60', half: 'max-w-xl', full: '' }[p.width]} ${{ left: '', center: 'mx-auto', right: 'ml-auto' }[p.align]}`}>{p.href && !edit ? <Go href={p.href} className="block">{pic}</Go> : pic}{p.caption && <figcaption className="muted mt-2">{p.caption}</figcaption>}</div></figure>
  },
  Gallery: ({ p, edit }) => { const l = p.items.filter(x => x.image); return l.length ? <div className={cls(p)}><ul className={`grid gap-4 grid-cols-2 ${{ 1: 'grid-cols-1!', 2: '', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4' }[p.cols]}`}>{l.map((x, i) => <li key={i}><Pic src={x.image} alt={x.alt} className="rounded-2xl w-full aspect-square object-cover" /></li>)}</ul></div> : edit ? <div className={cls(p)}><Missing>Add pictures in the settings</Missing></div> : null },
  Emblem: ({ p }) => <div className={cls(p)}><div className={`flex ${row[p.align]}`}>{p.motif === 'award' ? <ForestMasterPatch size={Number(px[p.size])} /> : p.motif === 'wildlings' ? <WildlingsPatch size={Number(px[p.size])} /> : <Patch motif={p.motif} color={p.color} size={Number(px[p.size])} />}</div></div>,
}
/** Blocks filled from the database keep their own look. Only where they sit can be changed. */
export const Live = ({ p, children }: { p: P; children: ReactNode }) => <div className={cls(p)}>{children}</div>
