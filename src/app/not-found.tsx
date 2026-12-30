import Link from 'next/link'
import { WildlingsPatch } from '@/components/badge'
export default function NotFound() {
  return <main id="main" className="wrap band text-center grid justify-items-center gap-4"><WildlingsPatch size={180} /><h1>This trail ends here</h1><p className="muted">The page does not exist, or your account cannot open it.</p><Link className="btn" href="/">Back to the trailhead</Link></main>
}
