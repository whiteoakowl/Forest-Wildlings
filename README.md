# Forest Wildlings

*Explore. Learn. Serve. Grow.*

The website, member portals and curriculum library for Forest Wildlings: a public site, separate portals for families, children, group leaders and headquarters, 114 original badges, 43 original books that print as PDFs, a shop and memberships.

Next.js 16, React 19, Tailwind 4, Supabase, Stripe, Netlify.

## Run it on your computer

You need Node 22 or newer and Docker.

```bash
npm ci
npm run db:start                 # local database, with all levels, badges and books loaded
cp .env.example .env.local       # fill in from: npx supabase status -o env
npm run dev                      # http://127.0.0.1:3000
```

Email sent locally appears at http://127.0.0.1:54324. Register, open the confirmation there, then give yourself headquarters access:

```bash
npm run make-admin -- you@example.org
```

## Commands

| Command | What it does |
|---|---|
| `npm run typecheck`, `npm run lint` | Static checks |
| `npm run test:unit` | Quick checks of the spam and safety rules |
| `npm run backup`, `npm run restore` | Encrypted copy of everything, and putting it back |
| `npm run reset-two-step -- email` | For staff who lost their authenticator |
| `npm run test:db` | Access-rule tests against the local database |
| `npm run build && npm run test:e2e` | Browser tests of every portal. Local database only; they write test people |
| `npm run db:reset` | Rebuild the local database. Erases local data |
| `npm run content:build` | Rebuild the activity booklets and badge work from `content/` |
| `npm run check:booklets` | Print every activity booklet and check each page |
| `npm run seed:build` | Rebuild the starting curriculum from `content/` |
| `npm run export:pdfs -- [folder] [name]` | Save the books as PDF files |
| `npm run types` | Regenerate database types after a schema change |

## Guides

- [Architecture and security](docs/architecture.md)
- [Operations: backups, problems, updates](docs/operations.md)
- [Going live](docs/deployment.md)
- [Editing the curriculum](docs/curriculum.md)
- **Install as an app:** the site installs from `/app` on phones and computers. Icons come from `node scripts/make-icons.mjs`.
- [Before launch: decisions and reviews](docs/launch-checklist.md)
- [What each phase delivered](docs/phases.md)
