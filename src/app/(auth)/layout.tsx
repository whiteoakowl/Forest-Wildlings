import { Logo, Woodland } from '@/components/brand'
export const metadata = { robots: { index: false } }
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <div className="relative isolate min-h-screen"><Woodland className="fixed inset-0 -z-10 w-full h-full" walkers={false} /><div className="wrap py-6"><Logo /></div><main id="main" className="wrap pb-16"><div className="card max-w-md mx-auto grid gap-5">{children}</div></main></div>
}
