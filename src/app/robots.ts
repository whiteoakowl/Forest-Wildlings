import type { MetadataRoute } from 'next'
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: '*', allow: '/', disallow: ['/family', '/leader/', '/journey', '/admin', '/cart', '/join', '/library', '/events', '/shop', '/leader-resources', '/api', '/auth'] }, sitemap: `${process.env.NEXT_PUBLIC_SITE_URL}/sitemap.xml` } }
