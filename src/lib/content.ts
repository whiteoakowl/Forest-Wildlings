import 'server-only'
import { cache } from 'react'
import { db } from '@/lib/supabase/server'
export const getLevels = cache(async () => (await (await db()).from('levels').select('*').order('id')).data ?? [])
export const getPillars = cache(async () => (await (await db()).from('pillars').select('*').order('position')).data ?? [])
export const getSettings = cache(async () => (await (await db()).from('organization_settings').select('*').single()).data!)
