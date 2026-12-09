import { useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, FileText, Loader2, Upload, X, Building2, ShieldCheck, Filter } from 'lucide-react'
import { useApp } from '../store'
import { Btn, Callout, Card, PageHeader, Pill, TagChip, VerdictBadge, cx } from '../components/ui'
import { extractCandidates, TARGET_LABEL } from '../lib/extract'
import { parseFile } from '../lib/parse'
import { feasibility } from '../lib/engine'
import { M5_INDICATORS } from '../lib/rubric'
import type { Candidate, DocMeta, DocType, Direction, Module, Tag } from '../lib/types'

const DOC_TYPES: DocType[] = ['Annual report / company disclosure', 'Regulatory or exchange filing', 'HR policy / internal document', 'News / third-party report', 'Union / employee statement']
const SAMPLES: { file: string; bank: 0 | 1; type: DocType }[] = [
  { file: 'alpha_bank_annual_report_extract.txt', bank: 0, type: 'Annual report / company disclosure' },
  { file: 'alpha_beta_integration_disclosure.txt', bank: 0, type: 'Regulatory or exchange filing' },
  { file: 'beta_bank_annual_report_extract.txt', bank: 1, type: 'Annual report / company disclosure' },
  { file: 'beta_bank_union_news_report.txt', bank: 1, type: 'News / third-party report' },
]
const TARGETS: Record<Module, string[]> = { M1: ['formalization', 'hierarchy', 'centralization', 'complexity', 'specialization'], M2: ['activity', 'reciprocal'], M3: ['cc'], M4: ['culture'], M5: M5_INDICATORS.map(i => String(i.n)) }

function DefineDeal() {
  const { createAssessment, nav } = useApp()
  const [f, setF] = useState({ acquirer: '', target: '', route: 'Voluntary private-bank merger', date: '', ownership: '', regulatory: '', platformOverlap: '', footprint: '', shocks: '' })
  const ok = f.acquirer.trim() && f.target.trim() && f.acquirer.trim() !== f.target.trim()
  return (
    <div>
      <PageHeader eyebrow="New Merger Assessment · Step 1 of 4" title="Define the two banks" sub="MERGEWISE evaluates organizational and HR integration feasibility — not financial viability or regulatory approval. The same frozen M1–M5 rubric applies to every deal." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <div className="grid gap-3 text-sm">
            <label>Acquiring / anchor bank<input className="mt-1 w-full" value={f.acquirer} onChange={e => setF({ ...f, acquirer: e.target.value })} placeholder="e.g. Alpha Bank" /></label>
            <label>Target / merging bank<input className="mt-1 w-full" value={f.target} onChange={e => setF({ ...f, target: e.target.value })} placeholder="e.g. Beta Bank" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label>Deal route<select className="mt-1 w-full" value={f.route} onChange={e => setF({ ...f, route: e.target.value })}>{['Voluntary private-bank merger', 'Government-led PSB amalgamation', 'RBI-directed rescue merger', 'Group NBFC / HFC absorption', 'Cross-border bank acquisition'].map(r => <option key={r}>{r}</option>)}</select></label>
              <label>Effective / proposed date<input type="date" className="mt-1 w-full" value={f.date} onChange={e => setF({ ...f, date: e.target.value })} /></label>
            </div>
          </div>
        </Card>
        <Card className="p-5">
          <div className="mb-2 text-sm font-semibold text-navy">Context modifiers (optional — change interpretation, never evidence)</div>
          <div className="grid gap-2 text-sm">{(['ownership', 'regulatory', 'platformOverlap', 'footprint', 'shocks'] as const).map(k => <input key={k} placeholder={{ ownership: 'Ownership & pay regime', regulatory: 'Regulatory status (e.g. PCA)', platformOverlap: 'Technology platform overlap', footprint: 'Geographic / linguistic footprint', shocks: 'External shocks' }[k]} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} />)}</div>
        </Card>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        <Btn disabled={!ok} onClick={() => { createAssessment({ acquirer: f.acquirer.trim(), target: f.target.trim(), route: f.route, date: f.date, modifiers: { ownership: f.ownership, regulatory: f.regulatory, platformOverlap: f.platformOverlap, footprint: f.footprint, shocks: f.shocks } }); nav('assess') }}>Create assessment <ArrowRight size={16} /></Btn>
        <Btn variant="outline" onClick={() => setF({ ...f, acquirer: 'Alpha Bank', target: 'Beta Bank', route: 'Voluntary private-bank merger', footprint: 'Alpha pan-India; Beta concentrated in three southern states', platformOverlap: 'Beta migrates to Alpha core banking' })}>Prefill fictional demo banks</Btn>
      </div>
    </div>
  )
}

