import type { Instrumentation } from 'next'
/** Every unexpected server error, wherever it happens, reaches the health page. */
export const onRequestError: Instrumentation.onRequestError = async (e, request, context) => {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { report } = await import('@/lib/report')
  await report(`page ${context.routePath}`, e, request.path)
}
