import { createElement } from 'react'
import { renderToBuffer } from '@react-pdf/renderer'
import { ActivityPdf, BookPdf, type PdfBook, type Tight } from './book'
/** Prints a book. In an activity booklet, a page that is too full is printed again in smaller type, until it fits on one page. */
export async function printBook(b: PdfBook, tell?: (tight: Tight, over: number[]) => void) {
  if (b.kind !== 'activity_booklet') return renderToBuffer(createElement(BookPdf, { b }) as never)
  let tight: Tight = {}
  for (let turn = 0; ; turn++) {
    const over = new Set<number>(), out = await renderToBuffer(createElement(ActivityPdf, { b, tight, over: (i: number) => { over.add(i) } }) as never)
    if (!over.size || turn === 4) { tell?.(tight, [...over]); return out }
    tight = { ...tight, ...Object.fromEntries([...over].map(i => [i, (tight[i] ?? 1) * .87])) }
  }
}
