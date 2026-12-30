import { Document, Page, Text, View } from '@react-pdf/renderer'
import { stages } from '@/lib/format'
import { type Art, c, Patch, Running, st } from './parts'
type Counts = { discover: number; develop: number; master: number }
export type GroupBadges = { group: string; date: string; totals: { name: string; motif: string; color: string; art: Art; kids: number; stages: Counts; toOrder: number }[]; kids: { name: string; level: string; badges: { name: string; stage: string; date: string }[] }[] }
const wide = [226, 58, 52, 52, 52, 72], line = `0.75pt solid ${c.soft}`
const Cells = ({ cells, head }: { cells: React.ReactNode[]; head?: boolean }) => <>{cells.map((x, i) => <View key={i} style={{ width: wide[i], paddingVertical: 4, paddingHorizontal: 5, justifyContent: 'center', borderBottom: line, backgroundColor: head ? c.pale : undefined }}>{typeof x === 'object' ? x : <Text style={{ fontSize: head ? 9 : 11, fontWeight: head || i === 1 ? 700 : 400, textAlign: i ? 'center' : 'left' }}>{x}</Text>}</View>)}</>
/** The badges a group has earned: how many children hold each one, then the badges of each child. */
export function GroupBadgesPdf({ x }: { x: GroupBadges }) {
  const n = x.kids.reduce((a, k) => a + k.badges.length, 0)
  return <Document title={`Badges earned, ${x.group}`} author="Forest Wildlings" language="en-US"><Page size="LETTER" style={st.page}><Running left={`Badges earned: ${x.group}`} right={x.date} />
    <Text style={[st.h, { fontSize: 24 }]}>Badges earned</Text><Text style={{ fontSize: 12, marginTop: 4, marginBottom: 14 }}>{x.group}, {x.date}. {x.kids.length} {x.kids.length === 1 ? 'child' : 'children'} in the group, {n} {n === 1 ? 'badge stage' : 'badge stages'} earned.</Text>
    <Text style={[st.h, { fontSize: 16, marginBottom: 6 }]}>For ordering</Text>
    {!x.totals.length ? <Text style={{ fontSize: 11, marginBottom: 14 }}>No badges have been earned yet.</Text> : <>
      <View wrap={false} minPresenceAhead={50} style={{ flexDirection: 'row' }}><Cells head cells={['Badge', 'Children who earned it', 'Discover (1 star)', 'Develop (2 stars)', 'Master (3 stars)', 'Patches not ordered yet']} /></View>
      {x.totals.map(t => <View key={t.name} wrap={false} style={{ flexDirection: 'row' }}><Cells cells={[<View key="b" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Patch motif={t.motif} color={t.color} art={t.art} size={30} /><Text style={{ fontSize: 11, fontWeight: 700, flex: 1 }}>{t.name}</Text></View>, String(t.kids), String(t.stages.discover || ''), String(t.stages.develop || ''), String(t.stages.master || ''), String(t.toOrder)]} /></View>)}
      <Text style={{ fontSize: 9, color: c.moss, marginTop: 6, marginBottom: 18 }}>A child can earn a badge up to three times, once for each stage, and gets a patch each time.</Text></>}
    <Text minPresenceAhead={70} style={[st.h, { fontSize: 16, marginBottom: 8 }]}>Child by child</Text>
    {x.kids.map((k, i) => <View key={i} style={{ marginBottom: 12 }} wrap={k.badges.length > 25}><Text minPresenceAhead={30} style={[st.h, { fontSize: 12.5, paddingBottom: 3, borderBottom: line }]}>{k.name}<Text style={{ fontFamily: 'Nunito', fontWeight: 400, fontSize: 9.5, color: c.moss }}>   {[k.level, `${k.badges.length} earned`].filter(Boolean).join(', ')}</Text></Text>
      {k.badges.map((b, j) => <View key={j} wrap={false} style={{ flexDirection: 'row', paddingTop: 3 }}><Text style={{ fontSize: 10.5, width: 250 }}>{b.name}</Text><Text style={{ fontSize: 10.5, width: 90 }}>{stages[b.stage]}</Text><Text style={{ fontSize: 10.5 }}>{b.date}</Text></View>)}{!k.badges.length && <Text style={{ fontSize: 10.5, paddingTop: 3, color: c.moss }}>No badges yet</Text>}</View>)}
    <Text style={{ fontSize: 9, color: c.moss, marginTop: 6 }}>This list has children’s names. Keep it safe and destroy it when you are done.</Text>
  </Page></Document>
}
