import Link from 'next/link'
import { InstallButton } from '@/components/app-support'
import { Hero } from '@/components/site-header'
import { Card } from '@/components/ui'
export const metadata = { title: 'Get the app', description: 'Put Forest Wildlings on your phone, tablet or computer. It is free and needs no app store.' }
const ways = [
  ['iPhone or iPad', ['Open this page in Safari.', 'Tap the Share button, a square with an arrow. On newer iPhones it may be behind the three dots.', 'Choose “Add to Home Screen”, then “Add”.']],
  ['Android', ['Open this page in Chrome.', 'Tap the three dots in the corner.', 'Choose “Add to Home screen” or “Install app”, then “Install”.']],
  ['Computer', ['Open this page in Chrome or Edge.', 'Click the install icon at the end of the address bar.', 'On a Mac with Safari, choose File, then “Add to Dock”.']],
] as const
export default function GetApp() {
  return <><Hero title="Get the app" action={<InstallButton />}>Forest Wildlings opens from its own icon and fills the screen. It is free, updates itself and needs no app store.</Hero>
    <div className="wrap band grid gap-6"><div className="grid gap-5 md:grid-cols-3">{ways.map(([t, s]) => <Card key={t} title={t}><ol className="list-decimal pl-5 grid gap-2">{s.map(x => <li key={x}>{x}</li>)}</ol></Card>)}</div>
      <p className="max-w-prose">Open it and <Link className="link" href="/login">log in</Link> as usual. Children use the username their parent made. The app needs an internet connection, and it does not keep members’ pages or photos on the device.</p></div></>
}
