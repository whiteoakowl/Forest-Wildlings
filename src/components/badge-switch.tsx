import { showBadge } from '@/app/actions/admin'
import { Form } from './form'
/** Publishes a badge, or hides it again. */
export const BadgeSwitch = ({ id, status, name }: { id: string; status: string; name: string }) => status === 'published'
  ? <Form action={showBadge} hidden={{ id, to: 'draft' }} submit="Move to draft" small tone="line" confirm={`Hide “${name}” from the public site and from all members? Children who earned it keep it on record, and it shows again when you publish it.`} />
  : <Form action={showBadge} hidden={{ id, to: 'published' }} submit="Publish" small />
