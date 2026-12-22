'use client'
import { Copy, Printer } from 'lucide-react'
import { useState } from 'react'
export function PrintButton() { return <button type="button" className="btn btn-sm btn-line no-print" onClick={() => window.print()}><Printer size={16} aria-hidden />Print</button> }
export function CopyLink({ path }: { path: string }) { const [m, setM] = useState('Copy link'); return <button type="button" className="btn btn-sm btn-line" onClick={async () => { const u = new URL(path, location.origin).href; try { await navigator.clipboard.writeText(u); setM('Copied') } catch { window.prompt('Copy this link', u) } }}><Copy size={16} aria-hidden />{m}</button> }
