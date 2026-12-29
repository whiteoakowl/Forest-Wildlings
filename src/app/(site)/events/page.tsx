import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/events')
export default function Events() { return <SitePage path="/events" /> }
