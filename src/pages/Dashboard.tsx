import { Fragment, useState } from 'react'
import { AlertTriangle, ChevronRight, Columns3, Flag } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Bar, Card, GradeBadge, PageHeader, Pill, Btn, cx, EvId, VerdictBadge } from '../components/ui'
import { cultureEvidenceCheck, diagnose, feasibility, grade, moduleCoverage, usable, type Diagnosis } from '../lib/engine'
import { FRAMEWORKS, INTERDEPENDENCE, M5_INDICATORS, QUADRANTS } from '../lib/rubric'
import type { CaseData, Pack, Quadrant } from '../lib/types'

export function M3Gauge({ cc, required, base, uplift }: { cc: number | null; required: number | null; base: number | null; uplift: number }) {
  return (
    <div className="space-y-2">
      {[{ l: 'Coordination capacity (CC)', v: cc, cls: 'bg-teal' }, { l: 'Required capacity', v: required, cls: 'bg-navy' }].map(r => (
        <div key={r.l}>
          <div className="mb-1 flex justify-between text-xs text-slate-500"><span>{r.l}</span><span className="font-semibold text-navy">{r.v ?? 'NA'} / 5</span></div>
          <div className="flex gap-1">{[1, 2, 3, 4, 5].map(i => {
            const on = r.v != null && i <= r.v
            const isUplift = r.l.startsWith('Required') && base != null && uplift > 0 && i > base && i <= (required ?? 0)
            return <div key={i} className={cx('h-3 flex-1 rounded-sm', on ? (isUplift ? 'bg-navy/50' : r.cls) : 'bg-slate-100')} title={isUplift ? 'Three-entity modifier (+1)' : ''} />
          })}</div>
        </div>
      ))}
      {uplift > 0 && <div className="text-[11px] text-slate-500"><span className="mr-1 inline-block h-2 w-3 rounded-sm bg-navy/50 align-middle" />+1 three-entity context modifier</div>}
    </div>
  )
}

