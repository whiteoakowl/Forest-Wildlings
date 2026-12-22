import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'Forest Wildlings', short_name: 'Wildlings', description: 'Explore. Learn. Serve. Grow.', lang: 'en',
    start_url: '/start', scope: '/', display: 'standalone', background_color: '#f2f3f0', theme_color: '#334239', categories: ['education', 'lifestyle'],
    icons: [{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }],
  }
}
