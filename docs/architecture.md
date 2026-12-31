# Architecture and security

## Layout

| Folder | Contents |
|---|---|
| `src/app/(site)` | Public website |
| `src/app/family`, `journey`, `leader`, `admin` | The four portals |
| `src/app/library`, `src/app/api/pdf` | Reading and printing the books |
| `src/app/actions` | Every change a person can make, checked on the server |
| `src/app/api/stripe` | Where Stripe reports payments |
| `src/lib/resources.ts` | The fields headquarters can edit, for each kind of record |
| `src/pdf` | Page designs for printed books, badge sheets and certificates |
| `supabase/migrations` | Tables, access rules, workflows |
| `content` | The starting curriculum, as text |

## Who can do what

Access is decided in the database, by row-level security. The pages also check, but the database is the authority: a hidden button is never the only protection.

- **Adults** register and confirm their email. A new account can do nothing until it creates or joins a family, or is approved as a leader.
- **Children** cannot register. A guardian turns on the "Own sign-in" permission and picks a username. The child account is tied to that child, cannot open adult pages, and cannot pay. Turning the permission off stops access immediately.
- **Leaders** see only their own group, and only after headquarters confirms screening. Health notes need both the family's choice to share and a separate permission for that leader.
- **Headquarters** staff hold roles, each with a short list of permissions. Changes are recorded in the audit log.

Workflows that need several steps to succeed together (approving a badge, placing an order, joining a group) are database functions that check the caller first.

`SUPABASE_SECRET_KEY` bypasses all access rules. It is used only on the server for: child sign-ins, permanent deletion, recording payments and orders, contact messages, rate limits, error records, and looking up an account by email when granting a role.

Headquarters accounts also need a code from an authenticator app. The database checks this itself: a stolen password opens nothing. Leaders can choose to turn it on.

## When access ends

- Every request checks that the person's session still exists and their account is on. Ending a session takes effect on the next request, not when a token runs out.
- Removing a role, suspending a leader, or pausing a child's sign-in signs that person out everywhere.
- **Admin > User Roles and Permissions > Switch off an account** is for adults who leave. Their history stays.
- Deleting official records needs the separate `records.delete` permission.
- Saves with several steps run as one database transaction. One person can have one open checkout at a time.

## Stopping spam and fake accounts

- Sign-ups must come through the website. Each needs a one-use pass, and Supabase Auth refuses any without one.
- A hidden box on the sign-up, password reset and contact forms catches simple bots.
- An account does nothing until its email is confirmed. Unconfirmed accounts are deleted after 7 days.
- A new account reaches nobody until a group leader accepts the child. Group leaders need screening.
- Attempts are limited by visitor and by account. Addresses are hashed, not stored.
- The database limits how many requests, messages, invitations, children and files one person can add.
- Contact messages that look like junk go to a separate list in the inbox and are deleted after 30 days.
- Checkouts are limited, because thieves test stolen cards that way.

## Protecting children

- There are no private messages. Everyone in a group circle can see it, and children's messages wait for a leader.
- Photos are private files opened by short-lived links. A photo appears only while every tagged child has photo permission. Location data is stripped before upload.
- Public group listings show a town and an approximate map position, never the meeting place.
- Portals are excluded from search engines and are not cached.
- Guardians can download a child's record or ask for its deletion.

These are technical measures. They are not a claim of legal compliance. See the launch checklist.

## Differences from the original brief

Some suggested tables were combined, with no loss of function: organization settings hold the single organization; service submissions hold hours and approval together; announcements and news are posts of different kinds; a patch order is an ordinary order line linked to the earned badge.

## Public pages and the page editor

- `src/site/spec.ts` lists every block, its settings and what each may hold. `blocks.tsx` draws them, for visitors and in the editor alike. `defaults.ts` holds the original designs. `live.tsx` and `mains.tsx` hold the parts that read the database.
- `site_pages` holds what is published and is the only one of the three tables visitors can read. `site_page_drafts` and `site_page_versions` need `pages.manage`, checked by row-level security. A version number stops two people overwriting each other.
- `clean.ts` runs when a page is saved and again each time it is shown. Only known blocks, known settings, plain formatting and safe links pass, so an editor's account cannot be used to put a script on the site.
- The editor is [Puck](https://github.com/puckeditor/puck) (MIT). It is loaded only on the editing screen; public pages do not use it.

Guidebooks use the same editor (`editor-kit.tsx`). They stay stored in the plain writing format of `src/lib/markup.ts`, so reading pages and PDFs need nothing new. `src/site/book.ts` turns that writing into movable pieces and back; a unit test proves every book survives the trip. Drafts wait in `guidebook_drafts`, and `publish_book` applies one in a single step.

Guidebooks (with their pictures) are for official members, leaders and headquarters: `private.opens_books()` decides, in the read rules for `guidebooks` and `book-images`. Events, the shop and Leader Resources are for signed-in members. They are missing from the public menus, footer and site map, the pages ask visitors to sign in, and the database gives visitors no access to those tables. `membersOnly` in `src/site/spec.ts` and the `site_pages` read rule hold the same two addresses.
