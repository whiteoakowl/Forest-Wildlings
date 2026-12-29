import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/app')
export default function GetApp() { return <SitePage path="/app" /> }
