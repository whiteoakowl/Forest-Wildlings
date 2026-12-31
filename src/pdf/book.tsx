import path from 'node:path'
import { Document, Image, Page, Text, View, Link } from '@react-pdf/renderer'
import { steps } from '@/lib/format'
import { colored, make } from '@/art/make'
import { bookArt, parse, partOf } from '@/lib/markup'
import { type Art, Body, c, Drawn, Emblem, Fill, fits, Lines, Motif, MasterPatch, Patch, Running, shade, Sheet, st, tint, Woods } from './parts'

export type PdfBadge = { art?: Art; slug: string; name: string; motif: string; color: string; category: string; description: string; safety: string; minutes: number; lesson: string[]; materials: string[]; discussion: string; levels: { id: number; name: string; grades: string; color: string; motif: string; art?: Art }[]; reqs: { level_id: number | null; body: string; details?: string; file_name?: string | null }[] }
export type PdfBook = { cover?: Art; title: string; summary: string; kind: string; edition: string; reviewed: string | null; level: { art?: Art; id: number; name: string; grades: string; color: string; motif: string } | null; sections: { kind?: string; title: string; body: string; for_leaders?: boolean }[]; badges: PdfBadge[] }

const chapterArt = ['leaf', 'acorn', 'bird', 'flower', 'mushroom', 'pack', 'sprout', 'yarn', 'key', 'shield', 'hands', 'star', 'mountain', 'feather', 'moon', 'lantern']

