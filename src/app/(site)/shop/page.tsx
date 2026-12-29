import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/shop')
export default async function Shop({ searchParams }: { searchParams: Promise<Record<string, string>> }) { return <SitePage path="/shop" filters={await searchParams} /> }
