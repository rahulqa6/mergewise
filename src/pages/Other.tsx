import { useRef, useState } from 'react'
import { CheckCircle2, Download, FlaskConical, Lock, Play, Plus, Printer, RotateCcw, Upload, XCircle, Trash2, Eye, EyeOff } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Btn, Callout, Card, GradeBadge, PageHeader, Pill, TagChip, cx, EvId } from '../components/ui'
import { computeM1Values, diagnose, grade, moduleCoverage, triggeredOptions } from '../lib/engine'
import { runAll, runV3, type TestResult } from '../lib/stress'
import { OPTIONS, seedPack } from '../data/seed'
import { DIMENSIONS, FRAMEWORKS, GRADES, INTERDEPENDENCE, M3_ANCHORS, M5_INDICATORS, QUADRANTS, RESISTANCE_THRESHOLDS, RUBRIC_VERSION, SOURCE_PACK_VERSION, M2_RULES } from '../lib/rubric'
import type { AILogEntry, CaseData, Dim, Interdependence, Quadrant } from '../lib/types'
import { Heatmap, M3Gauge } from './Dashboard'

// ---------------- Intake ----------------
export function Intake() {
  const { current: c, updateCase, pack, diag } = useApp()
  const set = (patch: Partial<CaseData>) => updateCase({ ...c, ...patch })
  const [act, setAct] = useState({ name: '', type: 'sequential' as Interdependence, stage: 'completed' as 'planned' | 'completed', evidence: '' })
  const evIds = pack.evidence.filter(e => e.links.some(l => l.caseId === c.id)).map(e => e.id)
  return (
    <div>
      <PageHeader eyebrow="Component 1 · Input / evidence intake" title={`Case Intake — ${c.name}`} sub="Define entities, anchor, effective date, deal route and context modifiers. Modifiers change urgency and interpretation, never observed evidence status." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 font-semibold text-navy">Deal profile</div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className="col-span-2">Case name<input className="mt-1 w-full" value={c.name} onChange={e => set({ name: e.target.value })} /></label>
            <label className="col-span-2">Entities (comma-separated)<input className="mt-1 w-full" value={c.entities.join(', ')} onChange={e => { const entities = e.target.value.split(',').map(s => s.trim()).filter(Boolean); set({ entities, m1: { ...c.m1, banks: entities.map(b => c.m1.banks.find(x => x.bank === b) ?? { bank: b, dims: {} }) }, m4: { ...c.m4, cultures: entities.map(b => c.m4.cultures.find(x => x.bank === b) ?? { bank: b, quadrant: null, strength: null, evidence: [] }) } }) }} /></label>
            <label>Anchor / acquirer<input className="mt-1 w-full" value={c.anchor} onChange={e => set({ anchor: e.target.value })} /></label>
            <label>Effective date<input type="date" className="mt-1 w-full" value={c.effectiveDate} onChange={e => set({ effectiveDate: e.target.value })} /></label>
            <label className="col-span-2">Deal route<select className="mt-1 w-full" value={c.route} onChange={e => set({ route: e.target.value })}>{['Government-led PSB amalgamation', 'Voluntary private-bank merger', 'Voluntary private merger', 'RBI-directed rescue merger', 'Group NBFC / HFC absorption'].map(r => <option key={r}>{r}</option>)}</select></label>
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between"><div className="font-semibold text-navy">Context modifiers (Layer 2)</div><Pill>3-entity modifier: {c.entities.length >= 3 ? '+1 required capacity' : 'not applied'}</Pill></div>
          <div className="grid gap-3 text-sm">
            {(Object.keys(c.modifiers) as (keyof CaseData['modifiers'])[]).map(k => (
              <label key={k} className="capitalize">{k.replace(/([A-Z])/g, ' $1')}<input className="mt-1 w-full" value={c.modifiers[k]} onChange={e => set({ modifiers: { ...c.modifiers, [k]: e.target.value } })} /></label>
            ))}
          </div>
          <p className="mt-3 text-[11px] text-slate-500">e.g. a PCA status raises urgency and the need for a credible transition plan; it is not evidence that change execution was effective or ineffective.</p>
        </Card>
        <Card className="p-5">
          <div className="mb-3 font-semibold text-navy">M2 · Integration activities</div>
          <div className="space-y-2">{c.m2.activities.map(a => (
            <div key={a.id} className="flex items-start gap-2 rounded-lg bg-slate-50 p-2 text-xs ring-1 ring-slate-200">
              <select value={a.type} onChange={e => set({ m2: { ...c.m2, activities: c.m2.activities.map(x => x.id === a.id ? { ...x, type: e.target.value as Interdependence } : x) } })}>{Object.keys(INTERDEPENDENCE).map(t => <option key={t}>{t}</option>)}</select>
              <div className="flex-1"><div className="text-navy">{a.name}</div><div className="mt-1 flex gap-1">{a.evidence.map(i => <EvId key={i} id={i} />)} <i className="text-slate-400">{a.stage}</i></div></div>
              <button onClick={() => set({ m2: { ...c.m2, activities: c.m2.activities.filter(x => x.id !== a.id) } })} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
          ))}</div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-sm">
            <input className="col-span-2" placeholder="Activity (e.g. CBS migration of target branches)" value={act.name} onChange={e => setAct({ ...act, name: e.target.value })} />
            <select value={act.type} onChange={e => setAct({ ...act, type: e.target.value as Interdependence })}>{Object.keys(INTERDEPENDENCE).map(t => <option key={t}>{t}</option>)}</select>
            <select value={act.stage} onChange={e => setAct({ ...act, stage: e.target.value as any })}><option>completed</option><option>planned</option></select>
            <input className="col-span-2" placeholder={`Evidence IDs (e.g. ${evIds.slice(0, 2).join(', ') || 'U1'})`} value={act.evidence} onChange={e => setAct({ ...act, evidence: e.target.value })} />
          </div>
          <Btn variant="outline" className="mt-2" onClick={() => { if (!act.name) return; set({ m2: { ...c.m2, activities: [...c.m2.activities, { id: 'a' + (c.m2.activities.length + 1) + Date.now().toString(36).slice(-3), name: act.name, type: act.type, stage: act.stage, evidence: act.evidence.split(',').map(s => s.trim()).filter(Boolean) }] } }); setAct({ ...act, name: '', evidence: '' }) }}><Plus size={14} />Add activity</Btn>
          <ul className="mt-3 list-disc pl-5 text-[11px] text-slate-500">{M2_RULES.map(r => <li key={r}>{r}</li>)}</ul>
        </Card>
        <Card className="p-5">
          <div className="mb-3 font-semibold text-navy">M3 · Reviewer anchor selection</div>
          <div className="space-y-1">{M3_ANCHORS.map(a => (
            <label key={a.score} className={cx('flex cursor-pointer items-start gap-2 rounded-lg p-2 text-xs ring-1', c.m3.cc === a.score ? 'bg-teal-50 ring-teal' : 'ring-slate-200 hover:bg-slate-50')}>
              <input type="radio" checked={c.m3.cc === a.score} onChange={() => set({ m3: { ...c.m3, cc: a.score } })} className="mt-0.5" /><div><b className="text-navy">{a.score} · {a.label}</b> — {a.text}</div>
            </label>
          ))}</div>
          <label className="mt-3 block text-sm">Supporting evidence IDs<input className="mt-1 w-full" value={c.m3.evidence.join(', ')} onChange={e => set({ m3: { ...c.m3, evidence: e.target.value.split(',').map(s => s.trim()).filter(Boolean) } })} /></label>
          <label className="mt-2 block text-sm">Rationale<textarea rows={3} className="mt-1 w-full" value={c.m3.rationale} onChange={e => set({ m3: { ...c.m3, rationale: e.target.value } })} /></label>
          <div className="mt-3"><M3Gauge cc={diag.m3.cc} required={diag.m3.required} base={diag.m3.base} uplift={diag.m3.uplift} /></div>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 font-semibold text-navy">M1 · Structural dimensions per legacy bank (1–5, leave blank if not evidenced)</div>
          <p className="mb-2 text-xs text-amber-700">Scores only count once evidence is attached — use the Scoring Workbench to link evidence to each dimension.</p>
          <div className="overflow-x-auto"><table className="tbl w-full"><thead><tr><th>Bank</th>{DIMENSIONS.map(d => <th key={d.key}>{d.label}</th>)}</tr></thead>
            <tbody>{c.m1.banks.map((b, bi) => (
              <tr key={b.bank}><td className="font-medium text-navy">{b.bank}</td>{DIMENSIONS.map(d => (
                <td key={d.key}><select value={b.dims[d.key] ?? ''} onChange={e => { const v = e.target.value ? Number(e.target.value) : null; set({ m1: { ...c.m1, banks: c.m1.banks.map((x, i) => i === bi ? { ...x, dims: { ...x.dims, [d.key]: v } } : x) } }) }}><option value="">NA</option>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></td>
              ))}</tr>
            ))}</tbody></table></div>
          <p className="mt-2 text-xs text-slate-600"><b>Result:</b> {diag.m1.reason} Distance compares the first two listed banks (anchor vs primary target).</p>
        </Card>
        <Card className="p-5 lg:col-span-2">
          <div className="mb-3 font-semibold text-navy">M4 · Culture classification per bank</div>
          <div className="grid gap-3 md:grid-cols-3">{c.m4.cultures.map((cu, ci) => (
            <div key={cu.bank} className="rounded-lg bg-slate-50 p-3 text-sm ring-1 ring-slate-200">
              <div className="font-medium text-navy">{cu.bank}</div>
              <select className="mt-2 w-full" value={cu.quadrant ?? ''} onChange={e => set({ m4: { ...c.m4, cultures: c.m4.cultures.map((x, i) => i === ci ? { ...x, quadrant: (e.target.value || null) as Quadrant | null } : x) } })}><option value="">Quadrant: NA</option>{Object.keys(QUADRANTS).map(q => <option key={q}>{q}</option>)}</select>
              <select className="mt-2 w-full" value={cu.strength ?? ''} onChange={e => set({ m4: { ...c.m4, cultures: c.m4.cultures.map((x, i) => i === ci ? { ...x, strength: e.target.value ? Number(e.target.value) : null } : x) } })}><option value="">Strength: NA</option>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select>
              <input className="mt-2 w-full" placeholder="Evidence IDs (≥3, ≥2 source types)" value={cu.evidence.join(', ')} onChange={e => set({ m4: { ...c.m4, cultures: c.m4.cultures.map((x, i) => i === ci ? { ...x, evidence: e.target.value.split(',').map(s => s.trim()).filter(Boolean) } : x) } })} />
            </div>
          ))}</div>
          <p className="mt-2 text-xs text-slate-600"><b>Result:</b> {diag.m4.reason}</p>
        </Card>
      </div>
    </div>
  )
}

