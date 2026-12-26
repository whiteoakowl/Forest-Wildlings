import { resolveError } from '@/app/actions/admin'
import { Form } from '@/components/form'
import { When } from '@/components/local-time'
import { Card, PageHead, Table } from '@/components/ui'
import { requirePerm } from '@/lib/auth'
import { db } from '@/lib/supabase/server'
export default async function Health() {
  await requirePerm('settings.manage')
  const { data } = await (await db()).from('error_events').select('*').order('last_at', { ascending: false }).limit(200), e = process.env, live = /_live_/.test(e.STRIPE_SECRET_KEY ?? '')
  const checks: [string, boolean, string][] = [
    ['Spam check on public forms', !!(e.TURNSTILE_SITE_KEY && e.TURNSTILE_SECRET_KEY), 'Set the two Turnstile keys, and turn on CAPTCHA in Supabase.'],
    ['Card payments', !!e.STRIPE_SECRET_KEY, 'Set the Stripe key.'],
    ['Payment confirmations from Stripe', !!e.STRIPE_WEBHOOK_SECRET, 'Set the Stripe webhook secret.'],
    ['Secure address', (e.NEXT_PUBLIC_SITE_URL ?? '').startsWith('https://'), 'Set the site address to one that begins with https.']]
  const row = (x: NonNullable<typeof data>[number]) => <tr key={x.id}><td>{x.source}</td><td className="text-sm break-words max-w-md">{x.message}<span className="block muted">{x.path}</span></td><td>{x.times}</td><td><When at={x.last_at} /></td><td>{!x.resolved_at && <Form action={resolveError} hidden={{ id: x.id }} submit="Fixed" small tone="line" />}</td></tr>
  return <><PageHead title="Site Health">Problems are recorded without names, emails or messages. You get a notification when a new one appears or an old one returns.</PageHead><div className="grid gap-6">
    <Card title="Set-up"><ul className="grid gap-2">{checks.map(([n, ok, fix]) => <li key={n}><strong>{n}: {ok ? 'on' : 'not set up'}</strong>{!ok && <span className="muted"> {fix}</span>}</li>)}{e.STRIPE_SECRET_KEY && <li><strong>Stripe is in {live ? 'live' : 'test'} mode</strong></li>}</ul></Card>
    <Card title="Open problems"><Table head={['Where', 'What', 'Times', 'Last seen', '']} empty="No open problems.">{(data ?? []).filter(x => !x.resolved_at).map(row)}</Table></Card>
    <Card title="Fixed"><Table head={['Where', 'What', 'Times', 'Last seen', '']} empty="None yet.">{(data ?? []).filter(x => x.resolved_at).map(row)}</Table></Card></div></>
}
