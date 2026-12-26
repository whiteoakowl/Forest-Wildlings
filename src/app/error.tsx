'use client'
import { useEffect } from 'react'
import { reportBrowser } from '@/app/actions/public'
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { if (!error.digest) reportBrowser(error.message, location.pathname).catch(() => {}) }, [error]) // with a digest, the server has already recorded it
  return <main id="main" className="wrap band text-center grid justify-items-center gap-4"><h1>Something went wrong</h1><p className="muted">Your information is safe, and we have been told. Please try again.</p><button className="btn" onClick={reset}>Try again</button></main>
}
