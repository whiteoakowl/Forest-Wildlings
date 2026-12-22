import { signOut } from '@/app/actions/auth'
export default function Paused() { return <><h1 className="text-2xl!">Your account is resting</h1><p>Your parent or guardian has paused this sign-in. Ask them if you think that is a mistake.</p><form action={signOut}><button className="btn">Log out</button></form></> }
