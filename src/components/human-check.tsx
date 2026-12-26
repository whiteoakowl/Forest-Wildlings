'use client'
import Script from 'next/script'
import { useCallback, useEffect, useRef } from 'react'
type Turnstile = { render: (e: HTMLElement, o: Record<string, unknown>) => string; reset: (id: string) => void; remove: (id: string) => void }
/** Cloudflare Turnstile. Most people see nothing; a doubtful visitor gets one box to tick. */
export function Widget({ sitekey }: { sitekey: string }) {
  const box = useRef<HTMLDivElement>(null), id = useRef<string>(undefined)
  const draw = useCallback(() => { const t = (window as { turnstile?: Turnstile }).turnstile; if (t && box.current && !id.current) id.current = t.render(box.current, { sitekey, appearance: 'interaction-only', theme: 'light' }) }, [sitekey])
  useEffect(() => {
    draw()
    const t = () => (window as { turnstile?: Turnstile }).turnstile, form = box.current?.closest('form'), again = () => { if (id.current) t()?.reset(id.current) } // each pass works once
    form?.addEventListener('answered', again)
    return () => { form?.removeEventListener('answered', again); if (id.current) t()?.remove(id.current); id.current = undefined }
  }, [draw])
  return <><Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" onReady={draw} /><div ref={box} /></>
}
