import { SitePage, siteMeta } from '@/site/page'
import { getSettings } from '@/lib/content'
export const generateMetadata = () => siteMeta('/')
export default async function Home() {
  const org = await getSettings()
  // For search engines. Only what the site already says in public; the email appears once one is set in Organization Settings.
  const url = process.env.NEXT_PUBLIC_SITE_URL ?? '', name = org?.name ?? 'Forest Wildlings', about = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'Organization', '@id': `${url}/#organization`, name, url, logo: `${url}/icons/icon-512.png`, slogan: 'Explore. Learn. Serve. Grow.', description: 'A national youth organization where children ages 2 to 18 grow through outdoor exploration, traditional skills, stewardship and service.', ...(org?.contact_email && { email: org.contact_email }) },
    { '@type': 'WebSite', '@id': `${url}/#website`, name, url, inLanguage: 'en', publisher: { '@id': `${url}/#organization` } }] }
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(about).replaceAll('<', '\\u003c') }} /><SitePage path="/" /></>
}
