import { saveSettings } from '@/app/actions/admin'
import { Form } from '@/components/form'
import { Area, Card, Check, Input, PageHead } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { getSettings } from '@/lib/content'
export default async function Settings() { await requirePerm('settings.manage'); const o = await getSettings(); return <><PageHead title="Organization Settings" /><Card><Form action={saveSettings} className="grid gap-5 max-w-2xl"><Input label="Organization name" name="name" defaultValue={o.name} required /><Input label="Public contact email" name="contact_email" type="email" defaultValue={o.contact_email ?? ''} /><Area label="Safeguarding statement" name="safeguarding_statement" rows={7} defaultValue={o.safeguarding_statement ?? ''} required hint="Leaders agree to this when they apply." /><Input label="Shipping charge per order, in dollars" name="shipping" type="number" step="0.01" min={0} defaultValue={(o.shipping_cents / 100).toFixed(2)} required /><Check name="group_registration_open" defaultChecked={o.group_registration_open}>Accept applications for new groups</Check></Form></Card></> }
