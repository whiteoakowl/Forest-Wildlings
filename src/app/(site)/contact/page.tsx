import { SitePage, siteMeta } from '@/site/page'
export const generateMetadata = () => siteMeta('/contact')
export default function Contact() { return <SitePage path="/contact" /> }
