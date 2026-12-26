'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { Download, Share } from 'lucide-react'
import { answerOffer } from '@/app/actions/offer'

type Prompt = Event & { prompt: () => Promise<void> }
let offer: Prompt | null = null
const heard = new Set<() => void>(), tell = () => heard.forEach(f => f())
const listen = (f: () => void) => { heard.add(f); return () => { heard.delete(f) } }
const iphoneApp = () => (navigator as { standalone?: boolean }).standalone === true
const installed = () => iphoneApp() || matchMedia('(display-mode: standalone)').matches

/** Registers the offline page and, in the installed iPhone app, opens files in the share sheet: a PDF there would fill the app with no way back. */
export function AppSupport() {
  const box = useRef<HTMLDialogElement>(null), [file, setFile] = useState<File | null>(null), [bad, setBad] = useState(false)
  useEffect(() => {
    navigator.serviceWorker?.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {})
    const keep = (e: Event) => { e.preventDefault(); offer = e as Prompt; tell() }, done = () => { offer = null; tell() }
    const click = async (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a')
      if (!a || !iphoneApp() || !/^\/api\/(pdf|export)\//.test(a.pathname) || a.origin !== location.origin) return
      e.preventDefault(); setFile(null); setBad(false); box.current?.showModal()
      try {
        const r = await fetch(a.href); if (!r.ok) throw r
        const type = r.headers.get('content-type')?.split(';')[0] ?? '', name = r.headers.get('content-disposition')?.match(/filename="?([^";]+)/)?.[1] ?? 'forest-wildlings.pdf'
        const f = new File([await r.blob()], name, { type }); if (!navigator.canShare?.({ files: [f] })) throw f
        setFile(f)
      } catch { setBad(true) }
    }
    addEventListener('beforeinstallprompt', keep); addEventListener('appinstalled', done); document.addEventListener('click', click, true)
    return () => { removeEventListener('beforeinstallprompt', keep); removeEventListener('appinstalled', done); document.removeEventListener('click', click, true) }
  }, [])
  return <dialog ref={box} aria-label="Open file" className="card m-auto w-[min(24rem,calc(100vw-2rem))] backdrop:bg-deep/60"><div className="grid gap-4">
    <p role="status" className="font-serif text-lg">{bad ? 'We could not open that file. Please try again, or use Safari.' : file ? 'Your file is ready.' : 'Getting your file…'}</p>
    <div className="flex flex-wrap gap-3">{file && <button type="button" className="btn" onClick={() => navigator.share({ files: [file] }).then(() => box.current?.close(), () => {})}><Share size={18} aria-hidden />Save, print or share</button>}<button type="button" className="btn btn-line" onClick={() => box.current?.close()}>Close</button></div>
  </div></dialog>
}
/** One-tap install where the browser allows it. Elsewhere the written steps on the page do the job. */
export function InstallButton() {
  const state = useSyncExternalStore(listen, () => installed() ? 'installed' : offer ? 'ready' : 'manual', () => 'manual')
  if (state === 'installed') return <p role="status" className="font-bold">You are using the app.</p>
  if (state === 'manual') return null
  return <button type="button" className="btn" onClick={async () => { const o = offer; offer = null; await o?.prompt(); tell() }}><Download size={18} aria-hidden />Install the app</button>
}
/** Shown in the portals from the first sign-in on a device until the person answers, then never again there. Never inside the installed app. */
export function AppOffer() {
  const state = useSyncExternalStore(listen, () => installed() ? 'installed' : offer ? 'ready' : 'manual', () => 'installed'), [gone, setGone] = useState(false)
  if (gone || state === 'installed') return null
  const answer = () => { setGone(true); answerOffer().catch(() => {}) }
  return <section aria-labelledby="app-offer" className="panel mb-6 flex flex-wrap items-center justify-between gap-4 no-print"><div><h2 id="app-offer" className="text-lg">Would you like the app?</h2><p>Open Forest Wildlings from its own icon. It is free, and you can find it later under “Get the app”.</p></div>
    <div className="flex flex-wrap gap-3">{state === 'ready' ? <button type="button" className="btn btn-sm" onClick={async () => { const o = offer; offer = null; await o?.prompt().catch(() => {}); answer(); tell() }}><Download size={18} aria-hidden />Install the app</button> : <Link href="/app" className="btn btn-sm" onClick={answer}>Show me how</Link>}<button type="button" className="btn btn-sm btn-line" onClick={answer}>Not now</button></div></section>
}
