'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
/** Keeps a page of messages current while it is being looked at. */
export function Refresh({ every = 15 }: { every?: number }) {
  const r = useRouter()
  useEffect(() => { const t = setInterval(() => { if (document.visibilityState === 'visible') r.refresh() }, every * 1000); return () => clearInterval(t) }, [r, every])
  return null
}
