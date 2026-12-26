'use server'
import { cookies } from 'next/headers'
import { getViewer } from '@/lib/auth'
import { offerCookie } from '@/lib/format'
/** Remembers, on this device, that this person has answered the app offer. */
export async function answerOffer() {
  const me = await getViewer(); if (!me) return
  ;(await cookies()).set(offerCookie(me.id), '1', { httpOnly: true, sameSite: 'lax', secure: process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https:'), maxAge: 400 * 86400, path: '/' })
}
