import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createFamily } from '@/app/actions/family'
import { Form } from '@/components/form'
import { Card, Input, PageHead } from '@/components/ui'
import { requireAdult } from '@/lib/auth'
export default async function Start() {
  const me = await requireAdult()
  if (me.familyId) redirect('/family')
  return <><PageHead title={`Welcome${me.name ? `, ${me.name.split(' ')[0]}` : ''}`}>How will you walk with us? You can choose more than one.</PageHead><div className="grid gap-6 md:grid-cols-2"><Card title="I am a parent or guardian"><Form action={createFamily} submit="Set up my family"><Input label="Family name" name="name" placeholder="The Rivera family" required /></Form><p className="muted mt-4">Is your partner already here? Ask them for a family invitation link instead.</p></Card><Card title="I want to lead"><p className="mb-4">Start a group of your own, or offer to help one near you.</p><div className="flex flex-wrap gap-3"><Link className="btn" href="/start-a-group">Start a group</Link><Link className="btn btn-line" href="/groups">Find a group to help</Link></div></Card><Card title="I want a path of my own"><p className="mb-4">Woodland Elders is our level for adults, with or without children here.</p><Link className="btn" href="/family/elders">Woodland Elders</Link></Card></div></>
}