export function QuadrantPlot({ c, pack, interactive = true }: { c: CaseData; pack: Pack; interactive?: boolean }) {
  const cells: Quadrant[] = ['Clan', 'Adaptability', 'Bureaucratic', 'Achievement']
  const m = new Map(pack.evidence.map(e => [e.id, e]))
  const [sel, setSel] = useState<Quadrant | null>(null)
  const hypIds = [...new Set(c.hypotheses.filter(h => h.module === 'M4').flatMap(h => h.evidence))]
  const culturalIds = pack.evidence.filter(e => e.links.some(l => l.caseId === c.id && l.module === 'M4')).map(e => e.id)
  const pool = [...new Set([...hypIds, ...culturalIds])]
  return (
    <div onClick={e => interactive && e.stopPropagation()}>
      <div className="grid grid-cols-[auto_1fr_1fr] gap-1 text-[10px]">
        <div />
        <div className="text-center font-semibold text-slate-500">Internal focus</div>
        <div className="text-center font-semibold text-slate-500">External focus</div>
        {[0, 1].map(row => (
          <Fragment key={row}>
            <div className="flex rotate-180 items-center font-semibold text-slate-500 [writing-mode:vertical-rl]">{row === 0 ? 'Flexibility' : 'Stability'}</div>
            {cells.slice(row * 2, row * 2 + 2).map(q => {
              const banks = c.m4.cultures.filter(x => x.quadrant === q)
              return (
                <button key={q} onClick={() => setSel(sel === q ? null : q)} title={QUADRANTS[q].test} className={cx('relative flex h-16 flex-col items-center justify-center rounded-md ring-1 transition', sel === q ? 'bg-teal-50 ring-teal' : 'bg-slate-50 ring-slate-200 hover:ring-teal/50')}>
                  <div className="text-[11px] font-semibold text-navy">{q}</div>
                  <div className="flex flex-wrap justify-center gap-1">{banks.map(b => <span key={b.bank} className="rounded bg-teal px-1 text-[9px] text-white">{b.bank.split(' ')[0]}</span>)}</div>
                </button>
              )
            })}
          </Fragment>
        ))}
      </div>
      {sel && (
        <div className="mt-2 rounded-md bg-white p-2.5 text-[11px] ring-1 ring-teal/40">
          <div className="font-semibold text-navy">{sel} — {QUADRANTS[sel].focus} focus + {QUADRANTS[sel].structure}</div>
          <div className="mt-0.5 text-slate-600">Observable tests: {QUADRANTS[sel].test}</div>
          <div className="mt-0.5 text-amber-700">{QUADRANTS[sel].insufficient}</div>
          <div className="mt-2 font-semibold text-navy">Evidence-convergence checklist (pool of {pool.length} case culture sources)</div>
          {(() => { const chk = cultureEvidenceCheck(pool, pack); const ev = pool.map(i => m.get(i)).filter(usable); const types = new Set(ev.map(e => e!.tag.charAt(0))); const beh = ev.filter(e => e!.tag.startsWith('F')).length
            return <ul className="mt-1 space-y-0.5">
              {[[ev.length >= 3, `≥3 independent indicators (have ${ev.length})`], [types.size >= 2, `≥2 source types (have ${types.size}: ${[...types].join(', ')})`], [beh >= 1, `≥1 behavioural/structural source (have ${beh})`], [false, 'Converges on BOTH axes for EACH legacy bank (reviewer judgement — not met in supplied evidence)']].map(([ok, t]) => <li key={t as string} className={ok ? 'text-green-700' : 'text-slate-500'}>{ok ? '✓' : '○'} {t as string}</li>)}
              <li className="mt-1 text-slate-600">{chk.ok ? 'Pool meets the minimum, but classification still needs per-bank convergence on both axes.' : chk.reason}</li>
            </ul> })()}
        </div>
      )}
      {c.hypotheses.filter(h => h.module === 'M4').map(h => (
        <div key={h.text} className="mt-2 flex items-start gap-2 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] text-amber-800 ring-1 ring-amber-200">
          <Flag size={12} className="mt-0.5 shrink-0" /><div><b>Hypothesis (grade {h.grade}):</b> {h.text} {h.evidence.filter(i => m.has(i)).map(i => <EvId key={i} id={i} />)}</div>
        </div>
      ))}
    </div>
  )
}