function Uploader({ bank, idx, cid }: { bank: string; idx: number; cid: string }) {
  const { addDocuments, current } = useApp()
  const ref = useRef<HTMLInputElement>(null)
  const [type, setType] = useState<DocType>('Annual report / company disclosure')
  const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  const docs = (current.documents ?? []).filter(d => d.entity === bank)
  const handle = async (files: File[]) => {
    setBusy(true); setErr('')
    const metas: DocMeta[] = []; const cands: Candidate[] = []
    for (const f of files) {
      try {
        const { units, label, chars } = await parseFile(f)
        const id = 'doc' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
        const cs = extractCandidates(units, { docId: id, docName: f.name, entity: bank, docType: type })
        metas.push({ id, name: f.name, entity: bank, docType: type, units: units.length, unitLabel: label, chars, uploadedAt: new Date().toISOString(), candidates: cs.length }); cands.push(...cs)
      } catch (e: any) { setErr(`${f.name}: ${e?.message ?? 'could not be read'}`) }
    }
    if (metas.length) addDocuments(cid, metas, cands)
    setBusy(false)
  }
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2"><Building2 size={18} className="text-teal" /><div className="font-semibold text-navy">{idx === 0 ? 'Acquirer' : 'Target'}: {bank}</div></div>
      <div onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); handle([...e.dataTransfer.files]) }} className="mt-3 flex flex-col items-center rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center">
        <Upload className="text-slate-400" />
        <p className="mt-2 text-sm text-slate-600">Drop PDF, DOCX or TXT files — annual reports, HR policies, filings, news, union statements</p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <select value={type} onChange={e => setType(e.target.value as DocType)} className="!text-xs">{DOC_TYPES.map(t => <option key={t}>{t}</option>)}</select>
          <Btn variant="outline" onClick={() => ref.current?.click()} disabled={busy}>{busy ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}Choose files</Btn>
        </div>
        <input ref={ref} type="file" multiple accept=".pdf,.docx,.txt,.md,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="hidden" onChange={e => { handle([...(e.target.files ?? [])]); e.target.value = '' }} />
        <p className="mt-2 text-[11px] text-slate-400">Parsed in your browser with pdf.js / mammoth — nothing is uploaded to a server or a paid AI.</p>
      </div>
      {err && <div className="mt-2"><Callout tone="warn">{err}</Callout></div>}
      <div className="mt-3 space-y-1.5">{docs.map(d => <div key={d.id} className="flex items-center gap-2 rounded-md bg-white px-3 py-2 text-xs ring-1 ring-slate-200"><FileText size={14} className="text-slate-400" /><span className="flex-1 truncate font-medium text-navy">{d.name}</span><Pill>{d.docType.split(' ')[0]}</Pill><span className="text-slate-500">{d.units} {d.unitLabel}s · {d.candidates} passages</span></div>)}</div>
    </Card>
  )
}

