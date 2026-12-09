import { useState } from 'react'
import { ArrowRight, Plus, Trash2, X } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Btn, Callout, Card, GradeBadge, PageHeader, Pill, VerdictBadge, cx, EvId } from '../components/ui'
import { cultureEvidenceCheck, differenceVsReadiness, feasibility, grade, usable } from '../lib/engine'
import { DIMENSIONS, INTERDEPENDENCE, M1_ANCHORS, M2_RULES, M3_ANCHORS, M4_STRENGTH_ANCHORS, M5_STATUS_ANCHORS, QUADRANTS } from '../lib/rubric'
import type { CaseData, Dim, Interdependence, Quadrant } from '../lib/types'
import { Heatmap, M3Gauge } from './Dashboard'

function EvPicker({ ids, onChange, filter }: { ids: string[]; onChange: (ids: string[]) => void; filter?: (e: any) => boolean }) {
  const { pack, current } = useApp()
  const m = new Map(pack.evidence.map(e => [e.id, e]))
  const pool = pack.evidence.filter(e => e.links.some(l => l.caseId === current.id) && (!filter || filter(e)) && !ids.includes(e.id))
  return (
    <div className="flex flex-wrap items-center gap-1">
      {ids.map(i => { const e = m.get(i); return <span key={i} className={cx('inline-flex items-center gap-0.5', !usable(e) && 'opacity-50')} title={e ? `${e.docName ?? e.publisher} ${e.page ?? ''}: ${e.excerpt ?? e.summary}` : 'missing'}><EvId id={i} />{e?.page && <span className="text-[10px] text-slate-400">{e.page}</span>}<button onClick={() => onChange(ids.filter(x => x !== i))} className="text-slate-300 hover:text-red-600"><X size={11} /></button></span> })}
      <select value="" onChange={e => e.target.value && onChange([...ids, e.target.value])} className="!w-28 !px-1.5 !py-0.5 !text-[11px]"><option value="">+ evidence</option>{pool.map(e => <option key={e.id} value={e.id}>{e.id} {e.page ?? ''} · {e.title.slice(0, 50)}</option>)}</select>
    </div>
  )
}

function M1Panel({ c, set }: { c: CaseData; set: (p: Partial<CaseData>) => void }) {
  const { diag: d } = useApp()
  const banks = c.m1.banks.slice(0, 2)
  const upd = (bi: number, k: Dim, patch: { v?: number | null; ev?: string[] }) => set({ m1: { ...c.m1, banks: c.m1.banks.map((b, i) => i !== bi ? b : { ...b, dims: 'v' in patch ? { ...b.dims, [k]: patch.v } : b.dims, dimEvidence: patch.ev ? { ...(b.dimEvidence ?? {}), [k]: patch.ev } : b.dimEvidence }) } })
  return (
    <div className="space-y-3">
      <Callout>A dimension counts only when a score <b>and</b> at least one verified evidence item are attached for <b>both</b> banks. ≥4 of 5 comparable dimensions are needed; otherwise M1 is NA.</Callout>
      <Card className="overflow-x-auto">
        <table className="tbl w-full">
          <thead><tr><th className="w-36">Dimension</th>{banks.map(b => <th key={b.bank}>{b.bank}</th>)}<th className="w-20">Gap</th></tr></thead>
          <tbody>{DIMENSIONS.map(dm => {
            const g = d.m1.gaps[dm.key]
            return (
              <tr key={dm.key}>
                <td><div className="font-semibold text-navy">{dm.label}</div><div className="text-[10px] text-slate-500">{dm.evidence}</div></td>
                {banks.map((b, bi) => (
                  <td key={b.bank} className="min-w-[280px]">
                    <select value={b.dims[dm.key] ?? ''} onChange={e => upd(bi, dm.key, { v: e.target.value ? Number(e.target.value) : null })} className="w-full !text-xs"><option value="">NA — not scored</option>{M1_ANCHORS[dm.key].map((a, i) => <option key={i} value={i + 1}>{i + 1} · {a}</option>)}</select>
                    <div className="mt-1.5"><EvPicker ids={b.dimEvidence?.[dm.key] ?? []} onChange={ev => upd(bi, dm.key, { ev })} filter={e => e.entity === b.bank || e.links.some((l: any) => l.module === 'M1')} /></div>
                  </td>
                ))}
                <td className="font-mono text-sm font-bold text-navy">{g != null ? g : <span className="text-xs font-normal text-slate-400">NA</span>}</td>
              </tr>
            )
          })}</tbody>
        </table>
      </Card>
      <Card className="flex flex-wrap items-center gap-3 p-4"><BandBadge band={d.m1.band} label={d.m1.assessable ? `${d.m1.band} · ${d.m1.distance?.toFixed(2)}` : 'NA'} size="lg" /><div className="font-mono text-xs text-slate-700">{d.m1.assessable ? `mean(|gaps|) = (${d.m1.comparable.map(k => d.m1.gaps[k]).join(' + ')}) / ${d.m1.comparable.length} = ${d.m1.distance?.toFixed(2)} → ${d.m1.band}  (<1.0 Low · 1.0–2.0 Medium · >2.0 High)` : d.m1.reason}</div></Card>
    </div>
  )
}

