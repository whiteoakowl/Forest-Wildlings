'use client'
import { useState } from 'react'
import { browserDb } from '@/lib/supabase/client'
/** Images are redrawn before upload, which shrinks them and removes hidden data such as location. */
export async function clean(f: File): Promise<Blob> {
  const img = await createImageBitmap(f, { imageOrientation: 'from-image' }), k = Math.min(1, 2000 / Math.max(img.width, img.height)), c = document.createElement('canvas')
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('image')), 'image/jpeg', .86))
}
export function FileField({ bucket, folder, name, label, pdf, required, hint }: { bucket: string; folder?: string; name: string; label: string; pdf?: boolean; required?: boolean; hint?: string }) {
  const [path, setPath] = useState(''), [msg, setMsg] = useState('')
  return <label className="field"><span>{label}</span><input className="input" type="file" required={required && !path} accept={`image/jpeg,image/png,image/webp${pdf ? ',application/pdf' : ''}`} onChange={async e => {
    const f = e.target.files?.[0]; setPath(''); if (!f) return setMsg('')
    setMsg('Uploading…')
    try {
      const isPdf = pdf && f.type === 'application/pdf', body = isPdf ? f : await clean(f)
      if (body.size > 5e6) return setMsg('That file is too large. Please choose one under 5 MB.')
      const p = `${folder ? `${folder}/` : ''}${crypto.randomUUID()}.${isPdf ? 'pdf' : 'jpg'}`
      const { error } = await browserDb().storage.from(bucket).upload(p, body, { contentType: isPdf ? f.type : 'image/jpeg' })
      if (error) throw error
      setPath(p); setMsg('Ready to save')
    } catch { setMsg('That file could not be uploaded. Please try a JPG or PNG photo.') }
  }} /><input type="hidden" name={name} value={path} /><small role="status">{msg || hint}</small></label>
}
