import { contact } from '@/app/actions/public'
import { Form } from '@/components/form'
import { Hero } from '@/components/site-header'
import { Area, Input, Select } from '@/components/ui'
import { getSettings } from '@/lib/content'
export const metadata = { title: 'Contact', description: 'Write to Forest Wildlings headquarters.' }
export default async function Contact() {
  const org = await getSettings()
  return <><Hero title="Contact us">A person reads every message.</Hero><div className="wrap band grid gap-8 lg:grid-cols-[1.5fr_1fr]"><div className="card"><Form action={contact} submit="Send message" reset><div className="grid gap-4 sm:grid-cols-2"><Input label="Your name" name="name" autoComplete="name" required /><Input label="Email" name="email" type="email" autoComplete="email" required /></div><Select label="About" name="topic" options={['Joining a group', 'Starting a group', 'Membership or an order', 'Accessibility', 'Privacy', 'Something else'].map(t => [t, t])} /><Area label="Message" name="body" required minLength={10} maxLength={4000} /><input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" /></Form></div><aside className="grid gap-4 content-start"><div className="rounded-2xl border-2 border-terracotta p-5 bg-white"><h2 className="text-lg!">Worried about a child?</h2><p>If anyone is in danger, call emergency services now. Then tell a leader or write to us, and choose “Something else”.</p></div>{org.contact_email && <p>Email: <a className="link" href={`mailto:${org.contact_email}`}>{org.contact_email}</a></p>}</aside></div></>
}
