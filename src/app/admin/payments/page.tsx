import { PageHead, Status, Table } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { day, money } from '@/lib/format'
import { db } from '@/lib/supabase/server'
export default async function Payments() { await requirePerm('shop.manage'); const { data } = await (await db()).from('payments').select('*').order('created_at', { ascending: false }).limit(300); return <><PageHead title="Payments" action={<a download className="btn btn-line" href="/api/export/admin?type=payments">Download spreadsheet</a>}>Recorded only when Stripe confirms them.</PageHead><Table head={['Date', 'For', 'Amount', 'Status', 'Stripe reference']} empty="No payments yet.">{(data ?? []).map(p => <tr key={p.id}><td>{day(p.created_at)}</td><td>{p.kind}</td><td>{money(p.amount_cents, p.currency)}</td><td><Status s={p.status} /></td><td className="text-sm break-all">{p.stripe_ref}</td></tr>)}</Table></> }
