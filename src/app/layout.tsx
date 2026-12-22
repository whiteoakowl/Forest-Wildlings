import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/bitter/index.css'
import '@fontsource-variable/nunito-sans/index.css'
import './globals.css'
import { AppSupport } from '@/components/app-support'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://127.0.0.1:3000'),
  title: { default: 'Forest Wildlings | Explore. Learn. Serve. Grow.', template: '%s | Forest Wildlings' },
  description: 'A national youth organization where children ages 2 to 18 grow through outdoor exploration, traditional skills, stewardship and service.',
  applicationName: 'Forest Wildlings',
  appleWebApp: { capable: true, title: 'Wildlings', statusBarStyle: 'default' },
  openGraph: { siteName: 'Forest Wildlings', type: 'website' },
}
export const viewport: Viewport = { themeColor: '#334239' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:top-2 focus:left-2 btn">Skip to content</a>
        {children}
        <AppSupport />
      </body>
    </html>)
}
