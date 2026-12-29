'use server'
import { action, text, z } from '@/lib/action'
export const joinElders = action(z.object({}), async (_, { s, me }) => s.from('elders').insert({ user_id: me.id }), 'Welcome, Elder')
export const saveElderSteps = action(z.object({ steps: z.array(text(200)).max(30).default([]) }), async (d, { s, me }) => s.from('elders').update({ steps: d.steps }).eq('user_id', me.id))
export const leaveElders = action(z.object({}), async (_, { s, me }) => s.from('elders').delete().eq('user_id', me.id), 'You have left the Woodland Elders')