const statusCls: Record<string, string> = { positive: 'bg-green-500 text-white', negative: 'bg-red-500 text-white', partial: 'bg-amber-400 text-white', signal: 'bg-slate-200 text-slate-700 ring-1 ring-amber-300', unknown: 'na-hatch text-slate-500' }
export function Heatmap({ d, interactive = false }: { d: Diagnosis; interactive?: boolean }) {
  const { pack, current, upsertEvidence } = useApp()
  const [sel, setSel] = useState<number | null>(null)
  const [pick, setPick] = useState(''); const [dir, setDir] = useState<'positive' | 'partial' | 'negative' | 'signal'>('positive')
  const caseEv = pack.evidence.filter(e => e.links.some(l => l.caseId === current.id))
  const s = sel ? d.m5.statuses[sel - 1] : null
  const ind = sel ? M5_INDICATORS[sel - 1] : null
  const link = () => {
    const e = pack.evidence.find(x => x.id === pick); if (!e || !sel) return
    upsertEvidence({ ...e, links: [...e.links, { caseId: current.id, module: 'M5', target: String(sel), direction: dir }] }); setPick('')
  }
  const unlink = (id: string) => { const e = pack.evidence.find(x => x.id === id); if (!e || !sel) return; upsertEvidence({ ...e, links: e.links.filter(l => !(l.caseId === current.id && l.module === 'M5' && l.target === String(sel))) }) }
  return (
    <div onClick={e => interactive && e.stopPropagation()}>
      <div className="grid grid-cols-11 gap-1">
        {d.m5.statuses.map(st => (
          <button key={st.n} disabled={!interactive} onClick={() => setSel(sel === st.n ? null : st.n)} title={`${st.n}. ${st.name} — ${st.status}${st.evidence.length ? ' (' + st.evidence.join(', ') + ')' : ''}`} className={cx('flex h-9 items-center justify-center rounded text-xs font-bold transition', statusCls[st.status], interactive && 'hover:scale-105', sel === st.n && 'ring-2 ring-navy ring-offset-1')}>{st.n}</button>
        ))}
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-[10px] text-slate-500">
        {[['positive', 'Documented positive'], ['partial', 'Partial'], ['negative', 'Documented negative'], ['signal', 'Signal only'], ['unknown', 'Unknown (not negative)']].map(([k, l]) => <span key={k} className="flex items-center gap-1"><span className={cx('inline-block h-2.5 w-2.5 rounded-sm', statusCls[k])} />{l}</span>)}
      </div>
      {interactive && <div className="mt-2 rounded-md bg-navy px-2.5 py-1.5 font-mono text-[10px] text-teal-50">Rule: {d.m5.assessableCount}/11 assessable (need ≥7) · {d.m5.negPartial} negative/partial (need ≥2) · severe event: {d.m5.severeEvent ? 'yes' : 'no'} → {d.m5.band ?? 'NA'}</div>}
      {interactive && s && ind && (
        <div className="mt-2 rounded-md bg-white p-2.5 text-[11px] ring-1 ring-teal/40">
          <div className="flex items-center justify-between"><b className="text-navy">{ind.n}. {ind.name}</b><span className={cx('rounded px-1.5 py-0.5 text-[10px] font-bold', statusCls[s.status])}>{s.status}</span></div>
          <div className="mt-0.5 text-slate-600">Evidence needed: {ind.need}</div>
          <div className="mt-1.5 flex flex-wrap items-center gap-1">{s.evidence.length ? s.evidence.map(i => <span key={i} className="inline-flex items-center gap-0.5"><EvId id={i} /><button title="Unlink from this indicator" onClick={() => unlink(i)} className="text-slate-400 hover:text-red-600">×</button></span>) : <span className="text-slate-400">No usable evidence — Unknown never counts as negative.</span>}</div>
          <div className="mt-2 grid grid-cols-[1fr_auto_auto] gap-1">
            <select className="min-w-0 !px-2 !py-1 !text-[11px]" value={pick} onChange={e => setPick(e.target.value)}><option value="">Link existing evidence…</option>{caseEv.map(e => <option key={e.id} value={e.id}>{e.id} · {e.tag} · {e.title.slice(0, 40)}</option>)}</select>
            <select className="!px-1 !py-1 !text-[11px]" value={dir} onChange={e => setDir(e.target.value as any)}>{['positive', 'partial', 'negative', 'signal'].map(x => <option key={x}>{x}</option>)}</select>
            <button onClick={link} disabled={!pick} className="rounded bg-navy px-2 text-white disabled:opacity-40">Link</button>
          </div>
          <div className="mt-1 text-[10px] text-slate-400">Only Accepted/Modified, inspectable, non-weak evidence changes the status. Changes are saved to this browser's case pack.</div>
        </div>
      )}
    </div>
  )
}

function ModuleCard({ mod, children, band, label, ids, reason, cov }: { mod: string; children?: React.ReactNode; band: any; label: string; ids: string[]; reason: string; cov: number }) {
  const { nav, pack } = useApp()
  const f = FRAMEWORKS.find(x => x.module === mod)!
  const g = grade(ids, pack)
  return (
    <Card onClick={() => nav('trace', mod)} className="flex flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <div><div className="text-xs font-bold text-teal-700">{mod}</div><div className="font-semibold text-navy">{f.name}</div><div className="text-[11px] text-slate-500">{f.lens.split('(')[0]}</div></div>
        <div className="flex flex-col items-end gap-1"><BandBadge band={band} label={label} size="lg" /><GradeBadge grade={g.grade} /></div>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-slate-600">{reason}</p>
      {children && <div className="mt-4">{children}</div>}
      <div className="mt-auto pt-4">
        <div className="mb-1 flex justify-between text-[10px] text-slate-500"><span>Evidence coverage</span><span>{Math.round(cov * 100)}%</span></div>
        <Bar value={cov} />
        <div className="mt-3 flex items-center text-xs font-medium text-teal-700">Why this diagnosis? <ChevronRight size={14} /></div>
      </div>
    </Card>
  )
}

