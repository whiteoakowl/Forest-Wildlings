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
- **Leaked key:** make a new one in Supabase, Stripe or Cloudflare, change it in Netlify, deploy, then delete the old one.
- **Child safety or data incident:** suspend the account (Admin > Leader Management), keep the audit log, call your lawyer.

## Updates

GitHub's Dependabot opens one pull request a week for small updates, and separate ones for large ones. Merge when the checks are green. The checks run weekly too, so newly found weaknesses show up without any code change. Node 22 is supported until April 2027: move to the next long-term version before then.

## Releasing safely

1. In GitHub > Settings > Branches, protect `main`: require a pull request and both checks, **static** and **app**.
2. Back up, then apply database changes with `npx supabase db push`.
3. Merge. Netlify builds, and stops if a setting is missing or a secret is exposed.
4. Open `/api/health` and log in once.
