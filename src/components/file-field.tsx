'use client'
import { useState, useSyncExternalStore } from 'react'
import { browserDb } from '@/lib/supabase/client'
const never = () => () => {}
/** Images are redrawn before upload, which shrinks them and removes hidden data such as location. */
export async function clean(f: File, px = 2000): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, px / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('image')), 'image/jpeg', .86))
}
const word = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
export function FileField({ bucket, folder, name, label, pdf, docs, required, hint, px, onReady }: { /** Also takes PDF and Word files, and keeps their names. */ docs?: boolean; px?: number; onReady?: (file: string) => void; bucket: string; folder?: string; name: string; label: string; pdf?: boolean; required?: boolean; hint?: string }) {
  const [path, setPath] = useState(''), [title, setTitle] = useState(''), [msg, setMsg] = useState('')
  // A file chosen before the page's script is ready would be lost without a word.
  const ready = useSyncExternalStore(never, () => true, () => false)
  return <label className="field"><span>{label}</span><input className="input" type="file" disabled={!ready} required={required && !path} accept={`image/jpeg,image/png,image/webp${pdf || docs ? ',application/pdf' : ''}${docs ? `,${word},.docx` : ''}`} onChange={async e => {
    const f = e.target.files?.[0]; setPath(''); onReady?.(''); if (!f) return setMsg('')
    setMsg('Uploading…')
    try {
      const isPdf = (pdf || docs) && f.type === 'application/pdf', isWord = docs && /\.docx$/i.test(f.name), type = isPdf ? f.type : isWord ? word : 'image/jpeg', body = isPdf || isWord ? new Blob([f], { type }) : await clean(f, px), most = docs ? 15 : 5
      if (body.size > most * 1e6) return setMsg(`That file is too large. Please choose one under ${most} MB.`)
      const p = `${folder ? `${folder}/` : ''}${crypto.randomUUID()}.${isPdf ? 'pdf' : isWord ? 'docx' : 'jpg'}`
      const { error } = await browserDb().storage.from(bucket).upload(p, body, { contentType: type })
      if (error) throw error
      setPath(p); setTitle(f.name.slice(0, 200)); onReady?.(p); setMsg('Ready to save')
    } catch { setMsg(docs ? 'That file could not be uploaded. Please try a PDF, a Word file (.docx) or a photo.' : 'That file could not be uploaded. Please try a JPG or PNG photo.') }
  }} /><input type="hidden" name={name} value={path} />{docs && <input type="hidden" name={`${name}_name`} value={title} />}<small role="status">{msg || hint}</small></label>
}
/** A picture that takes the place of a drawing: shows what is saved, replaces it, or goes back to the drawing. */
export function PictureField({ name, label, hint, saved, secret, px }: { name: string; label: string; hint?: string; saved: string; secret?: boolean; px?: number }) {
  const [fresh, setFresh] = useState(''), [off, setOff] = useState(false), show = fresh || (off ? '' : saved)
  const url = secret ? `/api/book-image/${show}` : `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/catalog/${show}`
  return <div className="grid gap-3 rounded-2xl border border-soft p-4">
    {/* eslint-disable-next-line @next/next/no-img-element -- already small, and private ones cannot be resized */}
    {show && <img src={url} alt={fresh ? 'The new picture' : 'The saved picture'} className="rounded-xl max-h-48 w-auto max-w-full" />}
    <FileField bucket={secret ? 'book-images' : 'catalog'} name={name} label={label} hint={hint} px={px} onReady={setFresh} />
    {saved && !fresh && <label className="check"><input type="checkbox" name={`${name}_clear`} checked={off} onChange={e => setOff(e.target.checked)} /><span>Take this picture off and use our drawing again</span></label>}
  </div>
}
