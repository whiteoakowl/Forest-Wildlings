import path from 'node:path'
import { Document, Image, Page, Text, View, Link } from '@react-pdf/renderer'
import { bookArt } from '@/lib/markup'
import { stages } from '@/lib/format'
import { type Art, Body, c, Emblem, fits, Lines, Motif, MasterPatch, Patch, Running, shade, st, tint, Woods } from './parts'

export type PdfBadge = { art?: Art; slug: string; name: string; motif: string; color: string; category: string; description: string; safety: string; minutes: number; lesson: string[]; materials: string[]; discussion: string; reqs: { stage: string; body: string; details?: string; file_name?: string | null }[] }
export type PdfBook = { cover?: Art; title: string; summary: string; kind: string; edition: string; reviewed: string | null; level: { art?: Art; id: number; name: string; grades: string; color: string; motif: string } | null; sections: { kind?: string; title: string; body: string }[]; badges: PdfBadge[] }

const chapterArt = ['leaf', 'acorn', 'bird', 'flower', 'mushroom', 'pack', 'sprout', 'yarn', 'key', 'shield', 'hands', 'star', 'mountain', 'feather', 'moon', 'lantern']

export function BookPdf({ b }: { b: PdfBook }) {
  const color = b.level?.color ?? c.leaf
  const size = b.kind === 'leader_manual' || b.kind === 'ceremony' ? 10.5 : !b.level ? 11.5 : b.level.id === 1 ? 14.5 : b.level.id === 2 ? 13.5 : b.level.id === 3 ? 12 : 11
  const pageEach = ['activity_booklet', 'journal', 'guidebook'].includes(b.kind)
  const run = <Running left={b.title} right={b.level?.grades ?? 'All levels'} />
  const chapter = (s: PdfBook['sections'][number], i: number) => <>
    <View id={`ch${i}`} wrap={false} minPresenceAhead={110} style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: tint(color, .84), borderRadius: 12, padding: 10, marginBottom: 12 }}>
      <Motif name={chapterArt[i % chapterArt.length]} size={42} /><Text style={[st.h, { fontSize: size < 13 ? 20 : 25, flex: 1, marginLeft: 12 }]}>{s.title}</Text>
    </View>
    <Body body={s.body} size={size} color={color} />
    {s.kind === 'story' && <View wrap={false} style={{ marginTop: 10, borderRadius: 12, overflow: 'hidden', backgroundColor: c.ivory, height: 170 }}><View style={{ flexDirection: 'row', justifyContent: 'center', position: 'absolute', top: 26, left: 0, right: 0 }}><Motif name="moon" size={44} /></View><View style={{ position: 'absolute', bottom: 0, left: 0 }}><Woods width={512} height={140} /></View><View style={{ position: 'absolute', bottom: 8, left: 170, flexDirection: 'row' }}>{['lantern', 'footprints', 'snail', 'mushroom'].map(m => <Motif key={m} name={m} size={44} />)}</View></View>}
  </>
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
        {b.sections.map((s, i) => <Link key={i} src={`#ch${i}`} style={{ color: c.deep, textDecoration: 'none', fontSize: b.sections.length > 24 ? 10.5 : 12, paddingVertical: b.sections.length > 24 ? 2.5 : 4, borderBottom: `0.75pt solid ${c.pale}` }}>{i + 1}.  {s.title}</Link>)}
        {b.badges.length > 0 && <Link src="#badges" style={{ color: c.deep, textDecoration: 'none', fontSize: 12, paddingVertical: 4 }}>{b.sections.length + 1}.  {b.kind === 'badge_workbook' ? `${b.badges.length} badge pages` : 'Badge requirements'}</Link>}
        <View style={{ marginTop: 'auto', paddingTop: 16 }} wrap={false}><Text style={{ fontSize: 8.5, lineHeight: 1.4, color: c.moss }}>{b.edition}. {b.reviewed ?? 'Written for Forest Wildlings and awaiting review by an educator or outdoor specialist chosen by the organization.'} Activities are for use with responsible adults present and do not replace professional training. Original text and artwork, Forest Wildlings.</Text></View>
      </Page>
      {/* One page element per chapter. Many forced breaks inside a single one crash the renderer. */}
      {pageEach ? b.sections.map((s, i) => <Page key={i} size="LETTER" style={st.page}>{run}{chapter(s, i)}</Page>) : <Page size="LETTER" style={st.page}>{run}{b.sections.map((s, i) => <View key={i} wrap={!fits(s.body, size)} style={{ marginBottom: 16 }}>{chapter(s, i)}</View>)}</Page>}
      {b.kind === 'guidebook' && b.badges.length > 0 && <Page size="LETTER" style={st.page} wrap>{run}
        <Text id="badges" style={[st.h, { fontSize: 24, marginBottom: 6 }]}>Badge requirements</Text>
        <Text style={{ fontSize: 11, marginBottom: 12 }}>Tick each requirement when your leader records it. Full lessons and safety notes are in your Badge Booklet.</Text>
        {b.badges.map(x => <View key={x.slug} wrap={false} style={{ flexDirection: 'row', gap: 10, marginBottom: 11 }}><Patch art={x.art} motif={x.motif} color={x.color} size={50} /><View style={{ flex: 1 }}><Text style={[st.h, { fontSize: 12.5 }]}>{x.name}</Text>{Object.entries(stages).filter(([k]) => x.reqs.some(r => r.stage === k)).map(([k, t]) => <Text key={k} style={{ fontSize: 9.5, lineHeight: 1.35, marginTop: 2 }}><Text style={{ fontWeight: 700 }}>{t}: </Text>{x.reqs.filter(r => r.stage === k).map(r => `[  ] ${r.body}`).join('   ')}</Text>)}</View></View>)}
      </Page>}
      {b.kind === 'badge_workbook' && b.badges.map((x, i) => <BadgePage key={x.slug} x={x} run={run} id={i === 0 ? 'badges' : undefined} />)}
    </Document>)
}
export function BadgePage({ x, run, id }: { x: PdfBadge; run: React.ReactNode; id?: string }) {
  return (<>
    <Page size="LETTER" style={st.page} id={id}>{run}
      <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center', marginBottom: 10 }}><Patch art={x.art} motif={x.motif} color={x.color} size={74} /><View style={{ flex: 1 }}><Text style={[st.h, { fontSize: 21 }]}>{x.name}</Text><Text style={{ fontSize: 9.5, color: c.moss }}>{x.category}</Text><Text style={{ fontSize: 11, marginTop: 4, lineHeight: 1.35 }}>{x.description}</Text></View></View>
      {Object.entries(stages).filter(([k]) => x.reqs.some(r => r.stage === k)).map(([k, t]) => <View key={k} wrap={x.reqs.some(r => (r.details ?? '').length > 300)} style={{ marginBottom: 4 }}><Text style={[st.h, { fontSize: 11.5, color: shade(x.color, .3), marginBottom: 2 }]}>{t}</Text>{x.reqs.filter(r => r.stage === k).map((r, i) => <View key={i} style={{ flexDirection: 'row', marginBottom: 3 }}><View style={{ width: 10, height: 10, border: `1.2pt solid ${c.forest}`, borderRadius: 2, marginRight: 7, marginTop: 2 }} /><View style={{ flex: 1 }}><Text style={{ fontSize: 10 }}>{r.body}</Text>{r.details ? <Text style={{ fontSize: 9, lineHeight: 1.35, marginTop: 1.5 }}>{r.details}</Text> : null}{r.file_name ? <Text style={{ fontSize: 8.5, color: c.moss, marginTop: 1.5 }}>Document in the portal: {r.file_name}</Text> : null}</View><Text style={{ fontSize: 8.5, color: c.moss }}>Date ________ Leader ________</Text></View>)}</View>)}
      <View wrap={false} style={{ backgroundColor: c.pale, borderRadius: 10, padding: 9, marginVertical: 4 }}><Text style={[st.h, { fontSize: 12.5, marginBottom: 4 }]}>Try it: a {x.minutes}-minute lesson</Text><Text style={{ fontSize: 9.5, marginBottom: 5 }}><Text style={{ fontWeight: 700 }}>You need: </Text>{x.materials.join(', ')}.</Text>{x.lesson.map((s, i) => <View key={i} style={{ flexDirection: 'row', marginBottom: 2.5 }}><Text style={{ fontSize: 10.5, width: 16, lineHeight: 1.35, fontWeight: 700 }}>{i + 1}.</Text><Text style={{ fontSize: 10.5, lineHeight: 1.35, flex: 1 }}>{s}.</Text></View>)}</View>
      <View wrap={false} style={{ border: '1pt solid #b37b65', borderRadius: 6, padding: 8, marginBottom: 9 }}><Text style={{ fontSize: 9.5 }}><Text style={{ fontWeight: 700, color: c.clay }}>Safety. </Text>{x.safety}</Text></View>
      <View wrap={false}><Text style={{ fontSize: 10.5, fontWeight: 700 }}>{x.discussion}</Text><Lines n={2} gap={22} /></View>
    </Page>
    <Page size="LETTER" style={st.page}>{run}
      <Text style={[st.h, { fontSize: 17, marginBottom: 10 }]}>{x.name}: my evidence</Text>
      <View style={{ height: 330, border: `1.4pt solid ${tint(x.color, .3)}`, borderRadius: 10, padding: 8, marginBottom: 12 }}><Text style={{ fontSize: 9.5, color: c.moss }}>Draw, map, stick in a photograph or press a leaf</Text></View>
      {['What I did, and when', 'What went wrong, and what I changed', 'Who I taught or helped'].map(t => <View key={t} style={{ marginBottom: 9 }}><Text style={{ fontSize: 11, fontWeight: 700 }}>{t}</Text><Lines n={2} gap={23} /></View>)}
    </Page></>)
}
export const BadgeSheet = ({ x }: { x: PdfBadge }) => <Document title={`${x.name} badge sheet`} author="Forest Wildlings" language="en-US"><BadgePage x={x} run={<Running left={`${x.name} badge sheet`} right={x.category} />} /></Document>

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
        <View style={{ position: 'absolute', top: 86, left: 319.5, width: 153, height: 153 }}>{x.kind === 'forest_master' ? <MasterPatch size={153} /> : x.kind === 'level' ? <Emblem art={x.art} motif={x.motif} color={x.color} size={153} /> : <Patch art={x.art} motif={x.motif} color={x.color} size={153} stage={x.kind === 'badge' ? x.detail.split(' ')[0].toLowerCase() : undefined} />}</View>
        <Text style={at(248, 18)}>This certifies that</Text>
        <Text style={at(299 - name * .62, name, true)}>{x.name}</Text>
        <Text style={at(337, 18)}>{line}</Text>
        <Text style={at(393 - title * .62, title, true, 396)}>{x.title}</Text>
        {x.detail ? <Text style={{ ...at(418, 12.5), maxLines: 1, textOverflow: 'ellipsis' }}>{x.detail}</Text> : null}
        <View style={{ position: 'absolute', top: 440, left: 94, right: 94, flexDirection: 'row', justifyContent: 'space-between', fontFamily: 'Bitter', fontSize: 13 }}><Text>Date: {x.date}</Text><Text>Leader: _____________________</Text><Text>No. {x.number}</Text></View>
      </Page>
    </Document>)
}