function Compare() {
  const { pack } = useApp()
  const rows = pack.cases.map(c => ({ c, d: diagnose(c, pack) }))
  return (
    <Card className="overflow-x-auto">
      <table className="tbl w-full">
        <thead><tr><th>Case</th><th>M1</th><th>M2</th><th>M3 CC / Req / Gap</th><th>M4</th><th>M5 assessable</th><th>Lenses (S / C / E)</th><th>Overall</th></tr></thead>
        <tbody>{rows.map(({ c, d }) => (
          <tr key={c.id}>
            <td className="font-semibold text-navy">{c.name}{c.comparator && <div className="text-[10px] font-normal text-teal-700">comparator candidate</div>}</td>
            <td><BandBadge band={d.m1.band} />{d.m1.flag && <div className="mt-1 text-[10px] text-amber-700">hierarchy flag</div>}</td>
            <td>{d.m2.type ? <BandBadge band={d.m2.band} label={`${INTERDEPENDENCE[d.m2.type].label}`} /> : <BandBadge band={null} />}</td>
            <td className="font-mono text-xs">{d.m3.cc ?? 'NA'} / {d.m3.required ?? 'NA'} / <b className={d.m3.misfit ? 'text-red-600' : ''}>{d.m3.gap ?? 'NA'}</b></td>
            <td><BandBadge band={d.m4.band} /></td>
            <td className="text-xs">{d.m5.assessableCount}/11</td>
            <td className="space-x-1"><BandBadge band={d.lenses.structural} /><BandBadge band={d.lenses.cultural} /><BandBadge band={d.lenses.execution} /></td>
            <td><BandBadge band={d.overall} label={d.overallLabel} /></td>
          </tr>
        ))}</tbody>
      </table>
      <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">The engine is identical across cases — only evidence and context modifiers change. No overall ranking is defensible while M1, M4 and M5 are NA.</div>
    </Card>
  )
}

