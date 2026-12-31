# Operations

## Backups

Use both. They protect against different things.

1. **Supabase's own backups** (paid plans): daily, with point-in-time recovery as an add-on. Quickest after a mistake. They do **not** include uploaded files, and they are lost if the Supabase account is lost.
2. **Your own encrypted copy**, weekly and before every large change. It holds the database, accounts and files:

```bash
export NEXT_PUBLIC_SUPABASE_URL=...   SUPABASE_SECRET_KEY=...
export SUPABASE_DB_URL=...            # Supabase > Connect > Session pooler
export BACKUP_PASSPHRASE=...          # 16 characters or more, kept in a password manager
npm run backup -- backups
```

Copy the folder somewhere away from that computer. It contains children's records: delete old copies on a schedule your lawyer agrees to. When a child's record is erased, older backups still hold it until they are deleted.

## Restoring

1. Create a new, empty Supabase project. Set it up as in [Going live](deployment.md), with `npx supabase db push`.
2. Point the settings above at the **new** project and run `npm run restore -- backups/<folder>`. It refuses a project that already has accounts, changes nothing if it fails partway through the database, and compares the counts at the end.
3. Change the Supabase settings in Netlify to the new project and deploy again.

Passwords and authenticator apps keep working. Everyone logs in again. Payments made after the backup are in Stripe: resend those events from Stripe > Developers > Webhooks.

Rehearse this twice a year. Every code change also rehearses it with test data.

## When something goes wrong

- **Admin > Site Health** lists errors, without personal details. People with the settings permission get a notification when one is new or returns.
- **Point an uptime monitor** (such as UptimeRobot) at `https://YOUR-SITE/api/health`. The site cannot report its own outage, so this matters.
- **Bad release:** Netlify > Deploys > choose the last good one > Publish. The site is back in seconds. Database changes are not undone, so they must always work with the previous release too: add first, remove in a later release.
- **Leaked key:** make a new one in Supabase or Stripe, change it in Netlify, deploy, then delete the old one.
- **Child safety or data incident:** suspend the account (Admin > Leader Management), keep the audit log, call your lawyer.

## Updates

GitHub's Dependabot opens one pull request a week for small updates, and separate ones for large ones. Merge when the checks are green. The checks run weekly too, so newly found weaknesses show up without any code change. Node 22 is supported until April 2027: move to the next long-term version before then.

## Releasing safely

1. In GitHub > Settings > Branches, protect `main`: require a pull request and both checks, **static** and **app**.
2. Back up, then apply database changes with `npx supabase db push`.
3. Merge. Netlify builds, and stops if a setting is missing or a secret is exposed.
4. Open `/api/health` and log in once.

## Changing the public pages

Headquarters → **Public Pages**. Only people with the `pages.manage` permission see it: organization administrators, and anyone given the **Page editor** role under User Roles and Permissions.

1. Press **Edit** next to a page. Drag blocks from the left onto the page, and drag blocks on the page to move them. Click words to type over them. The right side holds each block's settings. The phone, tablet and computer buttons show the page at each size.
2. **Save draft** keeps your work without changing the site. The editor also saves a draft by itself about 20 seconds after you stop. **Preview** opens the draft in a new tab.
3. **Publish** puts it on the site. The editor first asks for anything missing, such as a picture's description or a button that goes nowhere.
4. **Old versions** lists everything published. Opening one puts it in the editor; publish it to bring it back. "The original design" is there too.

**Add a page** makes a new address such as `/summer-camp`. It can appear in the menus through the page settings (click an empty part of the page). Pages that came with the site cannot be deleted. On Badges, Groups, Start a Group, Events, Shop and Pricing, the working part can be moved but not removed.

Pictures in this editor are public. Use one only when no child can be recognized or the family has agreed to public photos. A picture taken off a page stays in storage; delete it in Supabase → Storage → `site-images` if it must disappear completely.

## Editing guidebooks

Headquarters → **Guidebooks** (or any book in the library) → **Open the book editor**. People with `curriculum.manage` can use it: organization administrators and curriculum editors.

