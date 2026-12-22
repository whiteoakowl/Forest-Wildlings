import { postKinds } from '@/lib/format'
import { When } from './local-time'
import { Empty } from './ui'
type P = { id: string; title: string; kind: string; body: string; pinned: boolean; created_at: string; group_id: string | null; groups?: { name: string } | null }
export function Posts({ posts }: { posts: P[] }) { return posts.length ? <ul className="grid gap-4">{posts.map(p => <li key={p.id} className="card"><p className="flex flex-wrap gap-2 items-center text-sm mb-1"><span className={`tag ${p.kind === 'notice' ? 'tag-clay' : ''}`}>{postKinds[p.kind]}</span>{p.pinned && <span className="tag tag-sand">Pinned</span>}<span className="muted">{p.group_id ? p.groups?.name : 'Headquarters'}, <When at={p.created_at} dateOnly /></span></p><h2 className="text-lg!">{p.title}</h2><p className="whitespace-pre-line max-w-prose">{p.body}</p></li>)}</ul> : <Empty>No announcements yet.</Empty> }
