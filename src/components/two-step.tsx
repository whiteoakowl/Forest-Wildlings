'use client'
/* eslint-disable @next/next/no-img-element */
import { useActionState } from 'react'
import { beginTwoStep, checkTwoStep } from '@/app/actions/auth'
import { Form } from './form'
import { Input } from './ui'
export function SetUp({ next }: { next?: string }) {
  const [s, start, busy] = useActionState(beginTwoStep, null)
  if (!s?.factor) return <form action={start} className="grid gap-3 justify-items-start"><button className="btn" disabled={busy}>{busy ? 'Working…' : 'Set it up'}</button><p role="status">{s?.error}</p></form>
  return <div className="grid gap-4"><p>1. In your app, add an account and scan this picture.</p><img src={s.qr} alt="Code to scan with your authenticator app" width={200} height={200} className="bg-white rounded-xl border border-soft" /><p>Using this same phone? Copy this key into the app instead: <code className="block break-all bg-pale rounded-lg p-2 mt-1 select-all" data-secret>{s.secret}</code></p>
    <Form action={checkTwoStep} submit="Turn it on" hidden={{ factor: s.factor, next }}><Input label="2. Enter the six numbers it shows" name="code" inputMode="numeric" autoComplete="one-time-code" required /></Form></div>
}
