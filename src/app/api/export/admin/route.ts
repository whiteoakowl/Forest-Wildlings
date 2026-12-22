import { requirePerm } from '@/lib/auth'
import { csv } from '@/lib/csv'
import { db } from '@/lib/supabase/server'
export async function GET(req: Request) {
  const type = new URL(req.url).searchParams.get('type'), s = await db(), n = `forest-wildlings-${type}`, $ = (c: number) => c / 100
  if (type === 'orders' || type === 'payments') {
    await requirePerm('shop.manage')
    if (type === 'orders') { const { data } = await s.from('orders').select('*').order('number'); return csv(n, ['Order', 'Date', 'Status', 'Items', 'Shipping', 'Total', 'Refunded'], (data ?? []).map(o => [o.number, o.created_at, o.status, $(o.subtotal_cents), $(o.shipping_cents), $(o.total_cents), $(o.refunded_cents)])) }
    const { data } = await s.from('payments').select('*').order('created_at'); return csv(n, ['Date', 'For', 'Amount', 'Status', 'Stripe reference'], (data ?? []).map(p => [p.created_at, p.kind, $(p.amount_cents), p.status, p.stripe_ref]))
  }
  await requirePerm('groups.manage')
  if (type === 'groups') { const { data } = await s.from('groups').select('*, regions(name), group_memberships(status)').order('name'); return csv(n, ['Number', 'Name', 'City', 'State', 'Region', 'Kind', 'Status', 'Members', 'Capacity'], (data ?? []).map(g => [g.group_number, g.name, g.city, g.state, g.regions?.name, g.kind, g.status, g.group_memberships.filter(m => m.status === 'active').length, g.capacity])) }
  if (type === 'service') { const { data } = await s.from('service_submissions').select('served_on, project_name, category, hours, groups(name)').eq('status', 'approved').order('served_on'); return csv(n, ['Date', 'Group', 'Project', 'Type', 'Hours'], (data ?? []).map(r => [r.served_on, r.groups?.name, r.project_name, r.category, r.hours])) }
  return new Response('Unknown report', { status: 400 })
}
