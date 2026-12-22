'use client'
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main id="main" className="wrap band text-center grid justify-items-center gap-4"><h1>Something went wrong</h1><p className="muted">Your information is safe. Please try again.</p><button className="btn" onClick={reset}>Try again</button></main>
}
