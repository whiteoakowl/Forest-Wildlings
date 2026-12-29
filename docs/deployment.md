# Going live

Use Stripe **test mode** until launch is approved. The site refuses live Stripe keys outside production.

## 1. Supabase

1. Create a project, then `npx supabase link` and `npx supabase db push`. This creates the tables and loads the curriculum. Do it once, on an empty project.
2. Authentication > URL Configuration: set the site address, and allow `https://YOUR-SITE/auth/confirm`.
3. Authentication > Hooks: add **Before User Created**, type Postgres, function `private.before_sign_up`. This refuses sign-ups that skip the website. Leave CAPTCHA off: the site does not use one. On a paid plan also turn on leaked-password protection.
4. Authentication > Rate Limits: turn on **IP address forwarding**. The website passes each visitor's own address to Supabase, so limits apply to one visitor and not to everyone together. Keep "token refreshes" at 150: it also limits password guessing that skips the website. Locking one account after wrong guesses made directly to Supabase needs its Team plan (Password Verification hook).
5. Authentication > Multi-Factor: keep authenticator apps (TOTP) on. Headquarters accounts cannot work without it.
6. Authentication > Email: keep "Confirm email" on, set the minimum password length to 10, connect your own email sender, and paste in the two templates from `supabase/templates` (Confirm signup, Reset password). They let the link open on a different device.
7. Set up backups: see [Operations](operations.md).

## 2. Stripe

1. Add a webhook to `https://YOUR-SITE/api/stripe` for these events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `charge.succeeded`, `charge.refunded`, `charge.dispute.created`.
2. Settings > Billing > Customer portal: turn it on so parents can change cards, see invoices and cancel.
3. Settings > Customer emails: turn on receipts.

Sales tax is **not** calculated. Ask an accountant before selling.

## 3. Netlify

Connect the repository. Build settings come from `netlify.toml`. Add these under Site configuration > Environment variables:

| Variable | Secret | Where it comes from |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | no | Your address, no trailing slash |
| `NEXT_PUBLIC_SUPABASE_URL` | no | Supabase > Project Settings > API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | no | Supabase > Project Settings > API Keys |
| `SUPABASE_SECRET_KEY` | **yes** | Same page. Bypasses access rules |
| `STRIPE_SECRET_KEY` | **yes** | Stripe > Developers > API keys (`sk_test_…`) |
| `STRIPE_WEBHOOK_SECRET` | **yes** | The webhook's signing secret |

Give these values to the **Production** context only. Preview builds should use a separate test project, never the real families' database. A production build stops by itself if a setting is missing or a secret is exposed.

## 4. First administrator

Register on the site and confirm your email. Then run `npm run make-admin -- you@example.org` on your computer with the production Supabase address and secret key in the environment. The site then asks you to set up an authenticator app. Give everyone else a role in the admin portal.

## 5. Try it before inviting families

Buy something with card `4242 4242 4242 4242`, refund it, start and cancel a membership, and use `4000 0000 0000 0341` for a failing renewal. These need real Stripe test keys, so the automated tests do not cover Stripe's own pages.