// ---------------- Recommendations ----------------
export function Recommendations() {
  const { current: c, diag: d } = useApp()
  const trig = triggeredOptions(c, d)
  return (
    <div>
      <PageHeader eyebrow="Component 5 · Recommendations" title={`Design options — ${c.name}`} sub="Analytical alternatives with benefits, risks and trade-offs — not proven interventions. Selection depends on the diagnosed risk and on assumptions the IMO must verify." />
      <Callout tone="warn">Conditional — investigate if corroborated. These options follow from flags and hypotheses, not from completed risk ratings (M1, M4, M5 are NA).</Callout>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[...OPTIONS].sort((a, b) => Number(!!trig.find(t => t.id === b.id)) - Number(!!trig.find(t => t.id === a.id))).map(o => {
          const t = trig.find(x => x.id === o.id)
          return (
            <Card key={o.id} className={cx('flex flex-col p-5', t && (t.primary ? 'ring-2 ring-teal' : 'ring-2 ring-teal/40'))}>
              <div className="flex items-start justify-between"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy font-serif font-bold text-white">{o.id}</span><span className="font-semibold text-navy">{o.name}</span></div>{t && <Pill className="bg-teal-50 text-teal-700">{t.primary ? 'Triggered' : 'Also consider'}</Pill>}</div>
              <p className="mt-3 text-sm text-slate-700">{o.problem}</p>
              <div className="mt-3 space-y-1.5 text-xs"><div className="rounded-md bg-green-50 px-2 py-1.5 text-green-800"><b>Benefit:</b> {o.benefit}</div><div className="rounded-md bg-red-50 px-2 py-1.5 text-red-800"><b>Trade-off / risk:</b> {o.tradeoff}</div><div className="rounded-md bg-slate-50 px-2 py-1.5 text-slate-700"><b>Choose when:</b> {o.when}</div></div>
              {t && <div className="mt-auto pt-3 text-[11px] text-teal-700">Linked: {t.why}</div>}
            </Card>
          )
        })}
      </div>
    </div>
  )
}

