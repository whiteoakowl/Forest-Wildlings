import 'server-only'
import { cache } from 'react'
import { redirect, notFound } from 'next/navigation'
import { db } from '@/lib/supabase/server'

export type Perm = 'groups.manage' | 'members.manage' | 'curriculum.manage' | 'content.manage' | 'pages.manage' | 'shop.manage' | 'awards.review' | 'safety.review' | 'roles.manage' | 'audit.view' | 'settings.manage' | 'records.delete'

/** Who is asking, and what they may do. Read from the database on every request, never from the client. */
export const getViewer = cache(async () => {
  const s = await db()
  const { data: { user } } = await s.auth.getUser()
  if (!user) return null
  const { data: token } = await s.auth.getClaims(), strong = token?.claims.aal === 'aal2', hasFactor = !!user.factors?.some(f => f.status === 'verified')
  const [profile, guardian, child, leads, roles] = await Promise.all([
    s.from('profiles').select('full_name, kind, phone').eq('id', user.id).single(),
    s.from('guardians').select('family_id, families(name)').eq('user_id', user.id).limit(1).maybeSingle(),
    s.from('children').select('*').eq('auth_user_id', user.id).maybeSingle(),
    s.from('group_leaders').select('id, group_id, role, status, can_view_health, groups(id, name, group_number, status)').eq('user_id', user.id),
    s.from('role_assignments').select('role_key, region_id').eq('user_id', user.id),
  ])
  // Headquarters powers need the second step. The database applies the same rule.
  const staff = !!roles.data?.length, held = strong ? roles.data ?? [] : [], needsTwoStep = !strong && (staff || hasFactor)
  const keys = held.filter(r => !r.region_id).map(r => r.role_key)
  const { data: rp } = keys.length ? await s.from('role_permissions').select('permission_key').in('role_key', keys) : { data: [] }
  return {
    id: user.id, staff, hasFactor, needsTwoStep, email: user.email ?? '', name: profile.data?.full_name ?? '', phone: profile.data?.phone ?? '',
    isChild: profile.data?.kind === 'child', child: child.data,
    familyId: guardian.data?.family_id ?? null, familyName: guardian.data?.families?.name ?? '',
    leads: (leads.data ?? []).filter(l => l.status === 'approved' && l.groups?.status === 'active'),
    pendingLeads: (leads.data ?? []).filter(l => l.status === 'pending'),
    perms: new Set((rp ?? []).map(r => r.permission_key as Perm)),
    regions: held.flatMap(r => r.region_id ? [r.region_id] : []),
  }
})
export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>

export async function requireViewer() {
  const v = (await getViewer()) ?? redirect('/login')
  if (v.needsTwoStep) redirect('/two-step')
  return v
}
export async function requireAdult() {
  const v = await requireViewer()
  if (v.isChild) redirect('/journey')
  return v
}
export async function requireFamily() {
  const v = await requireAdult()
  if (!v.familyId) redirect('/family/start')
  return { ...v, familyId: v.familyId }
}
export async function requireChild() {
  const v = await requireViewer()
  if (!v.isChild) redirect('/family')
  if (!v.child) redirect('/account-paused')
  return { ...v, child: v.child }
}
export async function requirePerm(...any: Perm[]) {
  const v = await requireAdult()
  if (!any.some(p => v.perms.has(p))) notFound()
  return v
}
/** Leaders of the group, headquarters, and the group's regional administrator. RLS decides what each can read. */
export async function requireGroup(id: string) {
  const v = await requireAdult()
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound()
  const { data: group } = await (await db()).from('groups').select('*').eq('id', id).maybeSingle()
  const lead = v.leads.find(l => l.group_id === id)
  if (!group || !(lead || v.perms.has('groups.manage') || (group.region_id && v.regions.includes(group.region_id)))) notFound()
  return { viewer: v, group, lead }
}
export function homeFor(v: Viewer) {
  if (v.needsTwoStep) return '/two-step'
  if (v.isChild) return '/journey'
  if (v.perms.size) return '/admin'
  if (v.familyId) return '/family'
  if (v.leads.length) return `/leader/${v.leads[0].group_id}`
  if (v.regions.length) return '/leader'
  return '/family/start'
}
