// The building blocks of public pages: what each one is called, which settings it has and what is allowed in them.
// The editor, the safety cleaner and the public pages all read this one list.
import { motifs } from '@/components/motifs'

export type Item = { type: string; props: Record<string, unknown> & { id: string } }
export type PageData = { root: { props: { title: string; description: string; menu?: string } }; content: Item[] }
export type Field =
  | { k: 'text' | 'area' | 'rich'; l: string; max: number; inline?: boolean; plain?: 'words' | 'line' }
  | { k: 'pick'; l: string; o: [string, string][] }
  | { k: 'keep' } // remembered, never shown
  | { k: 'link'; l: string } | { k: 'image'; l: string } | { k: 'slot' }
  | { k: 'list'; l: string; one: string; max: number; f: Record<string, Field>; d: Record<string, unknown> }
export type Block = { l: string; group: string; f: Record<string, Field>; d: Record<string, unknown> }

const text = (l: string, max = 160, inline = false): Field => ({ k: 'text', l, max, inline })
const area = (l: string, max = 1200, inline = false): Field => ({ k: 'area', l, max, inline })
const rich = (l: string): Field => ({ k: 'rich', l, max: 20000, inline: true })
const pick = (l: string, ...o: [string, string][]): Field => ({ k: 'pick', l, o })
const link = (l = 'Goes to'): Field => ({ k: 'link', l }), image = (l = 'Picture'): Field => ({ k: 'image', l }), slot: Field = { k: 'slot' }
const yes = (l: string) => pick(l, ['no', 'No'], ['yes', 'Yes'])
const align = pick('Line up', ['left', 'Left'], ['center', 'Middle'], ['right', 'Right'])
const cols = pick('Across on a computer', ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'])
const gap = pick('Space between', ['small', 'Small'], ['normal', 'Normal'], ['large', 'Large'])
const hide = pick('Show on', ['no', 'Every screen'], ['phone', 'Not on phones'], ['computer', 'Only on phones'])
const back = pick('Background', ['none', 'Plain'], ['white', 'White'], ['pale', 'Pale green'], ['sand', 'Sand'], ['deep', 'Dark green'], ['photo', 'Your picture'])

export const blocks: Record<string, Block> = {
  Hero: { l: 'Page top', group: 'Layout', f: { title: text('Title', 120, true), tagline: text('Line under the title', 160, true), text: rich('Opening words'), look: pick('Look', ['pale', 'Pale green'], ['woodland', 'Drawn woodland'], ['dark', 'Dark with the award patch'], ['photo', 'Your picture']), image: image('Picture, if you chose “Your picture”'), align: pick('Line up', ['left', 'Left'], ['center', 'Middle']), content: slot, hide }, d: { title: 'A new page', tagline: '', text: '<p>Say what this page is for in a sentence.</p>', look: 'pale', image: '', align: 'left', content: [] } },
  Section: { l: 'Section', group: 'Layout', f: { background: back, image: image('Picture, if you chose “Your picture”'), space: pick('Space above and below', ['none', 'None'], ['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']), width: pick('Width', ['narrow', 'Narrow, best for reading'], ['normal', 'Normal'], ['full', 'Edge to edge']), gap, content: slot, hide }, d: { background: 'none', image: '', space: 'normal', width: 'normal', gap: 'normal', content: [] } },
  Columns: { l: 'Columns', group: 'Layout', f: { layout: pick('Shape', ['1-1', 'Two, equal'], ['2-1', 'Two, left wider'], ['1-2', 'Two, right wider'], ['1-1-1', 'Three'], ['1-1-1-1', 'Four']), gap, valign: pick('Up and down', ['top', 'Top'], ['middle', 'Middle'], ['bottom', 'Bottom']), phone: pick('On phones', ['stack', 'One under the other'], ['reverse', 'One under the other, last first'], ['keep', 'Keep side by side']), a: slot, b: slot, c: slot, e: slot, hide }, d: { layout: '1-1', gap: 'large', valign: 'top', phone: 'stack', a: [], b: [], c: [], e: [] } },
  Grid: { l: 'Grid', group: 'Layout', f: { cols, gap, content: slot, hide }, d: { cols: '3', gap: 'normal', content: [] } },
  Box: { l: 'Box', group: 'Layout', f: { look: pick('Look', ['card', 'White card'], ['panel', 'Pale green'], ['line', 'Line on the left'], ['alert', 'Important notice']), align, content: slot, hide }, d: { look: 'card', align: 'left', content: [] } },
  Space: { l: 'Empty space', group: 'Layout', f: { size: pick('Size', ['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']), hide }, d: { size: 'normal' } },
  Divider: { l: 'Line', group: 'Layout', f: { hide }, d: {} },
  Heading: { l: 'Heading', group: 'Words', f: { text: text('Words', 160, true), level: pick('Kind', ['h2', 'Main heading'], ['h3', 'Smaller heading'], ['h4', 'Smallest heading']), size: pick('Size', ['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']), align, hide }, d: { text: 'A heading', level: 'h2', size: 'normal', align: 'left' } },
  Text: { l: 'Text', group: 'Words', f: { text: rich('Words'), size: pick('Style', ['normal', 'Normal'], ['large', 'Large'], ['story', 'Storybook letters'], ['quiet', 'Quiet']), align, wide: yes('Use the full width'), hide }, d: { text: '<p>Write here.</p>', size: 'normal', align: 'left', wide: 'no' } },
  Buttons: { l: 'Buttons', group: 'Words', f: { items: { k: 'list', l: 'Buttons', one: 'label', max: 6, f: { label: text('Words', 60), href: link(), look: pick('Look', ['main', 'Green'], ['clay', 'Clay'], ['line', 'White'], ['link', 'Underlined words']) }, d: { label: 'Learn more', href: '/about', look: 'main' } }, size: pick('Size', ['normal', 'Normal'], ['large', 'Large']), align, hide }, d: { items: [{ label: 'Learn more', href: '/about', look: 'main' }], size: 'normal', align: 'left' } },
  Cards: { l: 'Cards', group: 'Words', f: { items: { k: 'list', l: 'Cards', one: 'title', max: 24, f: { title: text('Title', 120, true), text: area('Words', 1200, true), image: image('Picture (optional)'), alt: text('What the picture shows', 200), href: link('Goes to (optional)') }, d: { title: 'A card', text: 'A few words about it.', image: '', alt: '', href: '' } }, cols, look: pick('Look', ['card', 'White cards'], ['panel', 'Pale green'], ['line', 'Line on the left']), numbers: yes('Number them'), level: pick('Titles are', ['h2', 'Main headings'], ['h3', 'Smaller headings']), hide }, d: { items: [1, 2, 3].map(() => ({ title: 'A card', text: 'A few words about it.', image: '', alt: '', href: '' })), cols: '3', look: 'card', numbers: 'no', level: 'h3' } },
  Checklist: { l: 'Leaf list', group: 'Words', f: { items: { k: 'list', l: 'Lines', one: 'text', max: 40, f: { text: text('Words', 300, true) }, d: { text: 'A new line' } }, cols: pick('Across on a computer', ['1', '1'], ['2', '2'], ['3', '3']), hide }, d: { items: [{ text: 'First thing' }, { text: 'Second thing' }], cols: '1' } },
  Quote: { l: 'Quote', group: 'Words', f: { text: area('Words', 800, true), by: text('Who said it (optional)', 160), hide }, d: { text: 'Words worth stopping for.', by: '' } },
  Questions: { l: 'Questions and answers', group: 'Words', f: { items: { k: 'list', l: 'Questions', one: 'q', max: 60, f: { q: text('Question', 200), a: area('Answer', 2000) }, d: { q: 'A question?', a: 'The answer.' } }, hide }, d: { items: [{ q: 'A question?', a: 'The answer.' }] } },
  Image: { l: 'Picture', group: 'Pictures', f: { image: image(), alt: text('What the picture shows, for people who cannot see it', 200), shape: pick('Shape', ['natural', 'As it is'], ['wide', 'Wide'], ['square', 'Square'], ['round', 'Circle']), width: pick('Width', ['small', 'Small'], ['half', 'Half'], ['full', 'Full']), align, caption: text('Words under it (optional)', 200), href: link('Goes to (optional)'), hide }, d: { image: '', alt: '', shape: 'natural', width: 'full', align: 'center', caption: '', href: '' } },
  Gallery: { l: 'Picture gallery', group: 'Pictures', f: { items: { k: 'list', l: 'Pictures', one: 'alt', max: 40, f: { image: image(), alt: text('What the picture shows', 200) }, d: { image: '', alt: '' } }, cols, hide }, d: { items: [], cols: '3' } },
  Emblem: { l: 'Badge drawing', group: 'Pictures', f: { motif: pick('Drawing', ['award', 'Forest Master patch'], ...Object.keys(motifs).sort().map((m): [string, string] => [m, m[0].toUpperCase() + m.slice(1)])), color: pick('Color', ['#5F8460', 'Green'], ['#4F7C8A', 'Lake blue'], ['#A5664A', 'Clay'], ['#7A5F86', 'Heather'], ['#B07D2E', 'Honey'], ['#334239', 'Deep green']), size: pick('Size', ['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']), align, hide }, d: { motif: 'leaf', color: '#5F8460', size: 'normal', align: 'left' } },
  Pillars: { l: 'The six pillars', group: 'Live content', f: { hide }, d: {} },
  PillarBadges: { l: 'Badges under each pillar', group: 'Live content', f: { hide }, d: {} },
  LevelTrail: { l: 'Level trail', group: 'Live content', f: { hide }, d: {} },
  LevelList: { l: 'Levels in full', group: 'Live content', f: { hide }, d: {} },
  BadgeShow: { l: 'A few badges', group: 'Live content', f: { hide }, d: {} },
  BookShelf: { l: 'Small guidebook shelf', group: 'Live content', f: { hide }, d: {} },
  BookCovers: { l: 'Guidebook covers', group: 'Live content', f: { hide }, d: {} },
  NextEvents: { l: 'Next three events', group: 'Live content', f: { hide }, d: {} },
  Traditions: { l: 'Traditions', group: 'Live content', f: { hide }, d: {} },
  AwardSteps: { l: 'Forest Master requirements', group: 'Live content', f: { hide }, d: {} },
  SourceLinks: { l: 'Research links', group: 'Live content', f: { hide }, d: {} },
  SourceCards: { l: 'Research in full', group: 'Live content', f: { hide }, d: {} },
  ContactForm: { l: 'Contact form', group: 'Live content', f: { hide }, d: {} },
  ContactEmail: { l: 'Headquarters email', group: 'Live content', f: { hide }, d: {} },
  InstallApp: { l: 'Get the app button', group: 'Live content', f: { hide }, d: {} },
  PortalButton: { l: 'Join or open my portal button', group: 'Live content', f: { hide }, d: {} },
  Main: { l: 'The working part of this page', group: 'This page', f: {}, d: {} },
}
for (const b of Object.values(blocks)) if (b.f.hide) b.d = { ...b.d, hide: 'no' }

export const liveTypes = Object.keys(blocks).filter(t => blocks[t].group === 'Live content')
/** Pages with a part that does something, such as a search or a form. That part can be moved but not taken away. */
export const working: Record<string, string> = { '/badges': 'badge search', '/groups': 'group search', '/start-a-group': 'group application', '/events': 'events list', '/shop': 'shop shelves', '/pricing': 'membership plans' }
export const pageNames: [string, string][] = [['/', 'Home'], ['/about', 'About'], ['/philosophy', 'Our Philosophy'], ['/pillars', 'Six Pillars'], ['/levels', 'Our Levels'], ['/badges', 'Badge Program'], ['/guidebooks', 'Guidebooks'], ['/traditions', 'Traditions'], ['/forest-master', 'Forest Master Award'], ['/groups', 'Find a Group'], ['/start-a-group', 'Start a Group'], ['/events', 'Events'], ['/shop', 'Shop'], ['/pricing', 'Membership and Pricing'], ['/leader-resources', 'Leader Resources'], ['/app', 'Get the app'], ['/faq', 'FAQ'], ['/contact', 'Contact'], ['/privacy', 'Privacy and safety']]
/** Addresses other parts of the site already use. */
export const reserved = ['account-paused', 'admin', 'api', 'auth', 'award', 'cart', 'family', 'favicon', 'forgot', 'icon', 'icons', 'join', 'journey', 'leader', 'library', 'login', 'manifest', 'notifications', 'offline', 'register', 'reset', 'robots', 'sitemap', 'start', 'two-step', ...pageNames.map(([p]) => p.slice(1)).filter(Boolean)]
export const goodLink = (v: string) => /^(\/(?![/\\])[^\s\\]*|#[\w-]+|https:\/\/[^\s\\]+|mailto:[^\s]+@[^\s]+|tel:[+\d() -]+)$/i.test(v)
export const goodImage = (v: string) => /^[0-9a-f-]{36}\.jpg$/.test(v)
export const imageUrl = (v: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/site-images/${v}`