export function BookPdf({ b }: { b: PdfBook }) {
  const color = b.level?.color ?? c.leaf
  const body = b.kind === 'leader_manual' || b.kind === 'ceremony' ? 10.5 : !b.level ? 11.5 : b.level.id === 1 ? 14.5 : b.level.id === 2 ? 13.5 : b.level.id === 3 ? 12 : 11
  const pageEach = ['activity_booklet', 'journal', 'guidebook'].includes(b.kind)
  const run = <Running left={b.title} right={b.level?.grades ?? 'All levels'} />
  // Leaders' chapters come first, in smaller type. The database leaves them out for families and children.
  const small = 10.5, main = b.sections.filter(s => !s.for_leaders), lead = b.sections.filter(s => s.for_leaders)
  const chapter = (s: PdfBook['sections'][number], i: number, size = body) => <>
    <View id={`ch${i}`} wrap={false} minPresenceAhead={110} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: tint(color, .84), borderRadius: 12, padding: 10, marginBottom: 12 }}>
      <Motif name={chapterArt[i % chapterArt.length]} size={42} /><Text style={[st.h, { fontSize: size < 13 ? 20 : 25, flex: 1, marginLeft: 12 }]}>{s.title}</Text>
    </View>
    <Body body={s.body} size={size} color={color} />
    {s.kind === 'story' && <View wrap={false} style={{ marginTop: 10, borderRadius: 12, overflow: 'hidden', backgroundColor: c.ivory, height: 170 }}><View style={{ flexDirection: 'row', justifyContent: 'center', position: 'absolute', top: 26, left: 0, right: 0 }}><Motif name="moon" size={44} /></View><View style={{ position: 'absolute', bottom: 0, left: 0 }}><Woods width={512} height={140} /></View><View style={{ position: 'absolute', bottom: 8, left: 170, flexDirection: 'row' }}>{['lantern', 'footprints', 'snail', 'mushroom'].map(m => <Motif key={m} name={m} size={44} />)}</View></View>}
  </>
  const many = Math.max(main.length, lead.length) > 24, row = { color: c.deep, textDecoration: 'none' as const, fontSize: many ? 10 : 12, paddingVertical: many ? 1.8 : 4, borderBottom: `0.75pt solid ${c.pale}` }
  return (
    <Document title={b.title} author="Forest Wildlings" subject={b.summary} language="en-US" creator="Forest Wildlings">
      <Page size="LETTER" style={{ backgroundColor: tint(color, .84), fontFamily: 'Nunito', color: c.deep }}>
        <View style={{ margin: 26, flex: 1, border: `2pt solid ${shade(color, .15)}`, borderRadius: 14, alignItems: 'center', paddingTop: 44, paddingHorizontal: 40 }}>
          <Text style={[st.h, { fontSize: 19 }]}>Forest Wildlings</Text>
          <Text style={{ fontSize: 11, marginBottom: 34 }}>Explore. Learn. Serve. Grow.</Text>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- printed pages have no alternative text */}
          {b.cover ? <Image src={b.cover} style={{ width: 400, height: 250, objectFit: 'contain' }} /> : b.level ? <Emblem art={b.level.art} motif={b.level.motif} color={color} size={210} /> : <Patch motif={bookArt[b.kind]} color={color} size={210} />}
          <Text style={[st.h, { fontSize: b.title.length > 30 ? 31 : 37, textAlign: 'center', marginTop: 28, lineHeight: 1.12 }]}>{b.title}</Text>
          <Text style={{ fontSize: 13, textAlign: 'center', marginTop: 12, maxWidth: 380, lineHeight: 1.4 }}>{b.summary}</Text>
          {b.kind !== 'leader_manual' && b.kind !== 'ceremony' && b.kind !== 'parent_guide' && <Text style={{ fontSize: 12, marginTop: 24 }}>This book belongs to ______________________________</Text>}
        </View>
        <View style={{ position: 'absolute', bottom: 28, left: 28 }}><Woods width={556} height={170} /></View>
      </Page>
      <Page size="LETTER" style={st.page}>{run}
        <Text style={[st.h, { fontSize: 24, marginBottom: 14 }]}>Inside</Text>
        <View style={{ flexDirection: 'row', gap: 26 }}>
          {lead.length > 0 && <View style={{ flex: 1 }}><Text style={[st.h, { fontSize: 15, marginBottom: 4 }]}>For leaders</Text>{lead.map((s, i) => <Link key={i} src={`#ch${main.length + i}`} style={row}>{s.title}</Link>)}</View>}
          <View style={{ flex: 1 }}>{lead.length > 0 && <Text style={[st.h, { fontSize: 15, marginBottom: 4 }]}>For everyone</Text>}{main.map((s, i) => <Link key={i} src={`#ch${i}`} style={row}>{i + 1}.  {s.title}</Link>)}
            {b.badges.length > 0 && <Link src="#badges" style={row}>{main.length + 1}.  Badges for this level</Link>}</View>
        </View>
        <View style={{ marginTop: 'auto', paddingTop: 16 }} wrap={false}><Text style={{ fontSize: 8.5, lineHeight: 1.4, color: c.moss }}>{b.edition}. {b.reviewed ?? 'Written for Forest Wildlings and awaiting review by an educator or outdoor specialist chosen by the organization.'} Activities are for use with responsible adults present and do not replace professional training. Original text and artwork, Forest Wildlings.</Text></View>
      </Page>
      {lead.length > 0 && <Page size="LETTER" style={{ backgroundColor: tint(color, .84), fontFamily: 'Nunito', color: c.deep }}><View style={{ margin: 26, flex: 1, border: `2pt solid ${shade(color, .15)}`, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 60, paddingBottom: 120 }}><Motif name="lantern" size={130} /><Text style={[st.h, { fontSize: 34, marginTop: 20 }]}>For leaders</Text><Text style={{ fontSize: 13, textAlign: 'center', lineHeight: 1.45, marginTop: 10 }}>Meeting plans, lessons, supplies, safety and badge notes for {b.level?.name ?? 'your group'}. Only leaders and headquarters see these pages.</Text></View><View style={{ position: 'absolute', bottom: 28, left: 28 }}><Woods width={556} height={170} /></View></Page>}
      {lead.length > 0 && <Page size="LETTER" style={st.page}>{run}{lead.map((s, i) => <View key={i} wrap={!fits(s.body, small)} style={{ marginBottom: 16 }}>{chapter(s, main.length + i, small)}</View>)}</Page>}
      {/* One page element per chapter. Many forced breaks inside a single one crash the renderer. */}
      {pageEach ? main.map((s, i) => <Page key={i} size="LETTER" style={st.page}>{run}{chapter(s, i)}</Page>) : <Page size="LETTER" style={st.page}>{run}{main.map((s, i) => <View key={i} wrap={!fits(s.body, body)} style={{ marginBottom: 16 }}>{chapter(s, i)}</View>)}</Page>}
      {b.kind === 'guidebook' && b.badges.length > 0 && <Page size="LETTER" style={st.page} wrap>{run}
        <Text id="badges" style={[st.h, { fontSize: 24, marginBottom: 6 }]}>Badges for this level</Text>
        <Text style={{ fontSize: 11, marginBottom: 12 }}>{b.level?.id === 8 ? 'Tick each piece when you have done it.' : 'Tick each piece when your leader records it.'} Every badge has its own booklet, with a lesson, safety notes and space for your evidence.</Text>
        {b.badges.map(x => <View key={x.slug} wrap={false} style={{ flexDirection: 'row', gap: 10, marginBottom: 11 }}><Patch art={x.art} motif={x.motif} color={x.color} size={50} /><View style={{ flex: 1 }}><Text style={[st.h, { fontSize: 12.5 }]}>{x.name}</Text>{x.reqs.map((r, j) => <Text key={j} style={{ fontSize: 9.5, lineHeight: 1.35, marginTop: 2 }}>[  ] {r.body}</Text>)}</View></View>)}
      </Page>}
    </Document>)
}
/** Each level's look: cover picture, the animals at the top of the pages, reading size and how grown-up it feels. */
const looks: Record<number, { cover: string; who: string[]; size: number; look: 'play' | 'nature' | 'field' }> = {
  1: { cover: 'three-friends', who: ['fox', 'rabbit', 'fawn'], size: 16, look: 'play' }, 2: { cover: 'hedgehog-garden', who: ['hedgehog', 'hedgehogWalk'], size: 14.5, look: 'play' }, 3: { cover: 'raccoon-explorer', who: ['raccoon'], size: 12.5, look: 'nature' }, 4: { cover: 'owl-oak', who: ['owl'], size: 11.5, look: 'nature' },
  5: { cover: 'wolf-pines', who: ['wolf'], size: 11, look: 'field' }, 7: { cover: 'bear-mountain', who: ['bear'], size: 10.5, look: 'field' }, 8: { cover: 'stag-crow', who: ['stag', 'crow'], size: 10.5, look: 'field' },
}
export type Tight = Record<number, number>
/** An activity booklet: every activity is exactly one page. `over` hears about any page that did not fit, so it can be printed smaller. */
export function ActivityPdf({ b, tight = {}, over }: { b: PdfBook; tight?: Tight; over?: (i: number) => void }) {
  const id = b.level?.id ?? 3, color = b.level?.color ?? c.leaf, L = looks[id] ?? looks[3], parts = b.sections.map(s => partOf(s.body)), step = steps[id] ?? 'EXPLORE'
  const groups = b.sections.reduce<{ name: string; list: { t: string; i: number }[] }[]>((g, s, i) => { const name = parts[i] || g.at(-1)?.name || 'Activities'; if (g.at(-1)?.name !== name) g.push({ name, list: [] }); g.at(-1)!.list.push({ t: s.title, i }); return g }, [])
  const half = groups.reduce((n, g) => n + g.list.length + 1.6, 0) / 2, cols: (typeof groups)[] = [[], []]; let n = 0
  for (const g of groups) { cols[n + (g.list.length + 1.6) / 2 <= half ? 0 : 1].push(g); n += g.list.length + 1.6 }
  const foot = <View style={{ position: 'absolute', bottom: 20, left: 50, right: 50, flexDirection: 'row', justifyContent: 'space-between', fontSize: 8.5, color: c.moss }} fixed><Text>Forest Wildlings  |  {b.title}</Text><Text render={({ pageNumber, totalPages }) => `${step}  |  ${pageNumber} of ${totalPages}`} /></View>
  const sill = <View style={{ position: 'absolute', bottom: 34, left: 50, right: 50, height: 15, flexDirection: 'row', justifyContent: 'space-between', borderTop: `0.75pt solid ${tint(color, .4)}`, paddingTop: 2 }} fixed>{Array.from({ length: 18 }, (_, i) => <Motif key={i} name={(L.look === 'play' ? ['leaf', 'mushroom', 'flower'] : L.look === 'nature' ? ['leaf', 'acorn', 'feather'] : ['leaf', 'acorn'])[i % (L.look === 'field' ? 2 : 3)]} size={11} />)}</View>
  const sheet = { fontFamily: 'Nunito', color: c.deep, paddingTop: 34, paddingBottom: 56, paddingHorizontal: 50 }
  return (
    <Document title={b.title} author="Forest Wildlings" subject={b.summary} language="en-US" creator="Forest Wildlings">
      <Page size="LETTER" style={{ backgroundColor: tint(color, L.look === 'field' ? .72 : .82), fontFamily: 'Nunito', color: c.deep }}>
        <View wrap={false} style={{ margin: 24, height: 744, border: `${L.look === 'play' ? 5 : 2.5}pt solid ${shade(color, .15)}`, borderRadius: L.look === 'play' ? 28 : L.look === 'nature' ? 14 : 3, backgroundColor: '#fffdf8', alignItems: 'center', paddingTop: 20, paddingHorizontal: 30 }}>
          <Text style={[st.h, { fontSize: 16 }]}>Forest Wildlings</Text><Text style={{ fontSize: 10, marginBottom: 10 }}>Explore. Learn. Serve. Grow.</Text>
          <View style={{ width: 340, height: 430, borderRadius: L.look === 'play' ? 22 : 8, overflow: 'hidden', border: `2pt solid ${shade(color, .15)}` }}>{/* eslint-disable-next-line jsx-a11y/alt-text -- printed pages have no alternative text */}
            {b.cover ? <Image src={b.cover} style={{ width: 336, height: 426, objectFit: 'contain' }} /> : <Drawn m={{ svg: colored(L.cover), w: 600, h: 760, alt: '' }} w={336} h={426} />}</View>
          <Text style={[st.h, { fontSize: b.title.length > 34 ? 25 : 29, textAlign: 'center', marginTop: 16, lineHeight: 1.12 }]}>{b.title}</Text>
          <Text style={{ fontSize: 12, textAlign: 'center', marginTop: 7, maxWidth: 400, lineHeight: 1.35 }}>{b.summary}</Text>
          <View style={{ position: 'absolute', bottom: 18, left: 24, right: 24, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}><View style={{ backgroundColor: color, borderRadius: 14, paddingVertical: 6, paddingHorizontal: 14 }}><Text style={{ fontSize: 15, fontWeight: 700, color: '#ffffff', letterSpacing: 2 }}>{step}</Text></View><Text style={{ fontSize: 11.5, fontWeight: 700 }}>{b.level?.grades}</Text>{b.level && <Emblem art={b.level.art} motif={b.level.motif} color={color} size={78} />}</View>
        </View>
      </Page>
      <Page size="LETTER" style={sheet}>{sill}{foot}
        <Text style={[st.h, { fontSize: 25, marginBottom: 4 }]}>What is inside</Text><Text style={{ fontSize: 11.5, marginBottom: 10 }}>This booklet belongs to ____________________________________________</Text>
        <View style={{ flexDirection: 'row', gap: 26 }}>{cols.map((col, x) => <View key={x} style={{ flex: 1 }}>{col.map((g, y) => <View key={y} style={{ marginBottom: 9 }}><Text style={[st.h, { fontSize: 12.5, color: shade(color, .3), marginBottom: 2 }]}>{g.name}</Text>{g.list.map(({ t, i }) => <Link key={i} src={`#ch${i}`} style={{ color: c.deep, textDecoration: 'none', fontSize: b.sections.length > 48 ? 9.4 : 10.4, paddingVertical: b.sections.length > 48 ? 1.3 : 1.8, borderBottom: `0.5pt solid ${c.pale}` }}>{i + 3}   {t}</Link>)}</View>)}</View>)}</View>
        <View style={{ position: 'absolute', left: 50, right: 50, bottom: 62 }}><Text style={{ fontSize: 8, lineHeight: 1.35, color: c.moss }}>{b.edition}. {b.reviewed ?? 'Written for Forest Wildlings and awaiting review by an educator or outdoor specialist chosen by the organization.'} Activities are for use with responsible adults present and do not replace professional training. Original text and artwork, Forest Wildlings.</Text></View>
      </Page>
      {b.sections.map((s, i) => {
        const whole = parse(s.body).find(x => x.t === 'make' && (x.kind === 'scene' || x.kind === 'award')), m = whole?.t === 'make' ? make(whole.kind, whole.n, whole.text) : null
        if (m) return <Page key={i} id={`ch${i}`} size="LETTER" style={{ fontFamily: 'Nunito', color: c.deep }}><View style={{ position: 'absolute', top: 27, left: 27 }}><Drawn m={m} w={558} h={706.8} /></View><View style={{ position: 'absolute', bottom: 26, left: 32, right: 32, flexDirection: 'row', justifyContent: 'space-between', fontSize: 9, color: c.moss }}><Text>{s.title}</Text><Text render={({ pageNumber, totalPages }) => `Forest Wildlings  |  ${pageNumber} of ${totalPages}`} /></View></Page>
        const face = make('picture', 0, L.who[i % L.who.length]), play = L.look === 'play'
        return <Page key={i} size="LETTER" style={sheet}>{sill}{foot}<Text fixed style={{ position: 'absolute', top: 0, left: 0, fontSize: 1 }} render={({ subPageTotalPages }) => { if (subPageTotalPages > 1) over?.(i); return '' }} />
          <View id={`ch${i}`} style={L.look === 'field' ? { flexDirection: 'row', alignItems: 'flex-end', borderBottom: `2.4pt solid ${color}`, paddingBottom: 6, marginBottom: 11 } : { flexDirection: 'row', alignItems: 'center', backgroundColor: tint(color, .82), borderRadius: play ? 20 : 8, paddingVertical: play ? 7 : 6, paddingHorizontal: 14, marginBottom: 12, ...(play ? {} : { borderLeft: `7pt solid ${color}` }) }}>
            <View style={{ flex: 1 }}><Text style={{ fontSize: 9, fontWeight: 700, color: shade(color, .35), marginBottom: 1 }}>{groups.find(g => g.list.some(x => x.i === i))?.name}</Text><Text style={[st.h, { fontSize: play ? 23 : L.look === 'nature' ? 20 : 19 }]}>{s.title}</Text></View>{face && <Drawn m={face} w={L.look === 'field' ? 50 : 62} h={L.look === 'field' ? 38 : 47} />}
          </View>
          <Sheet body={s.body} size={L.size} color={color} k={tight[i] ?? 1} />
        </Page>
      })}
    </Document>)
}
const talkBack: Record<number, string> = { 1: 'Draw or tell. A grown-up can write the words.', 2: 'What was the best part?', 3: 'What surprised you?', 4: 'What was hard, and what did you change?', 5: 'What would you do differently next time, and why?', 7: 'What will last after you, and who else can carry it on?', 8: 'What will you pass on, and to whom?' }
/** The booklet of one badge: how to begin, then a page of work for each level. Each page is one sheet of Letter paper. */
export function BadgeBooklet({ x }: { x: PdfBadge }) {
  const run = <Running left={`${x.name} Badge Booklet`} right={x.category} />, one = x.levels.length === 1
  const rows = (list: PdfBadge['reqs'], size: number, by = 'Leader') => list.map((r, i) => <View key={i} wrap={false} style={{ flexDirection: 'row', marginBottom: size * .75 }}><View style={{ width: size * 1.15, height: size * 1.15, border: `1.3pt solid ${c.forest}`, borderRadius: 3, marginRight: 9, marginTop: 1 }} /><View style={{ flex: 1, marginRight: 10 }}><Text style={{ fontSize: size, lineHeight: 1.35 }}>{r.body}</Text>{r.details ? <Text style={{ fontSize: size * .86, lineHeight: 1.4, marginTop: 2 }}>{r.details}</Text> : null}{r.file_name ? <Text style={{ fontSize: 8.5, color: c.moss, marginTop: 2 }}>Document in the portal: {r.file_name}</Text> : null}</View><Text style={{ fontSize: 8.5, color: c.moss, marginTop: 3 }}>Date ________ {by} ________</Text></View>)
  return <Document title={`${x.name} Badge Booklet`} author="Forest Wildlings" subject={x.description} language="en-US">
    <Page size="LETTER" style={{ backgroundColor: tint(x.color, .84), fontFamily: 'Nunito', color: c.deep }}>
      <View style={{ margin: 26, flex: 1, border: `2pt solid ${shade(x.color, .15)}`, borderRadius: 14, alignItems: 'center', paddingTop: 30, paddingHorizontal: 36 }}>
        <Text style={[st.h, { fontSize: 15 }]}>Forest Wildlings Badge Booklet</Text><View style={{ marginTop: 18 }}><Patch art={x.art} motif={x.motif} color={x.color} size={x.levels.length > 5 ? 150 : 190} /></View>
        <Text style={[st.h, { fontSize: x.name.length > 22 ? 29 : 36, textAlign: 'center', marginTop: 16 }]}>{x.name}</Text><Text style={{ fontSize: 13, textAlign: 'center', marginTop: 8, maxWidth: 400, lineHeight: 1.4 }}>{x.description}</Text>
        <Text style={{ fontSize: 12, marginTop: 18 }}>This booklet belongs to ______________________________</Text>
        <Text style={[st.h, { fontSize: 13, marginTop: 20, marginBottom: 8 }]}>{one ? 'My level' : 'Earn it at each level as you grow'}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>{x.levels.map(l => <View key={l.id} style={{ width: 92, alignItems: 'center', backgroundColor: '#ffffff', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 3 }}><Emblem art={l.art} motif={l.motif} color={l.color} size={54} /><Text style={{ fontSize: 9, fontWeight: 700, textAlign: 'center', marginTop: 4 }}>{l.name}</Text><Text style={{ fontSize: l.grades.length > 20 ? 7 : 8, color: c.moss, textAlign: 'center' }}>{l.grades}</Text><Text style={{ fontSize: 8, marginTop: 6 }}>Earned ___________</Text></View>)}</View>
      </View>
      <View style={{ position: 'absolute', bottom: 28, left: 28 }}><Woods width={556} height={110} /></View>
    </Page>
    <Page size="LETTER" style={st.page}>{run}
      <Text style={[st.h, { fontSize: 23, marginBottom: 6 }]}>Before you start</Text><Text style={{ fontSize: 11.5, lineHeight: 1.45, marginBottom: 12 }}>Find the page for your own level and do the work on it, at home or with your group. Show your leader each piece. When it is all done, your leader records the badge and you can order your patch.{x.levels.some(l => l.id === 8) ? ' Woodland Elders sign their own page.' : ''}{one ? '' : ' When you move up a level, come back and earn it again.'}</Text>
      <View wrap={false} style={{ backgroundColor: c.pale, borderRadius: 10, padding: 12, marginBottom: 12 }}><Text style={[st.h, { fontSize: 15, marginBottom: 5 }]}>Try it: a {x.minutes}-minute lesson</Text><Text style={{ fontSize: 11, lineHeight: 1.4, marginBottom: 7 }}><Text style={{ fontWeight: 700 }}>You need: </Text>{x.materials.join(', ')}.</Text>{x.lesson.map((s, i) => <View key={i} style={{ flexDirection: 'row', marginBottom: 4 }}><Text style={{ fontSize: 11.5, width: 19, lineHeight: 1.4, fontWeight: 700 }}>{i + 1}.</Text><Text style={{ fontSize: 11.5, lineHeight: 1.4, flex: 1 }}>{s}.</Text></View>)}{!one && <Text style={{ fontSize: 10, color: c.moss, marginTop: 3 }}>Some steps suit older children. With little ones, use the page for their own level.</Text>}</View>
      <View wrap={false} style={{ border: '1pt solid #b37b65', borderRadius: 6, padding: 9, marginBottom: 12 }}><Text style={{ fontSize: 10.5, lineHeight: 1.4 }}><Text style={{ fontWeight: 700, color: c.clay }}>Safety. </Text>{x.safety}</Text></View>
      <Text style={{ fontSize: 12.5, fontWeight: 700 }}>{x.discussion || 'What do you already know about this?'}</Text><Fill gap={25} most={7} />
    </Page>
    {x.levels.map(l => { const mine = x.reqs.filter(r => r.level_id === l.id), all = x.reqs.filter(r => r.level_id == null), size = l.id === 1 ? 14.5 : l.id === 2 ? 13.5 : l.id === 3 ? 12.5 : 11.5
      return <Page key={l.id} size="LETTER" style={st.page}>{run}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: tint(l.color, .82), borderRadius: 12, padding: 10, marginBottom: 14 }}><Emblem art={l.art} motif={l.motif} color={l.color} size={70} /><View style={{ flex: 1 }}><Text style={[st.h, { fontSize: 23 }]}>{l.name}</Text><Text style={{ fontSize: 11.5, marginTop: 2 }}>{l.grades}</Text></View><View style={{ alignItems: 'center', gap: 2 }}><Patch art={x.art} motif={x.motif} color={x.color} size={52} /><Text style={{ fontSize: 9, fontWeight: 700 }}>{(steps[l.id] ?? '').toUpperCase()}</Text></View></View>
        {all.length > 0 && <><Text style={[st.h, { fontSize: 13, marginBottom: 6 }]}>For every level</Text>{rows(all, size, l.id === 8 ? 'Signed' : 'Leader')}</>}
        <Text style={[st.h, { fontSize: 14, marginBottom: 8, color: shade(l.color, .35) }]}>{l.id === 1 ? 'Do these with a grown-up' : 'To earn this badge'}</Text>{mine.length ? rows(mine, size, l.id === 8 ? 'Signed' : 'Leader') : <Text style={{ fontSize: 11 }}>The work for this level is being written.</Text>}
        <View style={{ flexGrow: 1, minHeight: 150, border: `1.4pt solid ${tint(l.color, .2)}`, borderRadius: 10, padding: 8, marginTop: 6, marginBottom: 12 }}><Text style={{ fontSize: 10, color: c.moss }}>Show what you did: draw, stick in a photograph, or press a leaf</Text></View>
        <View wrap={false}><Text style={{ fontSize: size, fontWeight: 700 }}>{talkBack[l.id]}</Text><Lines n={l.id < 3 ? 2 : 3} gap={25} /><Text style={{ fontSize: 10.5, marginTop: 14 }}>Badge earned on __________________     {l.id === 8 ? 'Signed' : 'Leader'} ________________________________</Text></View>
      </Page> })}
  </Document>
}

