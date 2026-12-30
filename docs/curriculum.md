# Editing the curriculum

Everything is edited in the admin portal. No code changes are needed.

**Books:** Admin > Guidebooks. Open a book, then a chapter. A preview shows beside the text as you type. "Preview PDF" shows the printed version.

- **Publish:** set the status to Published. A book needs at least one chapter.
- **Small fixes:** edit the published book. Families see the change at once.
- **Large revisions:** "Make a draft copy", edit it, publish it, then archive the old one.
- **Undo:** "Version history" keeps every saved version and restores any of them, including deleted chapters.
- **Specialist review:** record who reviewed the book and when. Until then the book tells readers it has not been reviewed.

**Badges:** Admin > Badges. Retire requirements instead of rewording them beyond recognition. Badges already earned keep the wording they were earned under.

## Marks used in the text

| Write | To get |
|---|---|
| `### Heading` | A heading |
| `**words**` | Bold |
| `- item`, `1. item`, `[ ] item` | Bullets, steps, tick boxes |
| `! advice` | A safety note |
| `> words` | A quotation |
| `~lines 4` | Four writing lines |
| `~box Label 200` | A drawing box |
| `~table A\|B x6` | A table to fill in, six rows |
| `~grid leaf:Leaf, bird:Bird` | A picture hunt |
| `~art tree` | A picture |
| `~make scene 0`, a drawing's name on the next line, then `~end` | A full-page coloring page |
| `~make maze 12`, two names, `~end` | A maze from the first to the second |
| `~make search 12`, one word a line, `~end` | A word search |
| `~make cross 0`, `WORD = clue` lines, `~end` | A crossword |
| `~make chart 0`, columns split by a bar, `~end` | A chart. `[]` is a tick box, an empty cell is a space to write |

In the book editor these are all one piece, **Drawing, puzzle or chart**, with a list to choose from.

## Activity booklets

There are seven, one for each level. They print one activity on each page. If a page has too much on it, it is printed in slightly smaller type; if it still does not fit, it runs on to another page, so check the PDF after a long edit.

For developers: the booklets are written in `content/booklets/*.md` and the badge work in `content/badge-levels.txt`. `npm run content:build` turns both into a migration, and `npm run check:booklets` prints all seven and checks every page. The text in `content/` is only the starting point for a new database. After launch, the admin portal is the source of truth.
