import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/philosophy')
export default function Philosophy() { return <SitePage path="/philosophy" /> }
