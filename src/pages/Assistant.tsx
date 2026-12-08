import { useEffect, useState } from 'react'
import { Check, Loader2, Pencil, Sparkles, X, Cpu } from 'lucide-react'
import { useApp } from '../store'
import { Btn, Callout, Card, PageHeader, Pill, TagChip } from '../components/ui'
import type { Evidence, Module, Tag } from '../lib/types'
import { EvidenceEditor } from './Evidence'
import { diagnose } from '../lib/engine'

interface Proposal { excerpt: string; entity: string; tag: Tag; module: Module; target: string; direction: any; rationale: string }

const SAMPLE = `The merged bank has constituted 30 committees to monitor the integration process, including an HR committee that will map employees from both banks. Union leaders said they would hold a one-day protest outside the head office. The bank's management said all branches will be migrated to the anchor bank's core banking platform by March. Employees from the smaller bank said they felt their identity was being erased.`

/** Deterministic, non-AI fallback: keyword rules over sentences. Clearly labelled. */
function heuristic(text: string, entity: string): Proposal[] {
  const rules: { re: RegExp; module: Module; target: string; direction: string; why: string; tag: Tag }[] = [
    { re: /committee|task force|functional team|steering|integration office|IMO/i, module: 'M3', target: 'cc', direction: 'context', why: 'Mentions a coordination mechanism — quality (authority, cadence, use) still needs evidence.', tag: 'C' },
    { re: /migrat|core banking|CBS|platform|IT integration|cut-?over/i, module: 'M2', target: 'a1', direction: 'context', why: 'Describes a migration activity — candidate sequential interdependence.', tag: 'C' },
    { re: /protest|strike|union|agitation|litigation|court/i, module: 'M5', target: '11', direction: 'signal', why: 'Resistance event — duration, scale and impact must be verified against thresholds.', tag: 'T' },
    { re: /train|town hall|FAQ|communicat/i, module: 'M5', target: '8', direction: 'positive', why: 'Communication/training activity — check reach and uptake.', tag: 'C' },
    { re: /survey|feedback|grievance|helpdesk|redressal/i, module: 'M5', target: '10', direction: 'partial', why: 'Feedback channel — closure evidence needed.', tag: 'C' },
    { re: /identity|culture|heritage|erased|legacy/i, module: 'M4', target: 'culture', direction: 'context', why: 'Culture/identity signal — single sources cannot classify culture.', tag: 'T' },
    { re: /grade|post|hierarch|layer|delegation|approval/i, module: 'M1', target: 'structure', direction: 'context', why: 'Structural signal — needs comparable bank-level data.', tag: 'C' },
  ]
  const sentences = text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean)
  const out: Proposal[] = []
  sentences.forEach(s => { const r = rules.find(x => x.re.test(s)); if (r) out.push({ excerpt: s, entity, tag: r.tag, module: r.module, target: r.target, direction: r.direction, rationale: r.why }) })
  return out
}

