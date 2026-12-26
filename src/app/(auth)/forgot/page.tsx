import { forgot } from '@/app/actions/auth'
import { Human } from '@/components/human'
import { Form } from '@/components/form'
import { Input } from '@/components/ui'
export const metadata = { title: 'Reset password' }
export default function Forgot() { return <><h1 className="text-2xl!">Reset your password</h1><p className="muted">We will email you a link. Children’s passwords are reset by a parent from the family portal.</p><Form action={forgot} submit="Send the link"><Input label="Email" name="email" type="email" autoComplete="email" required /><Human /></Form></> }
