import { connection } from 'next/server'
import { Widget } from './human-check'
/** For every form a stranger can send: a hidden box only bots fill in, and Turnstile once its keys are set. */
export async function Human() {
  await connection()
  const key = process.env.TURNSTILE_SITE_KEY
  return <><input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />{key && <Widget sitekey={key} />}</>
}