function Verify({ cid }: { cid: string }) {
  const { current: c, patchCandidate, acceptCandidates } = useApp()
  const [bank, setBank] = useState('all'); const [mod, setMod] = useState('all'); const [status, setStatus] = useState<'pending' | 'accepted' | 'rejected' | 'all'>('pending'); const [hr, setHr] = useState(false)
  const [confirmBulk, setConfirmBulk] = useState(false)
  const all = c.candidates ?? []
  const rows = useMemo(() => all.filter(x => (bank === 'all' || x.entity === bank) && (mod === 'all' || x.module === mod) && (status === 'all' || x.status === status) && (!hr || x.hr)), [all, bank, mod, status, hr])
  const count = (s: string) => all.filter(x => x.status === s).length
  const hl = (t: string, cues: string[]) => { let out = t; cues.forEach(q => { out = out.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '⟦$1⟧') }); return out.split(/⟦|⟧/).map((p, i) => i % 2 ? <mark key={i} className="rounded bg-teal-50 px-0.5 text-teal-800">{p}</mark> : <span key={i}>{p}</span>) }
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Pill className="bg-violet-50 text-violet-700">{count('pending')} pending</Pill><Pill className="bg-green-50 text-green-700">{count('accepted')} verified</Pill><Pill>{count('rejected')} rejected</Pill>
        <span className="ml-auto flex flex-wrap items-center gap-2 text-xs"><Filter size={14} className="text-slate-400" />
          <select value={bank} onChange={e => setBank(e.target.value)} className="!py-1 !text-xs"><option value="all">Both banks</option>{c.entities.map(b => <option key={b}>{b}</option>)}</select>
          <select value={mod} onChange={e => setMod(e.target.value)} className="!py-1 !text-xs"><option value="all">All modules</option>{['M1', 'M2', 'M3', 'M4', 'M5'].map(m => <option key={m}>{m}</option>)}</select>
          <select value={status} onChange={e => setStatus(e.target.value as any)} className="!py-1 !text-xs">{['pending', 'accepted', 'rejected', 'all'].map(s => <option key={s}>{s}</option>)}</select>
          <label className="flex items-center gap-1"><input type="checkbox" checked={hr} onChange={e => setHr(e.target.checked)} />HR-related only</label>
        </span>
      </div>
      {status === 'pending' && rows.length > 0 && (
        <Card className="mb-3 flex flex-wrap items-center gap-3 p-3 text-xs">
          {!confirmBulk ? <Btn variant="outline" onClick={() => setConfirmBulk(true)}><ShieldCheck size={14} />Accept all {rows.length} shown…</Btn> : <>
            <span className="text-amber-800">Confirm you have read these {rows.length} passages and their mappings.</span>
            <Btn onClick={() => { acceptCandidates(cid, rows.map(r => r.id)); setConfirmBulk(false) }}>Yes, verify {rows.length}</Btn><Btn variant="ghost" onClick={() => setConfirmBulk(false)}>Cancel</Btn></>}
          <span className="text-slate-500">Verification is the human-judgment gate: only verified passages become evidence.</span>
        </Card>
      )}
      <div className="space-y-2">{rows.slice(0, 120).map(x => (
        <Card key={x.id} className={cx('p-4', x.status === 'rejected' && 'opacity-50', x.status === 'accepted' && 'ring-green-200')}>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <Pill className="bg-navy text-white">{x.entity}</Pill><span className="font-medium text-slate-600">{x.docName}</span><Pill>{x.page}</Pill>{x.hr && <Pill className="bg-orange-50 text-orange-700">HR</Pill>}{x.hint && <Pill className="bg-teal-50 text-teal-700">quadrant hint: {x.hint}</Pill>}{x.evidenceId && <Pill className="bg-green-50 text-green-700">→ {x.evidenceId}</Pill>}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-800">“{hl(x.text, x.cues)}”</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <select disabled={x.status !== 'pending'} value={x.module} onChange={e => { const m = e.target.value as Module; patchCandidate(cid, x.id, { module: m, target: TARGETS[m][0] }) }} className="!py-1 !text-xs">{(['M1', 'M2', 'M3', 'M4', 'M5'] as Module[]).map(m => <option key={m}>{m}</option>)}</select>
            <select disabled={x.status !== 'pending'} value={x.target} onChange={e => patchCandidate(cid, x.id, { target: e.target.value })} className="!py-1 !text-xs">{TARGETS[x.module].map(t => <option key={t} value={t}>{TARGET_LABEL({ module: x.module, target: t })}</option>)}</select>
            <select disabled={x.status !== 'pending'} value={x.direction} onChange={e => patchCandidate(cid, x.id, { direction: e.target.value as Direction })} className="!py-1 !text-xs">{['positive', 'partial', 'negative', 'signal', 'context'].map(d => <option key={d}>{d}</option>)}</select>
            <select disabled={x.status !== 'pending'} value={x.tag} onChange={e => patchCandidate(cid, x.id, { tag: e.target.value as Tag })} className="!py-1 !text-xs">{['F', 'C', 'T', 'I'].map(t => <option key={t}>{t}</option>)}</select>
            <TagChip tag={x.tag} />
            <span className="text-slate-400">cues: {x.cues.join(', ')}</span>
            {x.status === 'pending' ? <span className="ml-auto flex gap-1"><Btn onClick={() => acceptCandidates(cid, [x.id])} className="!py-1"><Check size={14} />Verify</Btn><Btn variant="ghost" className="!py-1" onClick={() => patchCandidate(cid, x.id, { status: 'rejected' })}><X size={14} />Reject</Btn></span>
              : x.status === 'rejected' ? <button className="ml-auto text-teal-700" onClick={() => patchCandidate(cid, x.id, { status: 'pending' })}>Undo</button> : <span className="ml-auto text-green-700">Verified</span>}
          </div>
        </Card>
      ))}</div>
      {rows.length === 0 && <p className="text-sm text-slate-500">No passages match these filters.</p>}
    </div>
  )
}

