import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/privacy')
export default function Privacy() { return <SitePage path="/privacy" /> }
