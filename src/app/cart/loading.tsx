export default function Loading() {
  return <div role="status" className="wrap band grid gap-4"><span className="sr-only">Loading</span><div className="h-9 w-64 max-w-full rounded-lg bg-soft animate-pulse" /><div className="grid-auto">{[1, 2, 3].map(i => <div key={i} className="h-36 rounded-2xl bg-pale animate-pulse" />)}</div></div>
}
