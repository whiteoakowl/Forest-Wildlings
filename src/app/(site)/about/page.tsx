import Link from 'next/link'
import { Hero } from '@/components/site-header'
import { PillarGrid } from '@/components/levels'
export const metadata = { title: 'About', description: 'What Forest Wildlings is, what we hope for and how our groups work.' }
export default function About() {
  return <><Hero title="About Forest Wildlings">Forest Wildlings is a nature-based youth organization for children ages 2 to 18 and the adults who walk beside them.</Hero>
    <div className="wrap band grid gap-12">
      <div className="prose"><h2>Our mission</h2><p>To cultivate curiosity, independence, practical life skills, environmental stewardship, community service, and a lifelong love of the natural world through outdoor exploration, hands-on education, traditional skills, and meaningful experiences.</p><h2>How it works</h2><p>Children belong to a local group led by screened volunteers. Groups meet outdoors through every season. Each child follows a personal path through seven levels, choosing badges, keeping a journal and serving the community. Adults can walk a path of their own as Woodland Elders.</p><p>Headquarters looks after the curriculum, the badge standards and the safety rules, so a badge means the same thing in every group.</p><h2>Everyone belongs</h2><p>Families of every background are welcome. Leaders adapt how a child takes part and shows what they know, so that ability, language or experience is never the reason a child sits out.</p></div>
      <PillarGrid link /><div className="flex flex-wrap gap-3"><Link href="/groups" className="btn">Find a Group</Link><Link href="/philosophy" className="btn btn-line">Our Philosophy</Link></div>
    </div></>
}
