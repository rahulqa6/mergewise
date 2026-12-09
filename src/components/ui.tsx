import type { ReactNode } from 'react'
import type { Band, Grade } from '../lib/types'
import { TAGS } from '../lib/rubric'
import { useApp } from '../store'

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ')

export function Card({ children, className, onClick }: { children: ReactNode; className?: string; onClick?: () => void }) {
  return <div onClick={onClick} className={cx('rounded-xl bg-white shadow-card ring-1 ring-slate-200/70', onClick && 'cursor-pointer transition hover:-translate-y-0.5 hover:shadow-lg', className)}>{children}</div>
}

export function PageHeader({ eyebrow, title, sub, right }: { eyebrow?: string; title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4 fade-in">
      <div className="max-w-3xl">
        {eyebrow && <div className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-teal-700">{eyebrow}</div>}
        <h1 className="font-serif text-3xl font-semibold text-navy">{title}</h1>
        {sub && <p className="mt-2 text-[15px] leading-relaxed text-slate-600">{sub}</p>}
      </div>
      {right}
    </div>
  )
}

const bandCls: Record<Band, string> = { High: 'bg-red-50 text-red-700 ring-red-200', Medium: 'bg-amber-50 text-amber-700 ring-amber-200', Low: 'bg-green-50 text-green-700 ring-green-200' }
export function BandBadge({ band, label, size = 'sm' }: { band: Band | null; label?: string; size?: 'sm' | 'lg' }) {
  const s = size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2 py-0.5 text-xs'
  if (!band) return <span className={cx('na-hatch inline-flex items-center gap-1 whitespace-nowrap rounded-md font-semibold text-slate-600 ring-1 ring-slate-300', s)} title="Not Assessable — evidence does not meet the minimum rule. NA is never low risk.">{label ?? 'NA'}</span>
  return <span className={cx('inline-flex items-center rounded-md font-semibold ring-1', bandCls[band], s)}>{label ?? band}</span>
}

const gradeCls: Record<Grade, string> = { A: 'bg-emerald-600 text-white', B: 'bg-teal-600 text-white', C: 'bg-slate-500 text-white', D: 'bg-slate-300 text-slate-700', Insufficient: 'bg-white text-slate-500 ring-1 ring-slate-300' }
export function GradeBadge({ grade }: { grade: Grade }) {
  return <span title="Confidence grade (A–D) — separate from severity" className={cx('inline-flex items-center whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-bold', gradeCls[grade])}>Conf {grade === 'Insufficient' ? 'Insuff.' : grade}</span>
}

export function TagChip({ tag }: { tag: string }) {
  const parts = tag === '—' ? ['—'] : tag.split('/')
  return <span className="inline-flex gap-0.5">{parts.map(p => {
    const t = TAGS[p]
    return <span key={p} title={t ? `${p} — ${t.meaning}` : 'Untagged / inaccessible'} className={cx('inline-flex h-5 min-w-5 items-center justify-center rounded px-1 text-[11px] font-bold ring-1', t ? t.cls : 'bg-slate-100 text-slate-400 ring-slate-200', p === 'I' && 'border border-dashed border-slate-400 ring-0')}>{p}</span>
  })}</span>
}

export function EvId({ id }: { id: string }) {
  const { nav } = useApp()
  return <button onClick={e => { e.stopPropagation(); nav('evidence', id) }} className="rounded bg-navy/5 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-navy-700 hover:bg-teal-50 hover:text-teal-700">{id}</button>
}

export function Btn({ children, onClick, variant = 'primary', className, disabled, title }: { children: ReactNode; onClick?: () => void; variant?: 'primary' | 'ghost' | 'outline' | 'danger'; className?: string; disabled?: boolean; title?: string }) {
  const v = { primary: 'bg-navy text-white hover:bg-navy-700', ghost: 'text-slate-600 hover:bg-slate-100', outline: 'bg-white text-navy ring-1 ring-slate-300 hover:ring-teal hover:text-teal-700', danger: 'bg-white text-red-600 ring-1 ring-red-200 hover:bg-red-50' }[variant]
  return <button title={title} disabled={disabled} onClick={onClick} className={cx('inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40', v, className)}>{children}</button>
}

export function Bar({ value, className }: { value: number; className?: string }) {
  return <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-slate-100', className)}><div className="h-full rounded-full bg-teal transition-all" style={{ width: `${Math.round(value * 100)}%` }} /></div>
}

export function Ring({ value, size = 44, label }: { value: number; size?: number; label?: string }) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} className="shrink-0">
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#E2E8F0" strokeWidth="5" fill="none" />
      <circle cx={size / 2} cy={size / 2} r={r} stroke="#0EA5A4" strokeWidth="5" fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - value)} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" className="fill-navy text-[10px] font-bold">{label ?? `${Math.round(value * 100)}%`}</text>
    </svg>
  )
}

export function Pill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cx('inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600', className)}>{children}</span>
}

export function Callout({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'ok' }) {
  const t = { info: 'bg-teal-50 text-teal-800 ring-teal-200', warn: 'bg-amber-50 text-amber-800 ring-amber-200', ok: 'bg-green-50 text-green-800 ring-green-200' }[tone]
  return <div className={cx('rounded-lg px-4 py-3 text-sm ring-1', t)}>{children}</div>
}

import { VERDICTS, type Verdict } from '../lib/rubric'
const vTone = { ok: 'bg-green-600 text-white', warn: 'bg-amber-500 text-white', bad: 'bg-red-600 text-white', na: 'na-hatch text-slate-700 ring-1 ring-slate-300' }
export function VerdictBadge({ v, size = 'sm' }: { v: Verdict; size?: 'sm' | 'lg' }) {
  return <span title={VERDICTS[v].rule} className={cx('inline-flex items-center whitespace-nowrap rounded-lg font-semibold', vTone[VERDICTS[v].tone], size === 'lg' ? 'px-4 py-2 text-base' : 'px-2 py-0.5 text-xs')}>{v}</span>
}