export default function Assistant() {
  const { current, pack, upsertEvidence, nav } = useApp()
  const [text, setText] = useState(''); const [meta, setMeta] = useState({ publisher: '', date: '', title: '', url: '' })
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [ai, setAi] = useState<boolean | null>(null)
  const [props, setProps] = useState<Proposal[]>([]); const [mode, setMode] = useState<'ai' | 'heuristic' | null>(null)
  const [edit, setEdit] = useState<Evidence | null>(null)
  useEffect(() => { fetch('/api/ai').then(r => r.ok ? r.json() : { available: false }).then(d => setAi(!!d.available)).catch(() => setAi(false)) }, [])
  const before = diagnose(current, pack)
  const proposed = pack.evidence.filter(e => e.origin === 'ai' && e.links.some(l => l.caseId === current.id))

  const run = async (useAi: boolean) => {
    setErr(''); setProps([])
    if (!text.trim()) { setErr('Paste some source text first.'); return }
    if (!useAi) { setProps(heuristic(text, current.anchor)); setMode('heuristic'); return }
    setBusy(true)
    try {
      const r = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, context: `${current.name}; entities ${current.entities.join(', ')}` }) })
      const d = await r.json()
      if (!r.ok) { setErr(d.error || 'AI unavailable'); setProps(heuristic(text, current.anchor)); setMode('heuristic') }
      else { setProps((d.items as Proposal[]).filter(p => text.includes(p.excerpt))); setMode('ai'); if (d.rejected) setErr(`${d.rejected} AI item(s) rejected: excerpt not found verbatim in the pasted text.`) }
    } catch { setErr('AI request failed — showing heuristic proposals instead.'); setProps(heuristic(text, current.anchor)); setMode('heuristic') }
    setBusy(false)
  }
  const stage = (p: Proposal, i: number) => {
    const id = `AI-${Date.now().toString(36).slice(-4).toUpperCase()}${i}`
    const e: Evidence = { id, tag: p.tag, publisher: meta.publisher || 'Pasted source', date: meta.date, title: meta.title || p.excerpt.slice(0, 70), summary: p.rationale, excerpt: p.excerpt, entity: p.entity || current.anchor, phase: '0–12m', url: meta.url, accessible: true, excerptVerified: true, reviewStatus: 'Proposed', origin: 'ai', reviewer: '', rationale: `${mode === 'ai' ? 'AI' : 'Heuristic'} suggestion: ${p.rationale}`, links: [{ caseId: current.id, module: p.module, target: p.target, direction: p.direction }] }
    upsertEvidence(e); setProps(props.filter((_, j) => j !== i))
  }
  return (
    <div>
      <PageHeader eyebrow="Component 2 · Evidence extraction" title="AI Evidence Assistant" sub={<>AI proposes, humans decide. Suggestions land as <b>Proposed</b> and cannot touch a score until a reviewer accepts or modifies them. The AI never sets scores or thresholds.</>}
        right={<Pill className={ai ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-600'}>{ai === null ? 'Checking AI…' : ai ? 'AI online' : 'AI offline — Demo Mode'}</Pill>} />
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <Card className="p-5">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <input placeholder="Publisher" value={meta.publisher} onChange={e => setMeta({ ...meta, publisher: e.target.value })} />
            <input type="date" value={meta.date} onChange={e => setMeta({ ...meta, date: e.target.value })} />
            <input className="col-span-2" placeholder="Article title" value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} />
            <input className="col-span-2" placeholder="URL" value={meta.url} onChange={e => setMeta({ ...meta, url: e.target.value })} />
          </div>
          <textarea rows={10} className="mt-3 w-full" placeholder="Paste article text or an excerpt (secondary/public sources only)…" value={text} onChange={e => setText(e.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn onClick={() => run(true)} disabled={busy || ai === false}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}Propose with AI</Btn>
            <Btn variant="outline" onClick={() => run(false)}><Cpu size={16} />Heuristic (no AI)</Btn>
            <Btn variant="ghost" onClick={() => setText(SAMPLE)}>Load sample text</Btn>
          </div>
          {err && <div className="mt-3"><Callout tone="warn">{err}</Callout></div>}
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-600 ring-1 ring-slate-200"><b>System instruction to the model:</b> extract candidate evidence ONLY from the text provided; quote verbatim; never invent facts, sources, dates or URLs; never assign final scores; mark interpretations as Inference (I); return an empty list if nothing is relevant. Every excerpt is re-checked verbatim against your pasted text before it is shown.</div>
        </Card>
        <div className="space-y-3">
          {props.length > 0 && <div className="text-sm font-semibold text-navy">{props.length} candidate(s) · {mode === 'ai' ? 'AI' : 'heuristic rules'}</div>}
          {props.map((p, i) => (
            <Card key={i} className="p-4">
              <div className="flex flex-wrap items-center gap-2"><Pill className="bg-violet-100 text-violet-700">{mode === 'ai' ? 'AI-suggested' : 'Heuristic'}</Pill><TagChip tag={p.tag} /><Pill>{p.module} · {p.target}</Pill><Pill>{p.direction}</Pill></div>
              <q className="mt-2 block text-sm italic text-navy">{p.excerpt}</q>
              <p className="mt-1 text-xs text-slate-500">{p.rationale}</p>
              <div className="mt-3 flex gap-2"><Btn onClick={() => stage(p, i)}>Add to register as Proposed</Btn><Btn variant="ghost" onClick={() => setProps(props.filter((_, j) => j !== i))}><X size={14} />Discard</Btn></div>
            </Card>
          ))}
          <Card className="p-4">
            <div className="flex items-center justify-between"><div className="text-sm font-semibold text-navy">Review queue — {current.name}</div><span className="text-xs text-slate-500">Overall now: <b>{before.overallLabel}</b> · M5 {before.m5.assessableCount}/11</span></div>
            {proposed.length === 0 && <p className="mt-2 text-xs text-slate-500">No AI/heuristic items yet.</p>}
            <div className="mt-2 space-y-2">{proposed.map(e => (
              <div key={e.id} className="flex items-start gap-2 rounded-lg bg-slate-50 p-2 text-xs ring-1 ring-slate-200">
                <div className="flex-1"><div className="flex items-center gap-1"><b className="font-mono">{e.id}</b><TagChip tag={e.tag} /><span className="font-semibold text-violet-700">{e.reviewStatus}</span></div><div className="mt-0.5 text-slate-600">{e.excerpt}</div></div>
                {e.reviewStatus === 'Proposed' && <><button title="Accept" onClick={() => upsertEvidence({ ...e, reviewStatus: 'Accepted', reviewer: 'Reviewer' })} className="rounded p-1 text-green-600 hover:bg-green-100"><Check size={15} /></button>
                  <button title="Modify" onClick={() => setEdit(e)} className="rounded p-1 text-slate-600 hover:bg-slate-200"><Pencil size={14} /></button>
                  <button title="Reject" onClick={() => upsertEvidence({ ...e, reviewStatus: 'Rejected' })} className="rounded p-1 text-slate-500 hover:bg-slate-200"><X size={15} /></button></>}
              </div>
            ))}</div>
            {proposed.length > 0 && <Btn variant="outline" className="mt-3" onClick={() => nav('dashboard')}>See effect on dashboard</Btn>}
          </Card>
        </div>
      </div>
      {edit && <EvidenceEditor initial={{ ...edit, reviewStatus: 'Modified' }} onClose={() => setEdit(null)} />}
    </div>
  )
}
