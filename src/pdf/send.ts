import 'server-only'
export function sendPdf(buf: Buffer, name: string, req: Request) {
  const save = new URL(req.url).searchParams.has('download')
  return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `${save ? 'attachment' : 'inline'}; filename="forest-wildlings-${name.replace(/[^a-z0-9-]/g, '')}.pdf"`, 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } })
}
