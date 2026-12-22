'use client'
import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { LocateFixed } from 'lucide-react'
export function NearMe() {
  const router = useRouter(), q = useSearchParams(), [msg, setMsg] = useState('')
  return <div className="flex flex-wrap items-center gap-3"><button type="button" className="btn btn-line btn-sm" onClick={() => {
    if (!navigator.geolocation) return setMsg('This browser cannot share a location.')
    setMsg('Finding you…')
    navigator.geolocation.getCurrentPosition(p => { const n = new URLSearchParams(q); n.set('lat', p.coords.latitude.toFixed(2)); n.set('lng', p.coords.longitude.toFixed(2)); if (!n.get('miles')) n.set('miles', '50'); setMsg(''); router.push(`/groups?${n}`) }, () => setMsg('We could not find you. Search by town instead.'))
  }}><LocateFixed size={16} aria-hidden />Near me</button><span role="status" className="muted text-sm">{msg}</span></div>
}
