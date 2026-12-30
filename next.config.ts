import type { NextConfig } from 'next'

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const dev = process.env.NODE_ENV === 'development'

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabase} https://tile.openstreetmap.org`,
  "font-src 'self'",
  `connect-src 'self' ${supabase}${dev ? ' ws:' : ''}`,
  "frame-ancestors 'none'", "base-uri 'self'", "object-src 'none'",
  "form-action 'self' https://checkout.stripe.com https://billing.stripe.com",
].join('; ')

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['@react-pdf/renderer'],
  outputFileTracingIncludes: { '/api/pdf/**': ['./src/pdf/fonts/*.woff', './src/pdf/emblems/*.png', './src/pdf/certificate.jpg'] },
  turbopack: { rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } } },
  async redirects() { return [{ source: '/guidebooks', destination: '/library', permanent: false }, { source: '/admin/categories', destination: '/admin/badges', permanent: false }, { source: '/admin/requirements', destination: '/admin/badges', permanent: false }, { source: '/levels/littles', destination: '/levels/little-wildlings', permanent: true }, { source: '/levels/stewards', destination: '/levels/guardians', permanent: true }, { source: '/library/littles-:book', destination: '/library/little-wildlings-:book', permanent: true }, { source: '/library/activity-littles', destination: '/library/activity-little-wildlings', permanent: true }, { source: '/library/stewards-:book', destination: '/library/guardians-:book', permanent: true }, { source: '/library/activity-stewards', destination: '/library/activity-guardians', permanent: true }, { source: '/levels/senior', destination: '/levels/guardians', permanent: true }, { source: '/library/senior-:book', destination: '/library/guardians-:book', permanent: true }, { source: '/library/:level-leader-guide', destination: '/library/:level-guidebook', permanent: true }, { source: '/library/:level-badge-workbook', destination: '/badges', permanent: true }] },
  async headers() {
    return [
      { source: '/(.*)', headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(self)' },
        { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      ] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }] },
      // Member areas are never indexed.
      { source: '/:area(family|leader|journey|admin|cart|join|library|award|notifications|two-step)/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'private, no-store' }] },
    ]
  },
}
export default nextConfig
