import { FileText } from 'lucide-react'
export const taskKinds: Record<string, string> = { requirement: 'Requirement', activity: 'Activity', assignment: 'Assignment', document: 'Document' }
/** The instructions and the document that go with one piece of a badge booklet. */
export function TaskExtra({ t }: { t: { id: string; details: string; file_path: string | null; file_name: string | null } }) {
  return <>{t.details && <p className="whitespace-pre-line mt-1 max-w-[70ch]">{t.details}</p>}{t.file_path && <a className="link inline-flex items-center gap-1.5 mt-1 break-all" href={`/api/booklet-file/${t.id}`} target="_blank"><FileText size={16} className="shrink-0" aria-hidden />{t.file_name}</a>}</>
}