function M2Panel({ c, set }: { c: CaseData; set: (p: Partial<CaseData>) => void }) {
  const { diag: d } = useApp()
  const up = (id: string, patch: any) => set({ m2: { ...c.m2, activities: c.m2.activities.map(a => a.id === id ? { ...a, ...patch } : a) } })
  return (
    <div className="space-y-3">
      <Callout>Classify each integration activity by Thompson interdependence. Deal-level demand = highest type among evidenced activities. {M2_RULES[0]} {M2_RULES[1]}</Callout>
      {c.m2.activities.length === 0 && <p className="text-sm text-slate-500">No activities yet — verify M2 passages (migration, platform integration, joint redesign) on the Assessment page.</p>}
      {c.m2.activities.map(a => (
        <Card key={a.id} className="grid gap-2 p-4 md:grid-cols-[1fr_170px_120px_auto]">
          <div><input className="w-full !text-sm" value={a.name} onChange={e => up(a.id, { name: e.target.value })} /><div className="mt-1.5"><EvPicker ids={a.evidence} onChange={ev => up(a.id, { evidence: ev })} /></div></div>
          <select value={a.type} onChange={e => up(a.id, { type: e.target.value as Interdependence })} title={INTERDEPENDENCE[a.type].test}>{(Object.keys(INTERDEPENDENCE) as Interdependence[]).map(t => <option key={t} value={t}>{INTERDEPENDENCE[t].label} / {INTERDEPENDENCE[t].band}</option>)}</select>
          <select value={a.stage} onChange={e => up(a.id, { stage: e.target.value })}><option>completed</option><option>planned</option></select>
          <button onClick={() => set({ m2: { ...c.m2, activities: c.m2.activities.filter(x => x.id !== a.id) } })} className="text-slate-400 hover:text-red-600"><Trash2 size={16} /></button>
          <p className="text-[11px] text-slate-500 md:col-span-4">{INTERDEPENDENCE[a.type].test}</p>
        </Card>
      ))}
      <Btn variant="outline" onClick={() => set({ m2: { ...c.m2, activities: [...c.m2.activities, { id: 'a' + Date.now().toString(36), name: 'New integration activity', type: 'sequential', stage: 'planned', evidence: [] }] } })}><Plus size={14} />Add activity</Btn>
      <Card className="flex items-center gap-3 p-4"><BandBadge band={d.m2.band} label={d.m2.type ? `${INTERDEPENDENCE[d.m2.type].label} / ${d.m2.band}` : 'NA'} size="lg" /><span className="text-sm text-slate-700">{d.m2.reason}</span></Card>
    </div>
  )
}

