import { redirect } from 'next/navigation'
import { getViewer, homeFor } from '@/lib/auth'
/** Where the installed app opens: each person's own portal, or sign-in. */
export async function GET() { const me = await getViewer(); redirect(me ? homeFor(me) : '/login') }
