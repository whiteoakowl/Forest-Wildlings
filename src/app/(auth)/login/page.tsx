import Link from 'next/link'
import { signIn } from '@/app/actions/auth'
import { Human } from '@/components/human'
import { Form } from '@/components/form'
import { Input } from '@/components/ui'
export const metadata = { title: 'Log in' }
export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; expired?: string }> }) {
  const { next, expired } = await searchParams
  return <><h1 className="text-2xl!">Welcome back</h1><p className="muted">Families, leaders, children and staff all sign in here. We take you to the right place.</p>
    {expired && <p className="rounded-xl bg-[#f3e4dc] p-3">That link has expired or was already used. Sign in, or ask for a new one.</p>}
    <Form action={signIn} submit="Log in" hidden={{ next }}><Input label="Email or child username" name="email" autoComplete="username" required /><Input label="Password" name="password" type="password" autoComplete="current-password" required /><Human /></Form>
    <p className="flex flex-wrap gap-x-5 gap-y-2"><Link className="link" href="/forgot">Forgot password?</Link><Link className="link" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Create an adult account</Link></p></>
}
