import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { shown } from '@/components/record'
import { requireGroup } from '@/lib/auth'
import { getLevels } from '@/lib/content'
import { day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
import { GroupBadgesPdf, type GroupBadges } from '@/pdf/group-badges'
import { art } from '@/pdf/load'
import { sendPdf } from '@/pdf/send'
/** Every badge earned by the children now in a group: totals first, for ordering, then child by child. */
export async function GET(req: Request, { params }: { params: Promise<{ group: string }> }) {
  const { group: g } = await requireGroup((await params).group), s = await db()
  const [levels, { data: mem, error }] = await Promise.all([getLevels(), s.from('group_memberships').select('children(id, first_name, last_name, level_id, earned_badges(badge_id, badge_name, level_id, earned_on, patch_status, badges(status, name, motif, artwork_path, badge_categories(color))))').eq('group_id', g.id).eq('status', 'active')])
  if (error) throw error
  const kids = (mem ?? []).flatMap(m => m.children ?? []).map(k => ({ name: `${k.first_name} ${k.last_name}`.trim(), level: levels.find(l => l.id === k.level_id)?.name ?? '', id: k.id, badges: k.earned_badges.filter(e => shown(e.badges)).sort((a, b) => a.earned_on.localeCompare(b.earned_on) || a.badge_name.localeCompare(b.badge_name)) })).sort((a, b) => a.name.localeCompare(b.name))
  const totals = new Map<string, GroupBadges['totals'][number] & { at: Record<number, number>; who: Set<string>; file: string | null }>()
  for (const k of kids) for (const e of k.badges) {
    const t = totals.get(e.badge_id) ?? { name: e.badges!.name, motif: e.badges!.motif, color: e.badges!.badge_categories?.color ?? '#729872', file: e.badges!.artwork_path, art: null, kids: 0, levels: [], at: {}, toOrder: 0, who: new Set<string>() }
    t.who.add(k.id); t.kids = t.who.size; t.at[e.level_id] = (t.at[e.level_id] ?? 0) + 1; if (e.patch_status === 'eligible') t.toOrder++; totals.set(e.badge_id, t)
  }
  const list = await Promise.all([...totals.values()].sort((a, b) => a.name.localeCompare(b.name)).map(async t => ({ ...t, levels: levels.filter(l => t.at[l.id]).map(l => `${l.name}: ${t.at[l.id]}`), art: await art('catalog', t.file) })))
  const x: GroupBadges = { group: g.name, date: day(new Date()), totals: list, kids: kids.map(k => ({ name: k.name, level: k.level, badges: k.badges.map(e => ({ name: e.badge_name, level: levels.find(l => l.id === e.level_id)?.name ?? '', date: day(e.earned_on) })) })) }
  return sendPdf(await renderToBuffer(createElement(GroupBadgesPdf, { x }) as never), 'badges-earned', req)
}