export default function Dashboard() {
  const { current: c, diag: d, pack, nav } = useApp()
  const [compare, setCompare] = useState(false)
  const cov = moduleCoverage(d)
  return (
    <div>
      <PageHeader eyebrow={`${c.route} · effective ${c.effectiveDate || '—'}`} title={`${c.name} — Diagnostic`} sub={c.dealDiagnostic}
        right={<Btn variant="outline" onClick={() => setCompare(!compare)}><Columns3 size={16} />{compare ? 'Single case' : 'Compare cases'}</Btn>} />
      {compare ? <Compare /> : (
        <div className="space-y-6">
          <Card className="grid gap-4 p-5 md:grid-cols-[1.2fr_2fr]">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2"><VerdictBadge v={feasibility(c, pack, d).verdict} /><button onClick={() => nav('report')} className="text-xs font-medium text-teal-700 hover:underline">Why? Open report →</button></div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overall (non-compensatory)</div>
              <div className="mt-2"><BandBadge band={d.overall} label={d.overallLabel} size="lg" /></div>
              {d.missing.length > 0 && <div className="mt-3 flex items-start gap-2 text-xs text-slate-600"><AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-500" /><span>Missing lenses: <b>{d.missing.join(', ')}</b>. NA is never treated as Low, and the missing lenses are always disclosed.</span></div>}
            </div>
            <div className="grid grid-cols-3 gap-3">
              {([['Structural', d.lenses.structural, d.structuralNote], ['Cultural', d.lenses.cultural, d.m4.reason], ['Execution', d.lenses.execution, d.m5.reason]] as const).map(([l, b, n]) => (
                <div key={l} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
                  <div className="flex items-center justify-between"><span className="text-xs font-semibold text-navy">{l} lens</span><BandBadge band={b} /></div>
                  <p className="mt-2 text-[11px] leading-snug text-slate-500">{n}</p>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <ModuleCard mod="M1" band={d.m1.band} label={d.m1.assessable ? `${d.m1.band} · ${d.m1.distance?.toFixed(2)}` : 'NA'} ids={c.m1.hierarchyFlag?.evidence ?? []} reason={d.m1.reason} cov={cov.M1}>
              <button onClick={e => { e.stopPropagation(); nav('score') }} className="mb-2 text-[11px] font-medium text-teal-700 hover:underline">Score dimensions with evidence in the workbench →</button>
              {d.m1.flag && <div className="flex items-start gap-2 rounded-md bg-amber-50 px-2 py-1.5 text-[11px] text-amber-800 ring-1 ring-amber-200"><Flag size={12} className="mt-0.5 shrink-0" />Hierarchy-mapping flag: {c.m1.hierarchyFlag?.note}</div>}
            </ModuleCard>
            <ModuleCard mod="M2" band={d.m2.band} label={d.m2.type ? `${INTERDEPENDENCE[d.m2.type].label} / ${d.m2.band}` : 'NA'} ids={d.m2.evidence} reason={d.m2.reason + ' (provisional)'} cov={cov.M2}>
              <div className="space-y-1">{d.m2.activities.map(a => <div key={a.id} className="flex items-start gap-2 text-[11px]"><Pill className={a.counted ? 'bg-teal-50 text-teal-700' : ''}>{a.type}</Pill><span className="text-slate-600">{a.name} <i className="text-slate-400">({a.stage})</i></span></div>)}</div>
            </ModuleCard>
            <ModuleCard mod="M3" band={d.m3.misfit ? 'Medium' : d.m3.assessable ? 'Low' : null} label={d.m3.cc != null ? `CC ${d.m3.cc}/5 · gap ${d.m3.gap ?? 'NA'}` : 'NA'} ids={d.m3.evidence} reason={d.m3.reason} cov={cov.M3}>
              <M3Gauge cc={d.m3.cc} required={d.m3.required} base={d.m3.base} uplift={d.m3.uplift} />
            </ModuleCard>
            <ModuleCard mod="M4" band={d.m4.band} label={d.m4.assessable ? `${d.m4.band} · ${d.m4.risk}` : 'NA'} ids={c.hypotheses.filter(h => h.module === 'M4').flatMap(h => h.evidence)} reason={d.m4.reason} cov={cov.M4}>
              <QuadrantPlot c={c} pack={pack} />
            </ModuleCard>
            <ModuleCard mod="M5" band={d.m5.band} label={d.m5.band ?? 'NA'} ids={d.m5.statuses.flatMap(s => s.evidence)} reason={d.m5.reason} cov={cov.M5}>
              <Heatmap d={d} interactive />
            </ModuleCard>
            <Card className="flex flex-col justify-between !bg-navy p-5 text-white">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-teal">What we can say</div>
                <p className="mt-2 font-serif text-lg leading-snug">{c.dealDiagnostic}</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Btn onClick={() => nav('options')} className="bg-teal hover:bg-teal-600">Design options</Btn>
                <Btn onClick={() => nav('limits')} variant="ghost" className="text-slate-200 hover:bg-white/10">What we can't know</Btn>
              </div>
            </Card>
          </div>
          <p className="text-xs text-slate-500">Severity (band) and confidence (grade) are shown separately. Coverage measures observability, not performance. Click any module for its full evidence trace.</p>
        </div>
      )}
    </div>
  )
}
