import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/levels')
export default function Levels() { return <SitePage path="/levels" /> }
