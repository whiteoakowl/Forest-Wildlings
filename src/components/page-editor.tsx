'use client'
import dynamic from 'next/dynamic'
export type EditorProps = { id: string; path: string; name: string; own: boolean; version: number; data: import('@/site/spec').PageData; parts: Record<string, React.ReactNode>; main?: string; others: [string, string][] }
/** The editor is large, so only people who open it download it. */
export const PageEditor = dynamic<EditorProps>(() => import('./page-editor-canvas'), { ssr: false, loading: () => <p role="status" className="fixed inset-0 z-50 bg-ivory grid place-items-center">Opening the editor…</p> })
