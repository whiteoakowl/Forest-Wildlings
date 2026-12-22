import { reset } from '@/app/actions/auth'
import { Form } from '@/components/form'
import { Input } from '@/components/ui'
export const metadata = { title: 'New password' }
export default function Reset() { return <><h1 className="text-2xl!">Choose a new password</h1><Form action={reset} submit="Save password"><Input label="New password" name="password" type="password" autoComplete="new-password" minLength={10} required /><Input label="Type it again" name="again" type="password" autoComplete="new-password" required /></Form></> }
