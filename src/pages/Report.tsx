import { AlertTriangle, CheckCircle2, CircleDashed, Printer } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Btn, Card, GradeBadge, PageHeader, Pill, TagChip, VerdictBadge, cx } from '../components/ui'
import { differenceVsReadiness, feasibility, grade, moduleCoverage, triggeredOptions } from '../lib/engine'
import { FRAMEWORKS, INTERDEPENDENCE, RUBRIC_VERSION, VERDICTS } from '../lib/rubric'
import { OPTIONS } from '../data/seed'

export default function Report() {
  const { current: c, diag: d, pack } = useApp()
  const f = feasibility(c, pack, d)
  const dr = differenceVsReadiness(d)
  const cov = moduleCoverage(d)
  const m = new Map(pack.evidence.map(e => [e.id, e]))
  const opts = triggeredOptions(c, d)
  const rows = [
    { mod: 'M1', res: d.m1.assessable ? `${d.m1.band} · distance ${d.m1.distance?.toFixed(2)}` : 'NA', band: d.m1.band, ids: d.m1.evidence ?? c.m1.hierarchyFlag?.evidence ?? [], rule: d.m1.reason, cov: cov.M1 },
    { mod: 'M2', res: d.m2.type ? `${INTERDEPENDENCE[d.m2.type].label} / ${d.m2.band}` : 'NA', band: d.m2.band, ids: d.m2.evidence, rule: d.m2.reason, cov: cov.M2 },
    { mod: 'M3', res: d.m3.cc != null ? `CC ${d.m3.cc} vs req ${d.m3.required ?? 'NA'} · gap ${d.m3.gap ?? 'NA'}` : 'NA', band: d.m3.gap == null ? null : d.m3.gap >= 2 ? 'High' : d.m3.gap === 1 ? 'Medium' : 'Low', ids: d.m3.evidence, rule: d.m3.reason, cov: cov.M3 },
    { mod: 'M4', res: d.m4.assessable ? `${d.m4.band} · ${d.m4.risk}` : 'NA', band: d.m4.band, ids: c.m4.cultures.flatMap(x => x.evidence), rule: d.m4.reason, cov: cov.M4 },
    { mod: 'M5', res: d.m5.band ? `${d.m5.band} · ${d.m5.assessableCount}/11` : `NA · ${d.m5.assessableCount}/11`, band: d.m5.band, ids: d.m5.statuses.flatMap(s => s.evidence), rule: d.m5.reason, cov: cov.M5 },
  ] as const
  const allIds = [...new Set(rows.flatMap(r => r.ids))]
  const tone = VERDICTS[f.verdict].tone
  const icon = { ok: CheckCircle2, warn: AlertTriangle, bad: AlertTriangle, na: CircleDashed }[tone]
  const Icon = icon
  return (
    <div>
      <div className="no-print"><PageHeader eyebrow="Organizational merger feasibility report" title={c.name} sub="Organizational and HR integration feasibility only — not financial viability or regulatory approval." right={<Btn onClick={() => window.print()}><Printer size={16} />Export PDF</Btn>} /></div>
      <div className="space-y-6 rounded-xl bg-white p-8 shadow-card ring-1 ring-slate-200 print:p-0 print:shadow-none print:ring-0">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div><div className="text-xs font-semibold uppercase tracking-wider text-teal-700">MERGEWISE · DWO organizational feasibility</div><h2 className="mt-1 font-serif text-2xl font-semibold text-navy">{c.entities.join(' + ')}</h2><div className="mt-1 text-xs text-slate-500">{c.route}{c.effectiveDate ? ` · ${c.effectiveDate}` : ''} · Rubric {RUBRIC_VERSION} · Generated {new Date().toLocaleString()}</div></div>
          <div className="text-right"><VerdictBadge v={f.verdict} size="lg" /><div className="mt-2 flex items-center justify-end gap-2 text-xs text-slate-500">Confidence <GradeBadge grade={f.confidence} />{f.hypothesisLevel && <Pill className="bg-amber-50 text-amber-700">hypothesis-level</Pill>}</div></div>
        </div>

        <section className={cx('flex gap-3 rounded-lg p-4 ring-1', { ok: 'bg-green-50 ring-green-200', warn: 'bg-amber-50 ring-amber-200', bad: 'bg-red-50 ring-red-200', na: 'bg-slate-50 ring-slate-200' }[tone])}>
          <Icon className="mt-0.5 shrink-0 text-navy" size={20} />
          <div><div className="font-semibold text-navy">{VERDICTS[f.verdict].meaning}</div><p className="mt-1 text-sm text-slate-700">{f.basis}</p><p className="mt-1 text-[11px] text-slate-500">Rule: {VERDICTS[f.verdict].rule} No compatibility percentage is produced — verdicts follow evidence-dependent rules.</p></div>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          {([['Organizational difference', dr.difference], ['Integration readiness', dr.readiness]] as const).map(([t, rs]) => (
            <div key={t} className="rounded-lg ring-1 ring-slate-200"><div className="border-b border-slate-100 px-4 py-2 text-sm font-semibold text-navy">{t}</div>{rs.map(r => <div key={r.k} className="flex items-center justify-between px-4 py-2 text-sm"><div><div className="text-slate-700">{r.k}</div><div className="text-[11px] text-slate-400">{r.note}</div></div><BandBadge band={r.band} label={r.v} /></div>)}</div>
          ))}
        </section>

        <section>
          <h3 className="mb-2 font-serif text-lg font-semibold text-navy">Why — structural, cultural, coordination and HR reasons</h3>
          <div className="grid gap-2 md:grid-cols-2">{(['Structural', 'Coordination', 'Cultural', 'HR & change'] as const).map(a => (
            <div key={a} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200"><div className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">{a}</div>
              {f.reasons.filter(r => r.area === a).map((r, i) => <div key={i} className="flex gap-2 py-0.5 text-sm"><span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', r.kind === 'risk' ? 'bg-red-500' : r.kind === 'ok' ? 'bg-green-500' : 'bg-slate-300')} /><span className="text-slate-700">{r.text}</span></div>)}
            </div>
          ))}</div>
        </section>

        <section>
          <h3 className="mb-2 font-serif text-lg font-semibold text-navy">Framework-wise results</h3>
          <table className="tbl w-full ring-1 ring-slate-200"><thead className="bg-slate-50"><tr><th>Module</th><th>Result</th><th>Confidence</th><th>Coverage</th><th>Evidence</th><th>Rule output</th></tr></thead>
            <tbody>{rows.map(r => <tr key={r.mod}><td className="font-semibold text-navy">{r.mod} · {FRAMEWORKS.find(x => x.module === r.mod)!.name}</td><td><BandBadge band={r.band as any} label={r.res} /></td><td><GradeBadge grade={grade([...r.ids], pack).grade} /></td><td>{Math.round(r.cov * 100)}%</td><td className="max-w-[160px] font-mono text-[11px]">{r.ids.slice(0, 8).join(', ') || '—'}{r.ids.length > 8 ? '…' : ''}</td><td className="text-xs text-slate-600">{r.rule}</td></tr>)}</tbody></table>
          <p className="mt-1 text-[11px] text-slate-500">Aggregation is non-compensatory (highest assessable lens). Lenses — structural {d.lenses.structural ?? 'NA'}, cultural {d.lenses.cultural ?? 'NA'}, execution {d.lenses.execution ?? 'NA'}. NA is never treated as Low.</p>
        </section>

        {f.keyRisks.length > 0 && <section><h3 className="mb-2 font-serif text-lg font-semibold text-navy">Key risks</h3><ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">{f.keyRisks.map(k => <li key={k}>{k}</li>)}</ol></section>}

        <section>
          <h3 className="mb-2 font-serif text-lg font-semibold text-navy">Recommended HR and organizational interventions</h3>
          <table className="tbl w-full ring-1 ring-slate-200"><thead className="bg-slate-50"><tr><th>Trigger</th><th>Intervention</th><th>Trade-off</th></tr></thead><tbody>
            {f.interventions.map((x, i) => <tr key={i}><td className="text-xs font-semibold text-navy">{x.source}</td><td className="text-sm">{x.action}</td><td className="text-xs text-red-700">{x.tradeoff}</td></tr>)}
            {opts.map(o => { const op = OPTIONS.find(z => z.id === o.id)!; return <tr key={o.id}><td className="text-xs font-semibold text-navy">Option {o.id} · {o.why.slice(0, 40)}</td><td className="text-sm"><b>{op.name}:</b> {op.problem}</td><td className="text-xs text-red-700">{op.tradeoff}</td></tr> })}
            {!f.interventions.length && !opts.length && <tr><td colSpan={3} className="text-sm text-slate-500">No intervention is triggered by the current evidence.</td></tr>}
          </tbody></table>
          <p className="mt-1 text-[11px] text-slate-500">Analytical alternatives, not proven interventions — conditional on corroboration.</p>
        </section>

        <section><h3 className="mb-2 font-serif text-lg font-semibold text-navy">Missing information — what would change the verdict</h3><ul className="grid list-disc gap-x-6 gap-y-1 pl-5 text-sm text-slate-700 md:grid-cols-2">{f.missing.map(x => <li key={x}>{x}</li>)}</ul></section>

        <section className="print-break"><h3 className="mb-2 font-serif text-lg font-semibold text-navy">Evidence references</h3>
          <table className="tbl w-full text-xs ring-1 ring-slate-200"><thead className="bg-slate-50"><tr><th>ID</th><th>Class</th><th>Source · page</th><th>Excerpt / content</th><th>Status</th></tr></thead><tbody>{allIds.map(i => { const e = m.get(i); return e && <tr key={i}><td className="font-mono font-bold">{i}</td><td><TagChip tag={e.tag} /></td><td>{e.docName ?? e.publisher}{e.page ? ` · ${e.page}` : e.date ? ` · ${e.date}` : ''}</td><td className="max-w-md">{e.excerpt ? `“${e.excerpt}”` : e.summary}</td><td>{e.reviewStatus}</td></tr> })}</tbody></table>
          {!allIds.length && <p className="text-sm text-slate-500">No evidence attached to scored findings yet.</p>}
        </section>
        <p className="border-t border-slate-200 pt-3 text-[11px] text-slate-500">Secondary/uploaded evidence only. Simulated redesign scenarios are excluded from this report. MERGEWISE · IIM Lucknow DWO · Section E Group 10.</p>
      </div>
    </div>
  )
}
