import Link from 'next/link'
import { register } from '@/app/actions/auth'
import { Human } from '@/components/human'
import { Form } from '@/components/form'
import { Check, Input } from '@/components/ui'
export const metadata = { title: 'Join' }
export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams
  return <><h1 className="text-2xl!">Join Forest Wildlings</h1><p className="muted">Accounts are for parents, guardians, leaders and other adults. You will add your children afterward.</p>
    <Form action={register} submit="Create my account" hidden={{ next }}><Input label="Your full name" name="full_name" autoComplete="name" required /><Input label="Email" name="email" type="email" autoComplete="email" required /><Input label="Password" name="password" type="password" autoComplete="new-password" minLength={10} required hint="At least 10 characters" />
      <Check name="adult" required>I am 18 or older.</Check><Check name="terms" required>I have read the <Link className="link" href="/privacy">privacy and safety notice</Link>.</Check><Human /></Form>
    <p>Already have an account? <Link className="link" href="/login">Log in</Link></p></>
}