function M3Panel({ c, set }: { c: CaseData; set: (p: Partial<CaseData>) => void }) {
  const { diag: d, pack } = useApp()
  const linked = pack.evidence.filter(e => e.links.some(l => l.caseId === c.id && l.module === 'M3' && l.target === 'cc')).map(e => e.id)
  const ids = [...new Set([...c.m3.evidence, ...linked])]
  return (
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
      <Card className="p-4">
        <div className="mb-2 text-sm font-semibold text-navy">Coordination capacity — behavioural anchors (cumulative)</div>
        <div className="space-y-1">{M3_ANCHORS.map(a => (
          <label key={a.score} className={cx('flex cursor-pointer items-start gap-2 rounded-lg p-2 text-xs ring-1', c.m3.cc === a.score ? 'bg-teal-50 ring-teal' : 'ring-slate-200 hover:bg-slate-50')}><input type="radio" checked={c.m3.cc === a.score} onChange={() => set({ m3: { ...c.m3, cc: a.score } })} className="mt-0.5" /><div><b className="text-navy">{a.score} · {a.label}</b> — {a.text}</div></label>
        ))}</div>
        <div className="mt-3 text-xs font-semibold text-navy">Supporting evidence</div>
        <div className="mt-1"><EvPicker ids={ids} onChange={ev => set({ m3: { ...c.m3, evidence: ev } })} /></div>
        <textarea rows={2} className="mt-2 w-full !text-xs" placeholder="Reviewer rationale — why this anchor and not the next one up" value={c.m3.rationale} onChange={e => set({ m3: { ...c.m3, rationale: e.target.value } })} />
      </Card>
      <Card className="p-4"><M3Gauge cc={d.m3.cc} required={d.m3.required} base={d.m3.base} uplift={d.m3.uplift} /><div className="mt-3 rounded-md bg-navy px-3 py-2 font-mono text-xs text-teal-50">{d.m3.reason}</div><div className="mt-2 flex items-center gap-2 text-xs"><GradeBadge grade={grade(d.m3.evidence, pack).grade} /><span className="text-slate-500">An announcement alone cannot support 4 or 5.</span></div></Card>
    </div>
  )
}

function M4Panel({ c, set }: { c: CaseData; set: (p: Partial<CaseData>) => void }) {
  const { diag: d, pack } = useApp()
  const m = new Map(pack.evidence.map(e => [e.id, e]))
  const up = (i: number, patch: any) => set({ m4: { ...c.m4, cultures: c.m4.cultures.map((x, j) => j === i ? { ...x, ...patch } : x) } })
  return (
    <div className="space-y-3">
      <Callout>Classify each bank on Daft's two axes only when ≥3 independent indicators across ≥2 source types (incl. ≥1 behavioural/structural F source) converge. Strength is scored separately. Either NA → M4 NA; hypotheses stay visible.</Callout>
      <div className="grid gap-4 lg:grid-cols-2">{c.m4.cultures.slice(0, 2).map((cu, i) => {
        const chk = cultureEvidenceCheck(cu.evidence, pack)
        const hints = cu.evidence.map(x => m.get(x)?.rationale?.match(/quadrant hint: (\w+)/)?.[1]).filter(Boolean) as string[]
        const tally = Object.keys(QUADRANTS).map(q => [q, hints.filter(h => h === q).length] as const).filter(([, n]) => n)
        return (
          <Card key={cu.bank} className="p-4">
            <div className="flex items-center justify-between"><div className="font-semibold text-navy">{cu.bank}</div><Pill className={chk.ok ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}>{chk.ok ? 'Protocol met' : 'Protocol not met'}</Pill></div>
            <div className="mt-1 text-[11px] text-slate-500">{chk.reason}</div>
            {tally.length > 0 && <div className="mt-2 flex flex-wrap gap-1 text-[11px]">Cue tally (reviewer aid, not a score): {tally.map(([q, n]) => <Pill key={q}>{q} ×{n}</Pill>)}</div>}
            <label className="mt-3 block text-xs font-semibold text-navy">Culture type</label>
            <select className="mt-1 w-full !text-xs" value={cu.quadrant ?? ''} onChange={e => up(i, { quadrant: (e.target.value || null) as Quadrant | null })}><option value="">NA — not classifiable</option>{(Object.keys(QUADRANTS) as Quadrant[]).map(q => <option key={q} value={q}>{q} ({QUADRANTS[q].focus} + {QUADRANTS[q].structure})</option>)}</select>
            {cu.quadrant && <p className="mt-1 text-[11px] text-slate-600">Test: {QUADRANTS[cu.quadrant].test} <i className="text-amber-700">{QUADRANTS[cu.quadrant].insufficient}</i></p>}
            <label className="mt-3 block text-xs font-semibold text-navy">Culture strength</label>
            <select className="mt-1 w-full !text-xs" value={cu.strength ?? ''} onChange={e => up(i, { strength: e.target.value ? Number(e.target.value) : null })}><option value="">NA</option>{M4_STRENGTH_ANCHORS.map(a => <option key={a.s} value={a.s}>{a.s} · {a.text}</option>)}</select>
            <div className="mt-3 text-xs font-semibold text-navy">Culture evidence</div>
            <div className="mt-1"><EvPicker ids={cu.evidence} onChange={ev => up(i, { evidence: ev })} filter={e => e.links.some((l: any) => l.module === 'M4')} /></div>
          </Card>
        )
      })}</div>
      <Card className="flex items-center gap-3 p-4"><BandBadge band={d.m4.band} label={d.m4.assessable ? `${d.m4.band} · ${d.m4.risk}` : 'NA'} size="lg" /><span className="text-sm text-slate-700">{d.m4.reason}</span></Card>
    </div>
  )
}

