import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/about')
export default function About() { return <SitePage path="/about" /> }
