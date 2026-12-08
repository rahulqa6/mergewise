import { ArrowDown, Copy, Printer } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Btn, Card, GradeBadge, PageHeader, TagChip, cx, EvId } from '../components/ui'
import { grade } from '../lib/engine'
import { FRAMEWORKS, INTERDEPENDENCE, M3_ANCHORS, RUBRIC_VERSION, TAGS } from '../lib/rubric'
import type { Module } from '../lib/types'

export default function Trace() {
  const { current: c, diag: d, pack, param, nav } = useApp()
  const mod = (['M1', 'M2', 'M3', 'M4', 'M5'].includes(param) ? param : 'M3') as Module
  const m = new Map(pack.evidence.map(e => [e.id, e]))
  const f = FRAMEWORKS.find(x => x.module === mod)!

  let finding = '', band: any = null, label = '', ids: string[] = [], indicator = '', rule = '', arithmetic = ''
  if (mod === 'M1') {
    ids = c.m1.hierarchyFlag?.evidence ?? []
    finding = d.m1.assessable ? `Structural distance ${d.m1.distance?.toFixed(2)} (${d.m1.band}).` : `Structural distance is Not Assessable.${d.m1.flag ? ' A hierarchy-mapping flag is raised.' : ''}`
    band = d.m1.band; label = d.m1.assessable ? d.m1.band! : 'NA'
    indicator = 'Five dimensions per legacy bank (1–5): formalization, hierarchy, centralization, complexity, specialization'
    rule = 'Distance = mean |gap| over comparable dimensions, only if ≥4 of 5 are comparable; <1.0 Low, 1.0–2.0 Medium, >2.0 High. Hierarchy flag is not a number.'
    arithmetic = d.m1.reason
  } else if (mod === 'M2') {
    ids = d.m2.evidence
    finding = d.m2.type ? `${c.name} has ${INTERDEPENDENCE[d.m2.type].label.toLowerCase()} integration demand (${d.m2.band}, provisional).` : 'Integration demand is Not Assessable.'
    band = d.m2.band; label = d.m2.type ? `${INTERDEPENDENCE[d.m2.type].label} / ${d.m2.band}` : 'NA'
    indicator = 'Each committed/executed integration activity classified pooled / sequential / reciprocal'
    rule = 'Deal-level ID = highest type among evidenced activities. Technology migration alone is not reciprocal; reciprocal needs mutual operational adjustment.'
    arithmetic = d.m2.reason
  } else if (mod === 'M3') {
    ids = d.m3.evidence
    finding = d.m3.cc != null ? `Coordination capacity is ${M3_ANCHORS[d.m3.cc - 1].label.toLowerCase()} (${d.m3.cc}/5) relative to a required ${d.m3.required ?? 'NA'}${d.m3.misfit ? ' — a coordination misfit.' : ' — no gap.'}` : 'Coordination capacity is Not Assessable.'
    band = d.m3.misfit ? 'Medium' : d.m3.assessable ? 'Low' : null; label = d.m3.cc != null ? `CC ${d.m3.cc} · gap ${d.m3.gap}` : 'NA'
    indicator = `Quality anchor ${d.m3.cc ?? '—'}: ${d.m3.cc ? M3_ANCHORS[d.m3.cc - 1].text : 'no usable evidence'}`
    rule = 'Required capacity: pooled 2, sequential 3, reciprocal 4; +1 for three-entity deals (max 5). Gap = max(0, required − CC); gap ≥1 = misfit. Announcement alone cannot support 4 or 5.'
    arithmetic = d.m3.reason
  } else if (mod === 'M4') {
    ids = c.hypotheses.filter(h => h.module === 'M4').flatMap(h => h.evidence)
    finding = d.m4.assessable ? `${d.m4.risk} (${d.m4.band}).` : 'Culture type, distance and strength are Not Assessable; hypotheses retained.'
    band = d.m4.band; label = d.m4.band ?? 'NA'
    indicator = 'Daft culture type per bank (two axes) + culture strength 1–5, assessed separately'
    rule = 'Classify only with ≥3 independent indicators across ≥2 source types incl. ≥1 behavioural/structural source. Strong (≥4) + distance ≥1 → High clash; strong + distance 0 → Medium identity loss; any NA → M4 NA.'
    arithmetic = d.m4.reason
  } else {
    ids = d.m5.statuses.flatMap(s => s.evidence)
    finding = d.m5.band ? `Change execution risk ${d.m5.band}.` : 'Change execution is Not Assessable on current coverage.'
    band = d.m5.band; label = d.m5.band ?? 'NA'
    indicator = d.m5.statuses.map(s => `${s.n}:${s.status}`).join(' · ')
    rule = 'Band only if ≥7/11 indicators assessable and ≥2 negative/partial, or a verified severe event. Unknown never counts as negative. One-day protest = signal only.'
    arithmetic = d.m5.reason
  }
  ids = [...new Set(ids)]
  const g = grade(ids, pack)
  const evs = ids.map(i => m.get(i)).filter(Boolean)
  const conflicts = pack.conflicts.filter(([a, b]) => c.hypotheses.some(h => h.evidence.includes(a) || h.evidence.includes(b)) || ids.includes(a) || ids.includes(b))
  const tags = [...new Set(evs.flatMap(e => e!.tag.split('/')))]
  const supporting = pack.evidence.filter(e => e.links.some(l => l.caseId === c.id && l.module === mod) && !ids.includes(e.id))

  const steps: { k: string; body: React.ReactNode }[] = [
    { k: 'Original source / ID', body: evs.length ? <div className="space-y-1">{evs.map(e => <div key={e!.id} className="flex flex-wrap items-center gap-2"><EvId id={e!.id} /><span className="text-navy">{e!.publisher}, “{e!.title}”, {e!.date}</span></div>)}</div> : <span className="text-slate-500">No usable source supports this finding.</span> },
    { k: 'Supporting excerpt / content', body: <div className="space-y-1">{evs.map(e => <div key={e!.id}><b className="font-mono text-xs">{e!.id}</b> {e!.excerpt ? <q className="italic">{e!.excerpt}</q> : e!.summary} {!e!.excerptVerified && <span className="text-[11px] text-amber-700">(paraphrased from register — reopen source before quoting)</span>}</div>)}</div> },
    { k: 'Evidence class', body: <div className="flex flex-wrap gap-2">{tags.map(t => <span key={t} className="flex items-center gap-1"><TagChip tag={t} /><span className="text-xs text-slate-600">{TAGS[t]?.label ?? 'Untagged'}</span></span>)}</div> },
    { k: 'Framework', body: <span>{f.lens}</span> },
    { k: 'Indicator assessment', body: <span>{indicator}</span> },
    { k: 'Decision rule', body: <div><div>{rule}</div><div className="mt-2 rounded-md bg-navy px-3 py-2 font-mono text-xs text-teal-50">{arithmetic}</div></div> },
    { k: 'Confidence', body: <div className="flex items-start gap-2"><GradeBadge grade={g.grade} /><span className="text-xs text-slate-600">{g.reasons.join(' · ')}</span></div> },
    { k: 'Supporting / contradictory evidence', body: <div className="space-y-1 text-sm">{conflicts.map(([a, b]) => <div key={a + b} className="text-amber-800">Contradiction kept visible: <EvId id={a} /> vs <EvId id={b} /></div>)}{supporting.slice(0, 8).map(e => <div key={e.id} className="flex items-center gap-2"><EvId id={e.id} /><TagChip tag={e.tag} /><span className="text-xs text-slate-600">{e.title}</span></div>)}{!conflicts.length && !supporting.length && <span className="text-slate-500">None recorded.</span>}</div> },
    { k: 'Information gaps — additional evidence needed', body: <ul className="list-disc pl-5 text-sm">{c.gaps.map(x => <li key={x}>{x}</li>)}</ul> },
    { k: 'Alternative interventions', body: <div className="grid gap-2 md:grid-cols-3">{c.alternatives.map(a => <div key={a.title} className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200"><div className="text-sm font-semibold text-navy">{a.title}</div><div className="mt-1 text-xs text-green-700">+ {a.benefit}</div><div className="text-xs text-red-700">− {a.tradeoff}</div></div>)}</div> },
  ]
  const copy = () => navigator.clipboard?.writeText([`MERGEWISE — Show Evidence: ${c.name} ${mod}`, `Finding: ${finding}`, `Rule: ${rule}`, `Arithmetic: ${arithmetic}`, `Confidence: ${g.grade}`, `Evidence: ${ids.join(', ')}`].join('\n'))

  return (
    <div>
      <PageHeader eyebrow="Component 6 · Traceability" title="Why this diagnosis?" sub="Every rating identifies the framework, indicator, rule and evidence IDs — and what cannot be inferred from secondary data."
        right={<div className="no-print flex gap-2"><Btn variant="outline" onClick={copy}><Copy size={16} />Copy trace</Btn><Btn variant="outline" onClick={() => window.print()}><Printer size={16} />Print / PDF</Btn></div>} />
      <div className="no-print mb-5 flex flex-wrap gap-1 rounded-lg bg-white p-1 ring-1 ring-slate-200">
        {FRAMEWORKS.map(x => <button key={x.module} onClick={() => nav('trace', x.module)} className={cx('rounded-md px-3 py-1.5 text-sm', x.module === mod ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-100')}>{x.module} · {x.name}</button>)}
      </div>
      <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 border-l-4 border-teal p-5">
        <div><div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Illustrative diagnostic — {c.name} · {mod} · Rubric {RUBRIC_VERSION}</div><p className="mt-1 font-serif text-xl text-navy">{finding}</p></div>
        <div className="flex gap-2"><BandBadge band={band} label={label} size="lg" /><GradeBadge grade={g.grade} /></div>
      </Card>
      <div>
        {steps.map((s, i) => (
          <div key={s.k}>
            <Card className="grid gap-3 p-4 md:grid-cols-[220px_1fr]">
              <div className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-700">{i + 1}</span><span className="text-sm font-semibold text-navy">{s.k}</span></div>
              <div className="text-sm text-slate-700">{s.body}</div>
            </Card>
            {i < steps.length - 1 && <div className="flex justify-center py-1 text-slate-300"><ArrowDown size={16} /></div>}
          </div>
        ))}
      </div>
      <p className="mt-4 text-xs text-slate-500">The score is deterministic under the approved rubric. AI cannot alter thresholds, resolve contradictions invisibly or approve its own output.</p>
    </div>
  )
}
