import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/pillars')
export default function Pillars() { return <SitePage path="/pillars" /> }
