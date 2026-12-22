import 'server-only'
import Stripe from 'stripe'
export const site = () => process.env.NEXT_PUBLIC_SITE_URL ?? 'http://127.0.0.1:3000'
/** Null when payments have not been set up. Live keys are refused outside production. */
export function stripe() {
  const k = process.env.STRIPE_SECRET_KEY
  if (!k) return null
  if (/^(sk|rk)_live_/.test(k) && process.env.NODE_ENV !== 'production') throw new Error('Refusing to use a live Stripe key outside production')
  return new Stripe(k)
}
export const NO_PAYMENTS = 'Card payments are not switched on yet. Please contact headquarters.'
