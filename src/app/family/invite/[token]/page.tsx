import { joinFamily } from '@/app/actions/family'
import { Form } from '@/components/form'
import { Card, Input, PageHead } from '@/components/ui'
export default async function Invite({ params }: { params: Promise<{ token: string }> }) { const { token } = await params; return <><PageHead title="Join a family">You will see and manage the same children as the person who invited you. Only accept if you know them.</PageHead><Card className="max-w-lg"><Form action={joinFamily} hidden={{ token }} submit="Join this family"><Input label="Your relationship to the children" name="relationship" placeholder="Parent, grandparent, guardian" required /></Form></Card></> }
