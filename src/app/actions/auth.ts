'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { formObject, type FormState } from '@/lib/action'
import { homeFor, getViewer } from '@/lib/auth'
import { childEmail } from '@/lib/format'
import { db } from '@/lib/supabase/server'

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://127.0.0.1:3000'
/** Only same-site paths, so a crafted link cannot send people elsewhere after sign-in. */
const safeNext = (n: unknown) => typeof n === 'string' && /^\/(?![\/\\])/.test(n) ? n : null
const password = z.string().min(10, 'Use at least 10 characters').max(72)
const bad = (e: z.ZodError): FormState => ({ error: 'Please check your answers.', fields: Object.fromEntries(e.issues.map(i => [String(i.path[0]), i.message])) })

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get('email') ?? '').trim(), s = await db()
  const { error } = await s.auth.signInWithPassword({ email: id.includes('@') ? id : childEmail(id), password: String(fd.get('password') ?? '') })
  if (error?.code === 'user_banned') return { error: 'This sign-in is paused. Ask your parent or guardian.' }
  if (error) return { error: error.code === 'email_not_confirmed' ? 'Please confirm your email first. Check your inbox for our message.' : 'That name and password do not match.' }
  const me = await getViewer()
  redirect(safeNext(fd.get('next')) ?? (me ? homeFor(me) : '/'))
}
export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const p = z.object({ full_name: z.string().trim().min(2, 'Please enter your name').max(120), email: z.email('Please enter your email'), password, adult: z.literal('on', 'Only adults can open an account'), terms: z.literal('on', 'Please read and accept the privacy notice') }).safeParse(formObject(fd))
  if (!p.success) return bad(p.error)
  const { error } = await (await db()).auth.signUp({ email: p.data.email, password: p.data.password, options: { data: { full_name: p.data.full_name }, emailRedirectTo: `${site}/auth/confirm?next=${encodeURIComponent(safeNext(fd.get('next')) ?? '/family/start')}` } })
  if (error) return { error: error.status === 429 ? 'Too many attempts. Please wait a little and try again.' : error.code === 'weak_password' ? 'Please choose a stronger password.' : 'We could not create the account. Please try again.' }
  return { ok: 'Almost there. Open the link we just sent to your email.' }
}
export async function forgot(_: FormState, fd: FormData): Promise<FormState> {
  const p = z.email().safeParse(String(fd.get('email') ?? '').trim())
  if (!p.success) return { error: 'Please enter your email address. Children: ask your parent to reset your password.' }
  await (await db()).auth.resetPasswordForEmail(p.data, { redirectTo: `${site}/auth/confirm?next=/reset` })
  return { ok: 'If that address has an account, a reset link is on its way.' }
}
export async function reset(_: FormState, fd: FormData): Promise<FormState> {
  const p = password.safeParse(fd.get('password'))
  if (!p.success) return { error: p.error.issues[0].message }
  if (fd.get('password') !== fd.get('again')) return { error: 'The two passwords do not match.' }
  const me = await getViewer()
  if (!me) return { error: 'This link has expired. Please ask for a new one.' }
  if (me.isChild) return { error: 'Please ask your parent to change your password.' }
  const { error } = await (await db()).auth.updateUser({ password: p.data })
  if (error) return { error: error.code === 'same_password' ? 'Please choose a new password.' : 'We could not change the password. Please ask for a new link.' }
  redirect(homeFor(me))
}
export async function signOut() { await (await db()).auth.signOut({ scope: 'local' }); redirect('/') }
