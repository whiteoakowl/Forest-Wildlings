import 'server-only'
import { revalidatePath } from 'next/cache'
import { after } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/supabase/server'
import { report } from '@/lib/report'
import { getViewer, type Viewer } from '@/lib/auth'

export type FormState = { ok?: string; error?: string; fields?: Record<string, string> } | null
type Result = { error?: { message: string; code?: string } | string | null; ok?: string } | void

/** Messages raised on purpose by our database functions (P0001) are safe to show. Everything else is logged and hidden. */
export function explain(e: { message: string; code?: string }) {
  if (e.code === 'P0001') return e.message
  if (e.code === '23505') return 'That already exists.'
  if (e.code === '42501') return 'You do not have permission to do that.'
  after(() => report(`database ${e.code ?? ''}`, e))
  return 'Something went wrong. Please try again.'
}

/** Turns a form into validated input. Repeated names (or names ending in []) become arrays. */
export function formObject(fd: FormData) {
  const o: Record<string, unknown> = {}
  for (const k of new Set(fd.keys())) {
    if (k.startsWith('$')) continue
    const all = fd.getAll(k)
    if (k.endsWith('[]')) o[k.slice(0, -2)] = all.filter(v => v !== '')
    else o[k] = all[0]
  }
  return o
}

type Ctx = { s: Awaited<ReturnType<typeof db>>; me: Viewer }
/** Wraps a server action: sign-in check, input validation, friendly errors, refreshed data. */
export function action<S extends z.ZodType>(schema: S, run: (input: z.output<S>, ctx: Ctx) => Promise<Result>, ok = 'Saved') {
  return async (_prev: FormState, fd: FormData): Promise<FormState> => {
    const me = await getViewer()
    if (!me || me.needsTwoStep) return { error: 'Please sign in again.' }
    const parsed = schema.safeParse(formObject(fd))
    if (!parsed.success) {
      const fields: Record<string, string> = {}
      for (const i of parsed.error.issues) fields[String(i.path[0] ?? '')] ??= i.message
      return { error: 'Please check the highlighted answers.', fields }
    }
    const res = await run(parsed.data, { s: await db(), me })
    if (res?.error) return { error: typeof res.error === 'string' ? res.error : explain(res.error) }
    revalidatePath('/', 'layout')
    return { ok: res?.ok ?? ok }
  }
}

export const id = z.uuid('Please choose an option')
export const text = (max = 500, min = 1) => z.string().trim().min(min, min > 1 ? `Please write at least ${min} characters` : 'This is required').max(max, `Please keep this under ${max} characters`)
export const optional = (max = 2000) => z.string().trim().max(max).default('')
export const bool = z.preprocess(v => v === 'on' || v === 'true', z.boolean())
export const levelIds = z.array(z.coerce.number().int().min(1).max(7)).default([])
/** Badges are for the adult level too. */
export const badgeLevelIds = z.array(z.coerce.number().int().min(1).max(8)).default([])
export const date = z.iso.date('Please enter a date')
export { z }
