import { cancelGuardianInvite, changePassword, inviteGuardian, renameFamily, saveProfile } from '@/app/actions/family'
import { Human } from '@/components/human'
import { Form } from '@/components/form'
import { CopyLink } from '@/components/print-button'
import { Card, Input, PageHead } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
import { day } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Account() {
  const me = await requireAdult(), s = await db()
  const [{ data: g }, { data: inv }] = me.familyId ? await Promise.all([s.from('guardians').select('user_id, relationship, profiles(full_name)').eq('family_id', me.familyId), s.from('family_invitations').select('*').eq('family_id', me.familyId).is('used_at', null).gt('expires_at', new Date().toISOString())]) : [{ data: null }, { data: null }]
  return <><PageHead title="Account settings">{me.email}</PageHead><div className="grid gap-6 lg:grid-cols-2 items-start"><Card title="About you"><Form action={saveProfile}><Input label="Full name" name="full_name" defaultValue={me.name} required /><Input label="Phone" name="phone" type="tel" defaultValue={me.phone} /></Form></Card>
    <Card title="Password"><Form action={changePassword} submit="Change password" reset><Input label="Current password" name="current" type="password" autoComplete="current-password" required /><Input label="New password" name="password" type="password" autoComplete="new-password" minLength={10} required /><Human /></Form></Card>
    {me.familyId && <Card title="Family"><Form action={renameFamily}><Input label="Family name" name="name" defaultValue={me.familyName} required /></Form><h3 className="mt-6 mb-2">Guardians</h3><ul className="ticks">{g?.map(x => <li key={x.user_id}>{x.profiles?.full_name || 'Guardian'}, {x.relationship}</li>)}</ul></Card>}
    {me.familyId && <Card title="Invite another guardian"><p className="mb-4">They will see and manage everything you can. The link works once, for seven days.</p><Form action={inviteGuardian} submit="Create a link" small /><ul className="grid gap-3 mt-4">{inv?.map(i => <li key={i.token} className="flex flex-wrap items-center gap-2"><CopyLink path={`/family/invite/${i.token}`} /><span className="muted text-sm">until {day(i.expires_at)}</span><Form action={cancelGuardianInvite} hidden={{ token: i.token }} submit="Cancel" small tone="line" /></li>)}</ul></Card>}</div></>
}
