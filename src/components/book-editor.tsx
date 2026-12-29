'use client'
import dynamic from 'next/dynamic'
export type BookEditorProps = { id: string; name: string; version: number; data: import('@/site/spec').PageData; color: string; canDelete: boolean; live: boolean }
/** Loaded only when someone opens it. */
export const BookEditor = dynamic<BookEditorProps>(() => import('./book-editor-canvas'), { ssr: false, loading: () => <p role="status" className="fixed inset-0 z-50 bg-ivory grid place-items-center">Opening the book…</p> })
