import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/guidebooks')
export default function Guidebooks() { return <SitePage path="/guidebooks" /> }
