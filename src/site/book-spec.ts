// The pieces a guidebook chapter is made of, for the editor. Books are stored in the plain writing format of src/lib/markup.ts.
import { motifs } from '@/components/motifs'
import { kinds } from '@/art/make'
import type { Block, Field } from './spec'
const drawing: Field = { k: 'pick', l: 'Drawing', o: Object.keys(motifs).sort().map((m): [string, string] => [m, m[0].toUpperCase() + m.slice(1)]) }
const size: Field = { k: 'pick', l: 'Size', o: [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']] }
const rich = (l: string, plain: 'words' | 'line'): Field => ({ k: 'rich', l, max: 60000, inline: true, plain })
const count = (l: string, from: number, to: number, step = 1): Field => ({ k: 'pick', l, o: Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i): [string, string] => [String(from + i * step), String(from + i * step)]) })
export const bookBlocks: Record<string, Block> = {
  Chapter: { l: 'Chapter', group: 'The book', f: { section: { k: 'keep' }, title: { k: 'text', l: 'Chapter title', max: 140, inline: true }, leaders: { k: 'pick', l: 'Who reads this chapter', o: [['no', 'Everyone who can open the book'], ['yes', 'Leaders and headquarters only']] }, content: { k: 'slot' } }, d: { section: '', title: 'A new chapter', leaders: 'no', content: [] } },
  Side: { l: 'Side by side', group: 'The book', f: { a: { k: 'slot' }, b: { k: 'slot' } }, d: { a: [], b: [] } },
  Heading: { l: 'Heading', group: 'Words', f: { text: { k: 'text', l: 'Words', max: 200, inline: true } }, d: { text: 'A heading' } },
  Words: { l: 'Words and lists', group: 'Words', f: { text: rich('Words', 'words') }, d: { text: '<p>Write here.</p>' } },
  Ticks: { l: 'Tick list', group: 'Words', f: { text: rich('One line for each box', 'words') }, d: { text: '<ul><li><p>First thing</p></li><li><p>Second thing</p></li></ul>' } },
  Safety: { l: 'Safety note', group: 'Words', f: { text: rich('Advice', 'line') }, d: { text: '<p>What a grown-up should watch for.</p>' } },
  Quote: { l: 'Quote', group: 'Words', f: { text: rich('Words', 'line') }, d: { text: '<p>Words to remember.</p>' } },
  Art: { l: 'Our drawings', group: 'Pictures', f: { motif: drawing, size }, d: { motif: 'leaf', size: 'normal' } },
  Photo: { l: 'Your picture', group: 'Pictures', f: { image: { k: 'image', l: 'Picture' }, alt: { k: 'text', l: 'What the picture shows, for people who cannot see it', max: 200 }, size }, d: { image: '', alt: '', size: 'normal' } },
  Hunt: { l: 'Picture hunt', group: 'Pictures', f: { items: { k: 'list', l: 'Pictures', one: 'label', max: 24, f: { motif: drawing, label: { k: 'text', l: 'Name', max: 60 } }, d: { motif: 'leaf', label: 'Leaf' } } }, d: { items: ['leaf', 'bird', 'acorn', 'snail'].map(m => ({ motif: m, label: m[0].toUpperCase() + m.slice(1) })) } },
  Made: { l: 'Drawing, puzzle or chart', group: 'To fill in', f: { kind: { k: 'pick', l: 'What it is', o: Object.entries(kinds).map(([k, v]): [string, string] => [k, v.l]) }, n: count('Number (size, or how many across)', 0, 30), text: { k: 'area', l: 'What goes in it, one on each line', max: 6000 } }, d: { kind: 'search', n: '12', text: 'FOREST\nACORN\nRABBIT\nSTREAM' } },
  Lines: { l: 'Writing lines', group: 'To fill in', f: { n: count('How many lines', 1, 26) }, d: { n: '4' } },
  Draw: { l: 'Drawing box', group: 'To fill in', f: { label: { k: 'text', l: 'Words in the corner', max: 160 }, h: count('Height', 50, 460, 10) }, d: { label: 'Draw it here', h: '200' } },
  Table: { l: 'Table to fill in', group: 'To fill in', f: { items: { k: 'list', l: 'Columns', one: 'text', max: 6, f: { text: { k: 'text', l: 'Column name', max: 60 } }, d: { text: 'New column' } }, rows: count('Rows', 1, 30) }, d: { items: [{ text: 'Date' }, { text: 'What I saw' }], rows: '6' } },
}
