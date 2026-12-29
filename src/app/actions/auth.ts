'use server'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { formObject, type FormState } from '@/lib/action'
import { homeFor, getViewer } from '@/lib/auth'
import { childEmail } from '@/lib/format'
import { slot, SLOW_DOWN, visitor } from '@/lib/guard'
import { report } from '@/lib/report'
import { adminDb, db } from '@/lib/supabase/server'

const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://127.0.0.1:3000'
/** Only same-site paths, so a crafted link cannot send people elsewhere after sign-in. */
const safeNext = (n: unknown) => typeof n === 'string' && /^\/(?![\/\\])/.test(n) ? n : null
const password = z.string().min(10, 'Use at least 10 characters').max(72)
const SENT = 'Almost there. Open the link we just sent to your email.'
const bad = (e: z.ZodError): FormState => ({ error: 'Please check your answers.', fields: Object.fromEntries(e.issues.map(i => [String(i.path[0]), i.message])) })

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const id = String(fd.get('email') ?? '').trim(), s = await db(), ip = await visitor()
  // Ten tries from one place, a hundred from everywhere, so nobody can guess for long or easily lock a family out.
  if (!await slot('login', `${ip}|${id}`, 10, 15) || !await slot('login-all', id, 100, 60) || !await slot('login-ip', ip, 60, 15)) return { error: SLOW_DOWN }
  const { error } = await s.auth.signInWithPassword({ email: id.includes('@') ? id : childEmail(id), password: String(fd.get('password') ?? '') })
  if (error?.status === 429) return { error: SLOW_DOWN }
  if (error?.code === 'user_banned') return { error: 'This sign-in is paused. Children, ask your parent or guardian. Adults, please contact us.' }
  if (error) return { error: error.code === 'email_not_confirmed' ? 'Please confirm your email first. Check your inbox for our message.' : 'That name and password do not match.' }
  const me = await getViewer()
  const next = safeNext(fd.get('next'))
  if (me?.needsTwoStep) redirect(`/two-step${next ? `?next=${encodeURIComponent(next)}` : ''}`)
  redirect(next ?? (me ? homeFor(me) : '/'))
}
export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const p = z.object({ full_name: z.string().trim().min(2, 'Please enter your name').max(120), email: z.email('Please enter your email'), password, adult: z.literal('on', 'Only adults can open an account'), terms: z.literal('on', 'Please read and accept the privacy notice') }).safeParse(formObject(fd))
  if (fd.get('website')) return { ok: SENT } // only bots fill this in
  if (!p.success) return bad(p.error)
  if (!await slot('register', await visitor(), 5, 60) || !await slot('register-all', 'all', 200, 60)) return { error: SLOW_DOWN }
  const { data: pass, error: closed } = await adminDb().rpc('sign_up_pass') // Auth refuses anyone who did not come through here
  if (closed) { await report('registration', closed); return { error: 'We could not create the account. Please try again.' } }
  const { error } = await (await db()).auth.signUp({ email: p.data.email, password: p.data.password, options: { data: { full_name: p.data.full_name, pass }, emailRedirectTo: `${site}/auth/confirm?next=${encodeURIComponent(safeNext(fd.get('next')) ?? '/family/start')}` } })
  if (error && error.status !== 429 && error.code !== 'weak_password') await report('registration', error)
  if (error) return { error: error.status === 429 ? SLOW_DOWN : error.code === 'weak_password' ? 'Please choose a stronger password.' : 'We could not create the account. Please try again.' }
  return { ok: SENT }
}
export async function forgot(_: FormState, fd: FormData): Promise<FormState> {
  const p = z.email().safeParse(String(fd.get('email') ?? '').trim())
  if (!p.success) return { error: 'Please enter your email address. Children: ask your parent to reset your password.' }
  const done = { ok: 'If that address has an account, a reset link is on its way.' }
  if (fd.get('website')) return done
  if (!await slot('forgot', p.data, 4, 60) || !await slot('forgot-ip', await visitor(), 15, 60)) return { error: SLOW_DOWN }
  const { error } = await (await db()).auth.resetPasswordForEmail(p.data, { redirectTo: `${site}/auth/confirm?next=/reset` })
  if (error && error.status !== 429) await report('password email', error)
  return done
}
export async function reset(_: FormState, fd: FormData): Promise<FormState> {
  const p = password.safeParse(fd.get('password'))
  if (!p.success) return { error: p.error.issues[0].message }
  if (fd.get('password') !== fd.get('again')) return { error: 'The two passwords do not match.' }
  const me = await getViewer(), s = await db()
  if (!me) return { error: 'This link has expired. Please ask for a new one.' }
  if (me.isChild) return { error: 'Please ask your parent to change your password.' }
  if (me.hasFactor && me.needsTwoStep) redirect('/two-step?next=/reset')
  const { error } = await s.auth.updateUser({ password: p.data })
  if (error) return { error: error.code === 'same_password' ? 'Please choose a new password.' : 'We could not change the password. Please ask for a new link.' }
  await s.auth.signOut({ scope: 'others' }) // whoever else had the old password is out
  redirect(homeFor(me))
}
export async function signOut() { await (await db()).auth.signOut({ scope: 'local' }); redirect('/') }

/** Two-step sign-in, with any authenticator app. These run before the second step, so they check the person themselves. */
export type TwoStep = { qr?: string; secret?: string; factor?: string; error?: string } | null
export async function beginTwoStep(): Promise<TwoStep> {
  const me = await getViewer(), s = await db()
  if (!me || me.isChild || me.hasFactor) return { error: 'Please sign in again.' }
  const { data: f } = await s.auth.mfa.listFactors()
  for (const old of f?.all.filter(x => x.status === 'unverified') ?? []) await s.auth.mfa.unenroll({ factorId: old.id })
  const { data, error } = await s.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Authenticator app', issuer: 'Forest Wildlings' })
  if (error) { await report('two-step set-up', error); return { error: 'We could not start. Please try again.' } }
  return { qr: data.totp.qr_code, secret: data.totp.secret, factor: data.id }
}
export async function checkTwoStep(_: FormState, fd: FormData): Promise<FormState> {
  const me = await getViewer(), s = await db(), code = String(fd.get('code') ?? '').replace(/\s/g, '')
  if (!me || me.isChild) return { error: 'Please sign in again.' }
  if (!/^\d{6}$/.test(code)) return { error: 'Enter the six numbers from your app.' }
  if (!await slot('two-step', me.id, 10, 15)) return { error: SLOW_DOWN }
  const { data: f } = await s.auth.mfa.listFactors(), factor = f?.totp[0]?.id ?? (me.hasFactor ? undefined : f?.all.find(x => x.id === fd.get('factor'))?.id)
  if (!factor) return { error: 'Please start again.' }
  if ((await s.auth.mfa.challengeAndVerify({ factorId: factor, code })).error) return { error: 'That code did not match. Wait for the next one and try again.' }
  redirect(safeNext(fd.get('next')) ?? '/start')
}
export async function stopTwoStep(): Promise<FormState> {
  const me = await getViewer(), s = await db()
  if (!me || me.needsTwoStep) return { error: 'Please sign in again.' }
  if (me.staff) return { error: 'Headquarters accounts must keep two-step sign-in on.' }
  const { data: f } = await s.auth.mfa.listFactors()
  for (const x of f?.totp ?? []) if ((await s.auth.mfa.unenroll({ factorId: x.id })).error) return { error: 'We could not turn it off. Please try again.' }
  redirect('/two-step')
}
