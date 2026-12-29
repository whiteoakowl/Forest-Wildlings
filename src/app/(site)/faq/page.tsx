import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/faq')
export default function Faq() { return <SitePage path="/faq" /> }
