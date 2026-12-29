import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/groups')
export default async function Groups({ searchParams }: { searchParams: Promise<Record<string, string>> }) { return <SitePage path="/groups" filters={await searchParams} /> }
