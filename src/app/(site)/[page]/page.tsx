import { notFound } from 'next/navigation'
import { SitePage, siteMeta } from '@/site/page'
/** Pages headquarters made in the page editor. Only published ones are found. */
type Props = { params: Promise<{ page: string }> }
const at = async ({ params }: Props) => { const { page } = await params; return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(page) ? `/${page}` : notFound() }
export const generateMetadata = async (p: Props) => siteMeta(await at(p))
export default async function Own(p: Props) { return <SitePage path={await at(p)} /> }
