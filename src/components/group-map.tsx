'use client'
import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'
type Pin = { id: string; name: string; city: string; state: string; lat: number; lng: number }
/** Approximate positions only: the directory rounds coordinates to about a kilometre. */
export default function GroupMap({ pins }: { pins: Pin[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let map: import('leaflet').Map | undefined, gone = false
    import('leaflet').then(({ default: L }) => {
      if (gone || !ref.current) return
      map = L.map(ref.current, { scrollWheelZoom: false }).setView([39.5, -98.3], 4)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 14, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map)
      for (const p of pins) {
        const el = document.createElement('a'); el.href = `#group-${p.id}`; el.textContent = `${p.name}, ${p.city}, ${p.state}`
        L.circle([p.lat, p.lng], { radius: 1500, color: '#334239', fillColor: '#729872', fillOpacity: .5 }).addTo(map)
        L.circleMarker([p.lat, p.lng], { radius: 9, color: '#fff', weight: 2, fillColor: '#8f5842', fillOpacity: 1 }).bindPopup(el).addTo(map)
      }
      if (pins.length) map.fitBounds(L.latLngBounds(pins.map(p => [p.lat, p.lng] as [number, number])).pad(.3), { maxZoom: 10 })
    })
    return () => { gone = true; map?.remove() }
  }, [pins])
  return <div ref={ref} role="region" aria-label="Map of groups. The same groups are listed below." className="h-80 rounded-2xl border border-sage/50 z-0" />
}
