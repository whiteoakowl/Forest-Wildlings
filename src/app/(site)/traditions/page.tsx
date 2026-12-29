import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/traditions')
export default function Traditions() { return <SitePage path="/traditions" /> }