export function CertificatePdf({ x }: { x: { art?: Art; kind: string; title: string; detail: string; name: string; date: string; number: string; motif: string; color: string } }) {
  const line = { badge: 'has earned the badge', level: 'is welcomed to the level', service: 'has given', forest_master: 'has been granted the highest honor of Forest Wildlings' }[x.kind]
  // The paper, border, oak leaves, hills and heading are the owner's artwork. Only what differs from child to child is set here.
  const at = (top: number, size: number, bold = false, wide = 610) => ({ position: 'absolute' as const, top, left: (792 - wide) / 2, width: wide, textAlign: 'center' as const, fontFamily: 'Bitter', fontWeight: bold ? 700 as const : 400 as const, fontSize: size, lineHeight: 1.1 })
  const fit = (t: string, most: number, wide: number) => Math.max(11, Math.min(most, wide / (Math.max(1, t.length) * .56))), name = fit(x.name, 47, 600), title = fit(x.title, 33, 385)
  return (
    <Document title={`${x.title} certificate`} author="Forest Wildlings" language="en-US">
      <Page size="LETTER" orientation="landscape" style={{ backgroundColor: '#fdf4e0', color: '#1f3d1c' }}>
        {/* eslint-disable-next-line jsx-a11y/alt-text -- printed pages have no alternative text */}
        <Image src={path.join(process.cwd(), 'src/pdf/certificate.jpg')} style={{ position: 'absolute', top: 0, left: 0, width: 792, height: 612 }} />
        <View style={{ position: 'absolute', top: 86, left: 319.5, width: 153, height: 153 }}>{x.kind === 'forest_master' ? <MasterPatch size={153} /> : x.kind === 'level' ? <Emblem art={x.art} motif={x.motif} color={x.color} size={153} /> : <Patch art={x.art} motif={x.motif} color={x.color} size={153} />}</View>
        <Text style={at(248, 18)}>This certifies that</Text>
        <Text style={at(299 - name * .62, name, true)}>{x.name}</Text>
        <Text style={at(337, 18)}>{line}</Text>
        <Text style={at(393 - title * .62, title, true, 396)}>{x.title}</Text>
        {x.detail ? <Text style={{ ...at(418, 12.5), maxLines: 1, textOverflow: 'ellipsis' }}>{x.detail}</Text> : null}
        <View style={{ position: 'absolute', top: 440, left: 94, right: 94, flexDirection: 'row', justifyContent: 'space-between', fontFamily: 'Bitter', fontSize: 13 }}><Text>Date: {x.date}</Text><Text>Leader: _____________________</Text><Text>No. {x.number}</Text></View>
      </Page>
    </Document>)
}