function M5Panel() {
  const { diag: d } = useApp()
  return (
    <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
      <Card className="p-4"><div className="mb-2 text-sm font-semibold text-navy">Eleven change indicators — click a cell to link or unlink evidence</div><Heatmap d={d} interactive /></Card>
      <Card className="p-4"><div className="mb-2 text-sm font-semibold text-navy">Status anchors</div>{M5_STATUS_ANCHORS.map(a => <div key={a.k} className="mb-1.5 text-xs"><Pill>{a.k}</Pill> {a.text}</div>)}<div className="mt-3 rounded-md bg-navy px-3 py-2 font-mono text-[11px] text-teal-50">{d.m5.reason}</div></Card>
    </div>
  )
}

export default function Score() {
  const { current: c, updateCase, diag: d, pack, nav } = useApp()
  const [tab, setTab] = useState<'M1' | 'M2' | 'M3' | 'M4' | 'M5'>('M1')
  const set = (p: Partial<CaseData>) => updateCase({ ...c, ...p })
  const dr = differenceVsReadiness(d)
  const f = feasibility(c, pack, d)
  return (
    <div>
      <PageHeader eyebrow={`Step 4 of 4 · Scoring workbench${c.kind === 'library' ? ' · library case' : ''}`} title={`Score ${c.name}`} sub="Retains the original DWO frameworks and rules. Each score shows its anchor, its evidence and the calculation; anything unevidenced stays NA."
        right={<div className="flex flex-col items-end gap-2"><VerdictBadge v={f.verdict} /><Btn onClick={() => nav('report')}>Feasibility report <ArrowRight size={16} /></Btn></div>} />
      <div className="mb-5 grid gap-4 md:grid-cols-2">
        {([['Organizational difference', 'How different the two banks are', dr.difference], ['Integration readiness', 'Whether coordination and change processes can absorb the difference', dr.readiness]] as const).map(([t, s, rows]) => (
          <Card key={t} className="p-4"><div className="font-semibold text-navy">{t}</div><div className="mb-2 text-[11px] text-slate-500">{s}</div>{rows.map(r => <div key={r.k} className="flex items-center justify-between border-t border-slate-100 py-1.5 text-sm"><span className="text-slate-700">{r.k}</span><BandBadge band={r.band} label={r.v} /></div>)}</Card>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-1 rounded-lg bg-white p-1 ring-1 ring-slate-200">{(['M1', 'M2', 'M3', 'M4', 'M5'] as const).map(t => <button key={t} onClick={() => setTab(t)} className={cx('rounded-md px-3 py-1.5 text-sm', tab === t ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-100')}>{t} · {{ M1: 'Structure', M2: 'Interdependence', M3: 'Coordination', M4: 'Culture', M5: 'Change & HR' }[t]}</button>)}</div>
      {tab === 'M1' && <M1Panel c={c} set={set} />}
      {tab === 'M2' && <M2Panel c={c} set={set} />}
      {tab === 'M3' && <M3Panel c={c} set={set} />}
      {tab === 'M4' && <M4Panel c={c} set={set} />}
      {tab === 'M5' && <M5Panel />}
    </div>
  )
}