// ---------------- Stress Lab ----------------
export function StressLab() {
  const { pack } = useApp()
  const [res, setRes] = useState<TestResult[] | null>(null)
  const [at, setAt] = useState('')
  const go = () => {
    const live = runAll(pack).filter(t => t.id === 'AT-01' || t.id === 'AT-02' || t.id === 'AT-07').map(t => ({ ...t, id: t.id + ' (live)', name: t.name + ' — your current pack' }))
    setRes([...runAll(seedPack()), ...runV3(), ...live]); setAt(new Date().toLocaleString())
  }
  const pass = res?.filter(r => r.pass).length ?? 0
  return (
    <div>
      <PageHeader eyebrow="Requirement G · Stress testing" title="Stress-Test Lab" sub="Feed incomplete, contradictory, weak or unapproved evidence. Each scenario mutates a copy of the pack — the tool must flag uncertainty rather than invent an answer."
        right={<Btn onClick={go}><Play size={16} />Run all tests</Btn>} />
      {!res && <Card className="flex flex-col items-center p-12 text-center"><FlaskConical size={36} className="text-teal" /><p className="mt-3 max-w-md text-sm text-slate-600">Runs the 7 original stress scenarios and AT-01/02/07/08 on the frozen reference pack (so local edits cannot break them), six v3 tests (verdict rules, evidence-backed M1, upload→verify gate, simulator isolation, resistance thresholds) and integrity checks on your live pack.</p><Btn className="mt-4" onClick={go}><Play size={16} />Run all tests</Btn></Card>}
      {res && (
        <>
          <Card className="mb-4 flex flex-wrap items-center justify-between gap-2 p-4"><div className="flex items-center gap-3">{pass === res.length ? <CheckCircle2 className="text-green-600" /> : <XCircle className="text-red-600" />}<span className="font-semibold text-navy">{pass}/{res.length} passed</span></div><div className="flex items-center gap-3"><span className="text-xs text-slate-500">Run at {at} · rubric {RUBRIC_VERSION}</span><Btn variant="outline" onClick={() => dl('mergewise-test-results.csv', csv([['id', 'name', 'scenario', 'expected', 'before', 'after', 'result', 'run_at', 'rubric'], ...res.map(r => [r.id, r.name, r.scenario, r.expected, r.before, r.after, r.pass ? 'PASS' : 'FAIL', at, RUBRIC_VERSION])]), 'text/csv')}><Download size={14} />Export CSV</Btn></div></Card>
          <div className="space-y-3">{res.map(r => (
            <Card key={r.id} className="grid gap-3 p-4 md:grid-cols-[150px_1fr_1fr_90px]">
              <div><div className="font-mono text-xs font-bold text-teal-700">{r.id}</div><div className="font-semibold text-navy">{r.name}</div></div>
              <div className="text-xs"><div className="text-slate-500">Scenario</div><div className="text-slate-700">{r.scenario}</div><div className="mt-1 text-slate-500">Expected</div><div className="text-slate-700">{r.expected}</div></div>
              <div className="text-xs"><div className="text-slate-500">Before</div><div className="font-mono text-slate-700">{r.before}</div><div className="mt-1 text-slate-500">After</div><div className="font-mono text-slate-700">{r.after}</div></div>
              <div className="flex items-center justify-end">{r.pass ? <span className="rounded-md bg-green-50 px-2 py-1 text-xs font-bold text-green-700 ring-1 ring-green-200">PASS</span> : <span className="rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-700 ring-1 ring-red-200">FAIL</span>}</div>
            </Card>
          ))}</div>
          <p className="mt-4 text-xs text-slate-500">Inter-rater agreement (raw agreement, Cohen's kappa): <b>Pending — no independent score sheets.</b> Thresholds for M1 comparability and M5 resistance are provisional, pending faculty validation.</p>
        </>
      )}
    </div>
  )
}

// ---------------- Limitations ----------------
export function Limitations() {
  const { current: c } = useApp()
  return (
    <div>
      <PageHeader eyebrow="Requirement F · Human-judgment layer" title="What secondary data cannot tell you" sub="Human review is mandatory. Only accepted evidence enters scoring; the final score is deterministic under the approved rubric." />
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-5"><div className="mb-2 font-semibold text-navy">Cannot be diagnosed from public sources</div><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          <li>Underlying cultural assumptions, informal power networks and actual approval behaviour.</li>
          <li>The full employee experience — company sources overstate progress; union sources can be selective.</li>
          <li>Causal effect of integration quality on financial performance (macro, asset quality, capital and regulation intervene).</li>
          <li>Statistical validity of thresholds — the three PSB cases share ownership, pay regime and legal route.</li>
          <li>Organization-wide culture quadrant — NA is often the most defensible output.</li>
        </ul></Card>
        <Card className="p-5"><div className="mb-2 font-semibold text-navy">What the IMO must collect internally</div><ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          <li>Pre-merger organization charts, grade/layer maps and lending delegation matrices for every legacy bank (M1).</li>
          <li>Activity-level migration plans showing direction and any mutual process redesign (M2).</li>
          <li>Committee membership, decision rights, meeting cadence and issue-closure logs (M3).</li>
          <li>Segmented pulse surveys, HR policies and multi-source behavioural evidence (M4).</li>
          <li>Grievance logs, attrition attributable to integration, system migration metrics and incident data (M5).</li>
        </ul></Card>
        <Card className="p-5 md:col-span-2"><div className="mb-2 font-semibold text-navy">Open questions for {c.name}</div><div className="grid gap-2 md:grid-cols-2">{c.gaps.map(g => <div key={g} className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">Evidence needed: {g}</div>)}</div></Card>
        <Card className="p-5 md:col-span-2"><div className="mb-2 font-semibold text-navy">AI boundaries</div><p className="text-sm text-slate-700">AI may assist with candidate extraction, classification suggestions and narrative drafting. A reviewer must verify the original source, exact excerpt, date, attribution, F/C/T/I tag, indicator mapping and decision rule. Every AI suggestion carries a status — Proposed, Accepted, Modified, Rejected or Needs Review — and only Accepted or Modified-and-approved records feed the score. AI cannot alter thresholds, resolve contradictions invisibly or approve its own output.</p></Card>
      </div>
    </div>
  )
}

// ---------------- Methodology ----------------
export function Methodology() {
  const [a, setA] = useState<Partial<Record<Dim, number | null>>>({ formalization: 4, hierarchy: 5, centralization: 4, complexity: 3 })
  const [b, setB] = useState<Partial<Record<Dim, number | null>>>({ formalization: 3, hierarchy: 3, centralization: 3, complexity: 3 })
  const r = computeM1Values(a, b)
  return (
    <div>
      <PageHeader eyebrow="Layer 1 · Universal Core (read-only)" title="Methodology & decision rules" sub={<>Five course frameworks across four course classes become five modules. Verify every framework against the prescribed Daft &amp; Uppal edition — page mapping pending confirmation.</>} right={<Pill className="bg-navy text-white"><Lock size={12} />Rubric {RUBRIC_VERSION}</Pill>} />
      <div className="space-y-5">
        <Card className="overflow-x-auto"><table className="tbl w-full"><thead><tr><th>Module</th><th>Course class</th><th>Framework / lens</th></tr></thead><tbody>{FRAMEWORKS.map(f => <tr key={f.module}><td className="font-semibold text-navy">{f.module} · {f.name}</td><td>{f.klass}</td><td className="text-slate-600">{f.lens}</td></tr>)}</tbody></table></Card>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5"><div className="mb-2 font-semibold text-navy">Evidence classes & confidence</div>
            <div className="space-y-1.5 text-xs">{GRADES.map(g => <div key={g.g} className="flex gap-2"><GradeBadge grade={g.g as any} /><span className="text-slate-700">{g.rule}</span></div>)}</div>
            <p className="mt-3 text-xs text-slate-500">Coverage = assessable indicators ÷ total indicators; Unknown stays in the denominator. Coverage describes observability, not performance.</p></Card>
          <Card className="p-5"><div className="mb-2 font-semibold text-navy">Aggregation (non-compensatory)</div><ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
            <li>No weighted average. Structural, cultural and execution lenses are reported separately.</li>
            <li>Structural lens = M1 band, raised one band if M3 gap ≥1 and M2 is Medium/High — only when M1 is assessable.</li>
            <li>Cultural lens = M4 rule; Execution lens = M5 rule.</li>
            <li>Overall = highest assessable lens. NA is never Low. Missing lenses → Provisional.</li>
          </ul></Card>
        </div>
        <Card className="overflow-x-auto"><div className="px-5 pt-4 font-semibold text-navy">M1 anchors</div><table className="tbl w-full"><thead><tr><th>Dimension</th><th>1</th><th>3</th><th>5</th><th>Evidence required</th></tr></thead><tbody>{DIMENSIONS.map(d => <tr key={d.key}><td className="font-medium text-navy">{d.label}</td><td className="text-xs">{d.a1}</td><td className="text-xs">{d.a3}</td><td className="text-xs">{d.a5}</td><td className="text-xs text-slate-500">{d.evidence}</td></tr>)}</tbody></table></Card>
        <Card className="p-5"><div className="mb-1 flex items-center justify-between"><div className="font-semibold text-navy">M1 sandbox — try the ≥4-dimension rule</div><Pill>Sandbox · not saved to any case</Pill></div>
          <div className="overflow-x-auto"><table className="tbl w-full"><thead><tr><th>Bank</th>{DIMENSIONS.map(d => <th key={d.key}>{d.label}</th>)}</tr></thead><tbody>{([['Bank A', a, setA], ['Bank B', b, setB]] as const).map(([n, v, s]) => <tr key={n}><td className="font-medium">{n}</td>{DIMENSIONS.map(d => <td key={d.key}><select value={v[d.key] ?? ''} onChange={e => s({ ...v, [d.key]: e.target.value ? Number(e.target.value) : null })}><option value="">NA</option>{[1, 2, 3, 4, 5].map(x => <option key={x}>{x}</option>)}</select></td>)}</tr>)}</tbody></table></div>
          <div className="mt-3 flex items-center gap-3"><BandBadge band={r.band} label={r.assessable ? `${r.band} · ${r.distance?.toFixed(2)}` : 'NA'} size="lg" /><span className="text-sm text-slate-700">{r.reason}</span></div></Card>
        <div className="grid gap-5 lg:grid-cols-2">
          <Card className="p-5"><div className="mb-2 font-semibold text-navy">M2 · Thompson interdependence</div>{Object.entries(INTERDEPENDENCE).map(([k, v]) => <div key={k} className="mb-2 text-xs"><b className="text-navy">{v.label} / {v.band}</b> (required CC {v.required}) — {v.test} <i className="text-slate-500">e.g. {v.example}</i></div>)}</Card>
          <Card className="p-5"><div className="mb-2 font-semibold text-navy">M3 · Coordination quality anchors</div>{M3_ANCHORS.map(x => <div key={x.score} className="mb-1.5 text-xs"><b className="text-navy">{x.score} {x.label}</b> — {x.text}</div>)}</Card>
          <Card className="p-5"><div className="mb-2 font-semibold text-navy">M4 · Daft culture types</div>{Object.entries(QUADRANTS).map(([k, v]) => <div key={k} className="mb-1.5 text-xs"><b className="text-navy">{k}</b> ({v.focus} + {v.structure}) — {v.test} <i className="text-amber-700">{v.insufficient}</i></div>)}<p className="mt-2 text-[11px] text-slate-500">Gelfand tight–loose is a supplementary lens; any mapping onto Daft quadrants is labelled inference and cannot set the M4 score.</p></Card>
          <Card className="p-5"><div className="mb-2 font-semibold text-navy">M5 · Eleven indicators & resistance thresholds</div><ol className="list-decimal space-y-0.5 pl-5 text-xs">{M5_INDICATORS.map(i => <li key={i.n}><b className="text-navy">{i.name}</b> — {i.need}</li>)}</ol><div className="mt-2 space-y-1">{RESISTANCE_THRESHOLDS.map(t => <div key={t.level} className="text-xs"><Pill>{t.level}</Pill> {t.text}</div>)}</div><p className="mt-2 text-[11px] text-amber-700">Thresholds provisional — pending faculty validation.</p></Card>
        </div>
      </div>
    </div>
  )
}

// ---------------- AI Use Log ----------------
const csv = (rows: string[][]) => rows.map(r => r.map(x => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
const dl = (name: string, data: string, type: string) => { const u = URL.createObjectURL(new Blob([data], { type })); const a = document.createElement('a'); a.href = u; a.download = name; a.click(); URL.revokeObjectURL(u) }

export function AILog() {
  const { pack, setPack } = useApp()
  const blank: AILogEntry = { id: '', date: new Date().toISOString().slice(0, 10), member: '', tool: '', purpose: '', contribution: '', disposition: 'Accepted', verification: '' }
  const [e, setE] = useState<AILogEntry>(blank)
  const cols: (keyof AILogEntry)[] = ['date', 'member', 'tool', 'purpose', 'contribution', 'disposition', 'verification']
  return (
    <div>
      <PageHeader eyebrow="Required · AI Use Log" title="AI Use Log" sub="Tools used, important prompts, what was accepted, modified or rejected, and why. Log only what actually happened — never backfill guessed prompts."
        right={<Btn variant="outline" onClick={() => dl('mergewise-ai-use-log.csv', csv([cols as string[], ...pack.aiLog.map(r => cols.map(c => r[c]))]), 'text/csv')}><Download size={16} />Export CSV</Btn>} />
      <Card className="overflow-x-auto"><table className="tbl w-full"><thead><tr>{cols.map(c => <th key={c}>{c}</th>)}<th /></tr></thead><tbody>{pack.aiLog.map(r => (
        <tr key={r.id}>{cols.map(c => <td key={c} className={cx('text-xs', c === 'tool' && 'font-semibold text-navy')}>{r[c]}</td>)}<td><button onClick={() => setPack({ ...pack, aiLog: pack.aiLog.filter(x => x.id !== r.id) })} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button></td></tr>
      ))}</tbody></table></Card>
      <Card className="mt-4 p-5"><div className="mb-3 font-semibold text-navy">Add entry</div>
        <div className="grid gap-2 md:grid-cols-3">{cols.map(c => c === 'disposition' ? <select key={c} value={e.disposition} onChange={x => setE({ ...e, disposition: x.target.value })}>{['Accepted', 'Modified', 'Rejected', 'Accepted with edits'].map(o => <option key={o}>{o}</option>)}</select> : <input key={c} placeholder={c} value={e[c]} onChange={x => setE({ ...e, [c]: x.target.value })} />)}</div>
        <Btn className="mt-3" onClick={() => { if (!e.tool) return; setPack({ ...pack, aiLog: [...pack.aiLog, { ...e, id: 'L' + Date.now().toString(36) }] }); setE(blank) }}><Plus size={14} />Add to log</Btn></Card>
    </div>
  )
}

// ---------------- Export ----------------
export function ExportPage() {
  const { pack, setPack, reset } = useApp()
  const f = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState(true)
  const m = new Map(pack.evidence.map(e => [e.id, e]))
  return (
    <div>
      <div className="no-print">
        <PageHeader eyebrow="Component 6 · Export" title="Export & case packs" sub="The export keeps scores, NA, confidence, coverage, evidence IDs, options and unresolved items, stamped with rubric and source-pack versions."
          right={<div className="flex flex-wrap gap-2"><Btn onClick={() => window.print()}><Printer size={16} />Print / Save PDF</Btn><Btn variant="outline" onClick={() => dl(`mergewise-pack-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(pack, null, 2), 'application/json')}><Download size={16} />Download JSON pack</Btn><Btn variant="outline" onClick={() => f.current?.click()}><Upload size={16} />Load pack</Btn><Btn variant="danger" onClick={reset}><RotateCcw size={16} />Reset to seed</Btn></div>} />
        <input ref={f} type="file" accept="application/json" className="hidden" onChange={async e => { const file = e.target.files?.[0]; if (!file) return; try { const p = JSON.parse(await file.text()); if (p.cases && p.evidence) setPack(p) } catch { alert('Invalid pack file') } }} />
        <Btn variant="ghost" className="mb-3" onClick={() => setPreview(!preview)}>{preview ? <EyeOff size={16} /> : <Eye size={16} />}{preview ? 'Hide' : 'Show'} report preview</Btn>
      </div>
      {preview && (
        <div className="space-y-6 rounded-xl bg-white p-8 shadow-card ring-1 ring-slate-200 print:shadow-none print:ring-0">
          <div className="border-b border-slate-200 pb-4">
            <div className="font-serif text-2xl font-semibold text-navy">MERGEWISE — Diagnostic Report</div>
            <div className="mt-1 text-xs text-slate-500">Rubric {RUBRIC_VERSION} · Source pack {SOURCE_PACK_VERSION} · Generated {new Date().toLocaleString()} · IIM Lucknow DWO, Section E Group 10</div>
          </div>
          {pack.cases.map((c, i) => {
            const d = diagnose(c, pack); const cov = moduleCoverage(d); const t = triggeredOptions(c, d)
            return (
              <section key={c.id} className={cx(i > 0 && 'print-break', 'space-y-3')}>
                <div className="flex items-center justify-between"><h2 className="font-serif text-xl font-semibold text-navy">{c.name}{c.comparator && ' (comparator candidate)'}</h2><BandBadge band={d.overall} label={d.overallLabel} /></div>
                <p className="text-sm text-slate-700">{c.dealDiagnostic}</p>
                <table className="tbl w-full ring-1 ring-slate-200"><thead className="bg-slate-50"><tr><th>Module</th><th>Result</th><th>Confidence</th><th>Coverage</th><th>Rule output</th></tr></thead><tbody>
                  <tr><td>M1</td><td><BandBadge band={d.m1.band} />{d.m1.flag && ' + hierarchy flag'}</td><td><GradeBadge grade={grade(c.m1.hierarchyFlag?.evidence ?? [], pack).grade} /></td><td>{Math.round(cov.M1 * 100)}%</td><td className="text-xs">{d.m1.reason}</td></tr>
                  <tr><td>M2</td><td>{d.m2.type ? `${d.m2.type} / ${d.m2.band}` : 'NA'}</td><td><GradeBadge grade={grade(d.m2.evidence, pack).grade} /></td><td>{Math.round(cov.M2 * 100)}%</td><td className="text-xs">{d.m2.reason} [{d.m2.evidence.join(', ')}]</td></tr>
                  <tr><td>M3</td><td>CC {d.m3.cc ?? 'NA'} · req {d.m3.required ?? 'NA'} · gap {d.m3.gap ?? 'NA'}</td><td><GradeBadge grade={grade(d.m3.evidence, pack).grade} /></td><td>{Math.round(cov.M3 * 100)}%</td><td className="text-xs">{d.m3.reason} [{d.m3.evidence.join(', ')}]</td></tr>
                  <tr><td>M4</td><td><BandBadge band={d.m4.band} /></td><td>—</td><td>{Math.round(cov.M4 * 100)}%</td><td className="text-xs">{d.m4.reason}</td></tr>
                  <tr><td>M5</td><td><BandBadge band={d.m5.band} /> {d.m5.assessableCount}/11</td><td>—</td><td>{Math.round(cov.M5 * 100)}%</td><td className="text-xs">{d.m5.reason}</td></tr>
                </tbody></table>
                <div className="no-print-inside"><Heatmap d={d} /></div>
                {c.hypotheses.map(h => <div key={h.text} className="text-xs text-amber-800">Hypothesis (grade {h.grade}): {h.text} — {h.evidence.join(', ')}</div>)}
                <div className="text-xs"><b>Options (conditional):</b> {t.map(x => `${x.id} ${OPTIONS.find(o => o.id === x.id)?.name}`).join(' · ') || '—'}</div>
                <div className="text-xs"><b>Unresolved / evidence needed:</b> {c.gaps.join('; ')}</div>
              </section>
            )
          })}
          <section className="print-break"><h2 className="mb-2 font-serif text-xl font-semibold text-navy">Evidence register</h2>
            <table className="tbl w-full text-xs ring-1 ring-slate-200"><thead className="bg-slate-50"><tr><th>ID</th><th>Tag</th><th>Source</th><th>Evidence</th><th>Status</th></tr></thead><tbody>{[...m.values()].map(e => <tr key={e.id}><td className="font-mono">{e.id}</td><td><TagChip tag={e.tag} /></td><td>{e.publisher}, {e.date}</td><td>{e.title} — {e.summary}{!e.accessible && ' [inaccessible]'}{e.weak && ' [weak]'}</td><td>{e.reviewStatus}</td></tr>)}</tbody></table></section>
        </div>
      )}
    </div>
  )
}
