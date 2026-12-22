import Link from 'next/link'
import { addChild } from '@/app/actions/family'
import { Form } from '@/components/form'
import { Card, Check, Input, PageHead, Select } from '@/components/ui'
import { requireFamily } from '@/lib/auth'
import { getLevels } from '@/lib/content'
export default async function NewChild() {
  await requireFamily(); const levels = await getLevels()
  return <><PageHead title="Add a child">Choose the level that fits your child today. A leader can move them on when they are ready.</PageHead><Card className="max-w-2xl"><Form action={addChild} submit="Add my child"><div className="grid gap-4 sm:grid-cols-2"><Input label="First name" name="first" required /><Input label="Last name" name="last" hint="Optional" /><Input label="Birth date" name="birth" type="date" required /><Input label="Grade" name="grade" hint="Optional" /></div><Select label="Level" name="level" options={levels.map(l => [l.id, `${l.name} (${l.grades})`])} /><Check name="consent" required>I am this child’s parent or legal guardian. I have read the <Link className="link" href="/privacy" target="_blank">privacy notice</Link> and allow Forest Wildlings to keep this child’s record.</Check></Form></Card></>
}
