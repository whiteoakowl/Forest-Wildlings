import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/pricing')
export default function Pricing() { return <SitePage path="/pricing" /> }
