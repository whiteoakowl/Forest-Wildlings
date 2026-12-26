import { redirect } from 'next/navigation'
import { getViewer, homeFor } from '@/lib/auth'
export const metadata = { robots: { index: false } }
/** Where the installed app opens, and where people land after the second step: their own portal, or sign-in. */
export default async function Start() { const me = await getViewer(); redirect(me ? homeFor(me) : '/login') }
