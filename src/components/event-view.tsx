import { cancelEvent, signUpEvent, tellAbsence } from '@/app/actions/family'
import { eventKinds } from '@/lib/format'
import { When } from './local-time'
import { Form } from './form'
import { Card, Check, Input, More, Status } from './ui'
type Ev = { id: string; title: string; kind: string; description: string; starts_at: string; ends_at: string; location: string; safety_info: string; requires_permission: boolean; status: string; cancel_reason: string | null; capacity: number | null }
export function EventInfo({ e }: { e: Ev }) {
  return <Card><p className="flex gap-2 mb-2"><span className="tag">{eventKinds[e.kind]}</span>{e.status === 'cancelled' && <Status s="cancelled" />}</p>{e.cancel_reason && <p className="rounded-xl bg-[#f3e4dc] p-3 mb-3"><strong>Cancelled:</strong> {e.cancel_reason}</p>}<p className="font-bold text-lg"><When at={e.starts_at} end={e.ends_at} /></p><p className="font-bold">{e.location}</p><p className="whitespace-pre-line mt-3 max-w-prose">{e.description}</p>{e.safety_info && <p className="rounded-xl border border-terracotta p-3 mt-4 whitespace-pre-line"><strong>Bring and know:</strong> {e.safety_info}</p>}</Card>
}
export function ChildSignUp({ e, child, reg }: { e: Ev; child: { id: string; first_name: string }; reg?: { status: string; absence_note: string } }) {
  const on = reg && reg.status !== 'cancelled', open = e.status === 'scheduled' && new Date(e.ends_at) > new Date()
  return <Card title={child.first_name} action={on ? <Status s={reg.status} /> : undefined}>{!open ? <p className="muted">Sign-up is closed.</p> : on ? <><Form action={cancelEvent} hidden={{ event: e.id, child: child.id }} submit="Cancel sign-up" small tone="line" confirm={`Take ${child.first_name} off this event?`} /><More label={reg.absence_note ? 'Change absence note' : 'Tell leaders about an absence'}><Form action={tellAbsence} hidden={{ event: e.id, child: child.id }} submit="Send" small><Input label="Late, leaving early or cannot come" name="note" defaultValue={reg.absence_note} required maxLength={500} /></Form></More></> : <Form action={signUpEvent} hidden={{ event: e.id, child: child.id }} submit={`Sign up ${child.first_name}`}>{e.requires_permission && <Check name="permission" required>I give permission for {child.first_name} to take part, and I have read the safety notes.</Check>}</Form>}</Card>
}
