import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/badges')
export default async function Badges({ searchParams }: { searchParams: Promise<Record<string, string>> }) { return <SitePage path="/badges" filters={await searchParams} /> }
