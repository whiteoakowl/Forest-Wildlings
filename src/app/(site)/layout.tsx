import type { Metadata } from 'next'
import { SiteFooter, SiteHeader } from '@/components/site-header'
/** Every public page names its own address, without filters, as the one search engines should list. */
export const metadata: Metadata = { alternates: { canonical: './' } }
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <><SiteHeader /><main id="main">{children}</main><SiteFooter /></>
}