The whole book opens at once. Drag pieces in from the left, drag them between chapters, or drag a chapter to a new place. Click words to type. **Preview** shows the draft, with a printed copy as a PDF. Readers keep seeing the current book until you press **Update the book**, which changes everything in one step. Earlier text of each chapter stays under its version history. "Throw the draft away" on the book's page starts again from the current book.

A single chapter can still be edited as plain text by clicking its name. If someone does that while a draft is waiting, the draft cannot replace their work; it has to be thrown away first.

## Using your own pictures

JPG, PNG or WebP. Pictures are made smaller and cleaned of hidden details, such as where they were taken, before they are sent.

| Where | How | Who can see it |
| --- | --- | --- |
| A badge | **Badges**, open the badge, **Your picture for this badge** | Everyone, on the site and in the badge booklets |
| A mascot | **Levels**, open the level, **Your picture of the mascot** | Everyone, on the site and in that level's books |
| The front of any book | **Guidebooks**, open the book, **Your picture for the cover** | Members only |
| Inside any book, badge booklets included | Open the book editor and drag in **Your picture** | Members only |

Square pictures suit badges and mascots, which are shown in a circle. To go back, tick **Take this picture off and use our drawing again**.

## Levels

Forest Guardians covers grades 9 to 12. It used to be two levels. The four Forest Stewards books are in **Guidebooks** under **Archived**; their chapters are now in the Forest Guardians books. Level number 6 is not used.

## One guidebook for each level

The leaders' chapters come first in each level's guidebook, on screen and in print. Only leaders and headquarters see them. In the book editor, click a chapter and use **Who reads this chapter** to change that. The old separate leader manuals and level badge booklets are in **Guidebooks** under **Archived**.

## Who can open the guidebooks

Everything in the library is for official members. Visitors and people with only a free account see how to join instead. These people can open the books:

- **Families, and their children's own sign-ins,** when a group leader has accepted one of the children, or when a parent has a family membership. If the child leaves the group and there is no membership, the books close again.
- **Approved leaders and headquarters.** Only they see the leader chapters.
- **Woodland Elders** see the two Elders books only.

## Showing and hiding badges

Headquarters → **Badges**. Badges, their categories and their requirements are together on this page. The buttons at the top list all, draft, published or archived badges, with a count of each. **Publish** shows a badge. **Move to draft** hides it from the public site, families, children, leaders and the shop. Curriculum editors can still open its page to check it. Nothing is deleted: a child who earned it keeps the record and certificate, and the badge returns to their pages when it is published again. To stop offering a badge but leave it visible to children who earned it, choose **Archived** in the badge's details.

**Badge booklets.** Open a badge to see its booklet.

1. Every badge starts with all seven levels ticked, and its booklet has a page for each. To close a badge to a level, untick it and press **Save levels**. The ages follow by themselves. Members at those levels can see it under their own badges; everybody else sees the lowest level next to the badge's name. Woodland Elders do their page for themselves and sign it; the website does not record badges for adults.
2. Open **Every level** for work that all children do, or one level for work that only its children do.
3. Press **Add…**, choose requirement, activity, assignment or document, and write what to do. A PDF, Word file or photo (up to 15 MB) can go with any of them.
4. A child earns the badge at their own level, and can earn it again after moving up. It is ready when the work for every level and the work for the child's own level are marked done by the leader. Work added later must be done too, unless the badge is already approved.

Instructions, documents and work for one level are for signed-in members. Visitors see only the short list of requirements for every level.

**The leaders' badge log.** Leader portal → **Badge Log**.

1. Under **Add a meeting**, fill in the date, the badge worked on, tick who came, and write any notes. Notes are for the group's leaders and headquarters.
2. Tick **Earned** for a child who has finished all the work. That is the official award: it marks the work done, approves the badge at the child's level, makes the certificate and tells the family. It asks first, because it stays on the child's record.
3. **Change** opens a meeting again, for example to tick Earned later.
4. **Badges earned** opens a PDF. At the top is each badge, how many children earned it and how many patches are not ordered yet; below that are each child's badges. It covers the children who are in the group now.
