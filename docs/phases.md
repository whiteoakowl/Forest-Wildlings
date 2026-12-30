# What each phase delivered

| Phase | Delivered |
|---|---|
| 1. Foundation | Design system in the official palette, original emblems, badge art and scenery, 16+ public pages, search-engine setup |
| 2. Accounts and permissions | Registration, email confirmation, recovery, families, second guardians, child sign-ins, roles, access rules |
| 3. Groups | Applications, screening gate, approval, directory and map, invitations, regions |
| 4. Levels and curriculum | 7 levels (6 for children, 1 for adults), 10 categories, 114 badges, 403 requirements, 40 books, PDFs, curriculum editor with versions |
| 5. Family and child portals | Dashboards, permanent records, consent, calendar, journal, library, volunteer hours, account data |
| 6. Leader portal | All 17 sections, from attendance and approvals to photos and reports |
| 7. Shop and payments | Catalog, stock, basket, earned patches, checkout, memberships, refunds, fulfilment |
| 8. National features | Forest Master Award panel, traditions, impact reports, organization events and announcements |
| 9. Security and launch | Access tests, end-to-end tests, accessibility sweep, audit log, headers, these guides |

The database is defined in `supabase/migrations`. Environment variables are in [deployment](deployment.md).

## Not tested

- Stripe's own checkout, billing pages and real refunds. Webhooks are tested with locally signed events.
- Netlify hosting and a hosted Supabase project.
- Email delivery through a real sender.
