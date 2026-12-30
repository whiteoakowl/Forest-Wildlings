import 'server-only'
import { cache } from 'react'
import { db } from '@/lib/supabase/server'
/** Every level, with the adult one last. Use this only where nothing about a child is being chosen. */
export const getAllLevels = cache(async () => (await (await db()).from('levels').select('*').order('id')).data ?? [])
/** The six levels children can be in. Number 6 is not used: it joined Forest Guardians, number 7. */
export const getLevels = async () => (await getAllLevels()).filter(l => l.audience === 'youth')
/** The ages on a badge. One that every level can earn is for everybody. */
export const badgeAges = (b: { level_ids: number[]; min_age: number; max_age: number }) => b.level_ids.includes(1) && b.level_ids.includes(8) ? 'All ages' : b.level_ids.includes(8) ? `Ages ${b.min_age} and up` : `Ages ${b.min_age} to ${b.max_age}`
export const getPillars = cache(async () => (await (await db()).from('pillars').select('*').order('position')).data ?? [])
export const getSettings = cache(async () => (await (await db()).from('organization_settings').select('*').single()).data!)