export default function Assess() {
  const { current: c, pack, nav, param, addDocuments } = useApp()
  const [loading, setLoading] = useState(false)
  if (param === 'new' || c.kind !== 'assessment') return <DefineDeal />
  const f = feasibility(c, pack)
  const loadSamples = async () => {
    setLoading(true)
    const metas: DocMeta[] = []; const cands: Candidate[] = []
    for (const s of SAMPLES) {
      const text = await fetch('/samples/' + s.file).then(r => r.text())
      const { units, label, chars } = await parseFile(new File([text], s.file, { type: 'text/plain' }))
      const id = 'doc' + Math.random().toString(36).slice(2, 8)
      const bank = c.entities[s.bank]
      const cs = extractCandidates(units, { docId: id, docName: s.file, entity: bank, docType: s.type })
      metas.push({ id, name: s.file, entity: bank, docType: s.type, units: units.length, unitLabel: label, chars, uploadedAt: new Date().toISOString(), candidates: cs.length }); cands.push(...cs)
    }
    addDocuments(c.id, metas, cands); setLoading(false)
  }
  const hasDocs = (c.documents ?? []).length > 0
  return (
    <div>
      <PageHeader eyebrow="New Merger Assessment · Steps 2–3 of 4" title={c.name} sub={<>Upload documents for <b>both</b> banks, then verify each extracted passage. Extraction is rule-based and transparent — every candidate shows its document, page and the cue words that triggered it.</>}
        right={<div className="flex flex-col items-end gap-2"><VerdictBadge v={f.verdict} /><div className="flex gap-2"><Btn variant="outline" onClick={() => nav('assess', 'new')}>New assessment</Btn><Btn onClick={() => nav('score')}>Score M1–M5 <ArrowRight size={16} /></Btn></div></div>} />
      <div className="grid gap-5 lg:grid-cols-2">{c.entities.slice(0, 2).map((b, i) => <Uploader key={b} bank={b} idx={i} cid={c.id} />)}</div>
      {!hasDocs && <div className="mt-4"><Callout>No documents yet. For a demo, <button className="font-semibold underline" disabled={loading} onClick={loadSamples}>{loading ? 'loading…' : 'load 4 fictional sample documents'}</button> (Alpha Bank / Beta Bank) — they are labelled fictional inside.</Callout></div>}
      {hasDocs && <div className="mt-8"><h2 className="mb-3 font-serif text-xl font-semibold text-navy">Step 3 · Verify extracted evidence</h2><Verify cid={c.id} /></div>}
    </div>
  )
}
