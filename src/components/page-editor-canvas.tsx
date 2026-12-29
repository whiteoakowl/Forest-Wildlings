'use client'
import { useMemo, type ComponentType, type ReactNode } from 'react'
import type { Config } from '@puckeditor/core'
import { savePage } from '@/app/actions/pages'
import { Live, views, type P } from '@/site/blocks'
import { blocks, pageNames } from '@/site/spec'
import { Canvas, fieldsOf, groupsOf } from './editor-kit'
import type { EditorProps } from './page-editor'

const holdsMain = (d: unknown) => JSON.stringify(d).includes('"type":"Main"')
function config(parts: Record<string, ReactNode>, own: boolean, main?: string): Config {
  return {
    categories: { ...groupsOf(blocks, 2, 'This page'), other: { visible: false } },
    root: {
      fields: { title: { type: 'text', label: 'Page name, shown in browser tabs and searches' }, description: { type: 'textarea', label: 'A sentence about the page, for search engines' }, ...(own && { menu: { type: 'radio', label: 'Show in the menus', options: [{ value: 'none', label: 'No' }, { value: 'top', label: 'Top, under More' }, { value: 'bottom', label: 'Bottom' }] } }) },
      render: ({ children }: { children?: ReactNode }) => <div className="page-root min-h-screen">{children}</div>,
    },
    components: Object.fromEntries(Object.entries(blocks).map(([type, b]) => [type, {
      label: type === 'Main' ? `Working part: ${main}` : b.l, fields: fieldsOf(b), defaultProps: structuredClone(b.d),
      ...(type === 'Main' ? { permissions: { delete: false, duplicate: false } } : Object.values(b.f).some(f => f.k === 'slot') ? { resolvePermissions: (d: unknown) => holdsMain(d) ? { delete: false, duplicate: false } : {} } : {}),
      render: (props: Record<string, unknown>) => {
        const p = props as unknown as P, View = views[type]
        if (!View) return <Live p={p} full={type === 'NextEvents' && !!parts[type]}><div inert>{parts[type] ?? <p className="rounded-xl border-2 border-dashed border-sage p-6 text-center muted">{b.l}: nothing to show just now, so visitors see nothing here.</p>}</div></Live>
        return <View p={p} edit slot={(name, className = '') => { const S = props[name] as ComponentType<{ className: string; minEmptyHeight: number }>; return <S className={`slot ${className}`} minEmptyHeight={64} /> }} />
      },
    }])),
  } as Config
}
export default function PageCanvas({ id, path, name, own, version, data, parts, main, others }: EditorProps) {
  const made = useMemo(() => config(parts, own, main), [parts, own, main])
  return <Canvas config={made} id={id} path={path} name={name} version={version} data={data} what="Page editor" bucket="site-images" home="/admin/pages" preview={`/admin/pages/${id}/preview`} ask={`Put this page on the public site now? Everyone will see it at ${path}.`} links={[...pageNames, ...others, ['/register', 'Join'], ['/login', 'Log in']]} send={savePage} />
}
