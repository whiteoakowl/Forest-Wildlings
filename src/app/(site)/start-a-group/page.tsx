import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/start-a-group')
export default function StartGroup() { return <SitePage path="/start-a-group" /> }
