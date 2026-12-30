export const money = (cents: number, currency = 'usd') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100)
export const day = (d: string | Date) => new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: typeof d === 'string' && d.length === 10 ? 'UTC' : undefined }).format(new Date(d))
export const hours = (n: number) => `${Number(n.toFixed(2))} ${n === 1 ? 'hour' : 'hours'}`
/** A moment some days from now, for database filters. */
export const daysFromNow = (n: number) => new Date(Date.now() + n * 864e5).toISOString()
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
/** The word each level works under on the woodland journey, by level number. */
export const steps: Record<number, string> = { 1: 'Discover', 2: 'Grow', 3: 'Explore', 4: 'Learn', 5: 'Master', 7: 'Protect', 8: 'Guide' }
export const eventKinds = { hike: 'Nature hike', forest_school: 'Forest school day', garden: 'Garden project', service: 'Community service', camp: 'Camp or outdoor adventure', meeting: 'Group meeting', ceremony: 'Ceremony', workshop: 'Workshop', seasonal: 'Seasonal celebration' } as Record<string, string>
export const postKinds = { announcement: 'Announcement', reminder: 'Event reminder', news: 'Group news', recap: 'Activity recap', notice: 'Important notice' } as Record<string, string>
export const serviceKinds = { cleanup: 'Environmental cleanup', tree_planting: 'Tree planting', community_garden: 'Community gardening', conservation: 'Wildlife conservation', community_assistance: 'Community assistance', food_donation: 'Food donations', community_event: 'Community event', trail: 'Trail maintenance', leadership: 'Service leadership', other: 'Other approved service' } as Record<string, string>
export const consentKinds = {
  child_account: ['Own sign-in', 'My child may use a username and password I create, with the child portal only.'],
  group_photos: ['Group photos', 'Leaders may share photos that include my child in the private group album.'],
  public_photos: ['Public photos', 'Forest Wildlings may ask to use a photo of my child in public materials.'],
  group_messaging: ['Supervised messaging', 'My child may post in the leader-moderated group circle. I can see everything they write.'],
} as Record<string, [string, string]>
/** Version of the privacy notice shown when consent is recorded. Change it whenever /privacy changes. */
export const POLICY = '2026-12-draft'
export const childEmail = (username: string) => `${username.toLowerCase()}@child.forestwildlings.invalid`
/** One per person, so each child on a shared tablet is offered the app once. */
export const offerCookie = (id: string) => `app-offer-${id.slice(0, 8)}`
