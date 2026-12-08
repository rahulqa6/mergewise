import { useEffect, useMemo, useState } from 'react'
import { Check, ExternalLink, Pencil, Plus, Trash2, X, Ban, Scale } from 'lucide-react'
import { useApp } from '../store'
import { Btn, Card, PageHeader, Pill, TagChip, cx } from '../components/ui'
import { usable } from '../lib/engine'
import { M5_INDICATORS, TAGS } from '../lib/rubric'
import type { Evidence, EvidenceLink, ReviewStatus, Tag } from '../lib/types'

const STATUS_CLS: Record<ReviewStatus, string> = { Accepted: 'bg-green-50 text-green-700', Modified: 'bg-teal-50 text-teal-700', Proposed: 'bg-violet-50 text-violet-700', 'Needs Review': 'bg-amber-50 text-amber-700', Rejected: 'bg-slate-100 text-slate-400 line-through' }

export function targetOptions(caseId: string, acts: { id: string; name: string }[]) {
  return [
    { v: 'M1|structure', l: 'M1 · Structural dimensions' },
    ...acts.map(a => ({ v: `M2|${a.id}`, l: `M2 · ${a.name.slice(0, 48)}` })),
    { v: 'M3|cc', l: 'M3 · Coordination capacity' },
    { v: 'M4|culture', l: 'M4 · Culture type / strength' },
    ...M5_INDICATORS.map(i => ({ v: `M5|${i.n}`, l: `M5 · ${i.n}. ${i.name}` })),
  ]
}

export function EvidenceEditor({ initial, onClose }: { initial: Evidence; onClose: () => void }) {
  const { upsertEvidence, current } = useApp()
  const [e, setE] = useState<Evidence>(initial)
  const [link, setLink] = useState('M5|1'); const [dir, setDir] = useState<EvidenceLink['direction']>('positive')
  const set = (k: keyof Evidence, v: any) => setE({ ...e, [k]: v })
  const save = () => {
    const ev = { ...e }
    if (ev.origin === 'ai' && ev.reviewStatus === 'Accepted') ev.reviewStatus = 'Modified'
    upsertEvidence(ev); onClose()
  }
  const addLink = () => {
    const [module, target] = link.split('|')
    set('links', [...e.links, { caseId: current.id, module: module as any, target, direction: dir }])
    if (module === 'M3' && !current.m3.evidence.includes(e.id)) { /* M3 support list handled on accept */ }
  }
  return (
    <div className="fixed inset-0 z-30 flex justify-end bg-navy/30 backdrop-blur-sm" onClick={onClose}>
      <div className="h-full w-full max-w-xl overflow-y-auto bg-white p-6 shadow-2xl" onClick={x => x.stopPropagation()}>
        <div className="flex items-center justify-between"><h3 className="font-serif text-xl font-semibold text-navy">{initial.title ? 'Edit evidence' : 'Add evidence'} · {e.id}</h3><button onClick={onClose}><X /></button></div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <label className="col-span-2">Title<input className="mt-1 w-full" value={e.title} onChange={x => set('title', x.target.value)} /></label>
          <label>Publisher<input className="mt-1 w-full" value={e.publisher} onChange={x => set('publisher', x.target.value)} /></label>
          <label>Date<input type="date" className="mt-1 w-full" value={e.date} onChange={x => set('date', x.target.value)} /></label>
          <label>Tag<select className="mt-1 w-full" value={e.tag} onChange={x => set('tag', x.target.value as Tag)}>{['F', 'C', 'T', 'I', 'F/C', 'C/T', 'T/C'].map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Entity<input className="mt-1 w-full" value={e.entity} onChange={x => set('entity', x.target.value)} /></label>
          <label>Phase<select className="mt-1 w-full" value={e.phase} onChange={x => set('phase', x.target.value)}>{['pre-merger', '0–12m', '12–36m', 'later', 'n/a'].map(t => <option key={t}>{t}</option>)}</select></label>
          <label>Review status<select className="mt-1 w-full" value={e.reviewStatus} onChange={x => set('reviewStatus', x.target.value)}>{['Proposed', 'Accepted', 'Modified', 'Rejected', 'Needs Review'].map(t => <option key={t}>{t}</option>)}</select></label>
          <label className="col-span-2">URL<input className="mt-1 w-full" value={e.url ?? ''} onChange={x => set('url', x.target.value)} placeholder="https://…" /></label>
          <label className="col-span-2">Exact excerpt<textarea rows={3} className="mt-1 w-full" value={e.excerpt ?? ''} onChange={x => set('excerpt', x.target.value)} /></label>
          <label className="col-span-2">Summary<textarea rows={2} className="mt-1 w-full" value={e.summary} onChange={x => set('summary', x.target.value)} /></label>
          <label className="col-span-2">Reviewer rationale<textarea rows={2} className="mt-1 w-full" value={e.rationale ?? ''} onChange={x => set('rationale', x.target.value)} /></label>
          <label>Reviewer<input className="mt-1 w-full" value={e.reviewer ?? ''} onChange={x => set('reviewer', x.target.value)} /></label>
          <div className="flex flex-col justify-end gap-1 text-xs">
            <label className="flex items-center gap-2"><input type="checkbox" checked={e.accessible} onChange={x => set('accessible', x.target.checked)} />Source content inspectable</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={!!e.weak} onChange={x => set('weak', x.target.checked)} />Weak / attribution-limited</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={e.excerptVerified} onChange={x => set('excerptVerified', x.target.checked)} />Excerpt verified vs original</label>
          </div>
        </div>
        <div className="mt-5">
          <div className="text-sm font-semibold text-navy">Indicator mapping</div>
          <div className="mt-2 space-y-1">{e.links.map((l, i) => (
            <div key={i} className="flex items-center gap-2 text-xs"><Pill>{l.caseId}</Pill><span>{l.module} · {l.target}</span><Pill>{l.direction}</Pill><button className="ml-auto text-slate-400 hover:text-red-600" onClick={() => set('links', e.links.filter((_, j) => j !== i))}><X size={14} /></button></div>
          ))}</div>
          <div className="mt-2 flex gap-2"><select className="flex-1" value={link} onChange={x => setLink(x.target.value)}>{targetOptions(current.id, current.m2.activities).map(o => <option key={o.v} value={o.v}>{o.l}</option>)}</select>
            <select value={dir} onChange={x => setDir(x.target.value as any)}>{['positive', 'partial', 'negative', 'signal', 'context'].map(d => <option key={d}>{d}</option>)}</select>
            <Btn variant="outline" onClick={addLink}><Plus size={14} /></Btn></div>
          <p className="mt-2 text-[11px] text-slate-500">Only Accepted/Modified, inspectable, non-weak evidence feeds scores. M3 scores and M2 activity types remain reviewer judgements under the anchors.</p>
        </div>
        <div className="mt-6 flex justify-end gap-2"><Btn variant="ghost" onClick={onClose}>Cancel</Btn><Btn onClick={save}>Save</Btn></div>
      </div>
    </div>
  )
}

export default function EvidencePage() {
  const { pack, current, param, upsertEvidence, removeEvidence } = useApp()
  const [tag, setTag] = useState('all'); const [mod, setMod] = useState('all'); const [status, setStatus] = useState('all'); const [scope, setScope] = useState<'case' | 'all'>(param ? 'all' : 'case'); const [q, setQ] = useState('')
  const [edit, setEdit] = useState<Evidence | null>(null)
  const [showConf, setShowConf] = useState(false)
  useEffect(() => { if (param) setTimeout(() => document.getElementById('ev-' + param)?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 100) }, [param])
  const rows = useMemo(() => pack.evidence.filter(e => (scope === 'all' || e.links.some(l => l.caseId === current.id)) && (tag === 'all' || e.tag.includes(tag)) && (mod === 'all' || e.links.some(l => l.module === mod)) && (status === 'all' || e.reviewStatus === status) && (!q || (e.title + e.summary + e.id + e.publisher).toLowerCase().includes(q.toLowerCase()))), [pack, scope, current, tag, mod, status, q])
  const blank = (): Evidence => ({ id: 'U' + (pack.evidence.filter(e => e.origin === 'user').length + 1), tag: 'C', publisher: '', date: '', title: '', summary: '', entity: current.anchor, phase: '0–12m', accessible: true, excerptVerified: false, reviewStatus: 'Needs Review', origin: 'user', reviewer: '', rationale: '', links: [] })
  const conflicts = pack.conflicts.filter(([a, b]) => rows.some(r => r.id === a || r.id === b))
  const m = new Map(pack.evidence.map(e => [e.id, e]))
  return (
    <div>
      <PageHeader eyebrow="Layer 3 · Organization-specific evidence" title="Evidence Register" sub={<>Every record carries an evidence class. A missing document or paywalled article is <b>never</b> coded as documented absence.</>}
        right={<div className="flex gap-2"><Btn variant="outline" onClick={() => setShowConf(!showConf)}><Scale size={16} />Conflicts ({pack.conflicts.length})</Btn><Btn onClick={() => setEdit(blank())}><Plus size={16} />Add evidence</Btn></div>} />
      <div className="mb-4 grid gap-2 md:grid-cols-4">
        {Object.entries(TAGS).map(([k, t]) => <button key={k} onClick={() => setTag(tag === k ? 'all' : k)} className={cx('flex items-start gap-2 rounded-lg bg-white p-3 text-left ring-1 transition', tag === k ? 'ring-teal' : 'ring-slate-200 hover:ring-slate-300')}><TagChip tag={k} /><div><div className="text-sm font-semibold text-navy">{t.label}</div><div className="text-[11px] text-slate-500">{t.meaning}</div></div></button>)}
      </div>
      {showConf && <Card className="mb-4 p-4"><div className="mb-2 text-sm font-semibold text-navy">Contradictions kept side by side</div>{pack.conflicts.map(([a, b]) => (
        <div key={a + b} className="grid gap-3 md:grid-cols-2">{[a, b].map(id => { const e = m.get(id); return e && <div key={id} className="rounded-lg bg-slate-50 p-3 text-sm ring-1 ring-slate-200"><div className="flex items-center gap-2"><b className="font-mono text-xs">{id}</b><TagChip tag={e.tag} /><span className="text-xs text-slate-500">{e.publisher}</span></div><div className="mt-1 font-medium text-navy">{e.title}</div><div className="text-xs text-slate-600">{e.summary}</div></div> })}</div>
      ))}<p className="mt-2 text-xs text-slate-500">Both retained; the more direct source guides a provisional reading; confidence is reduced while the conflict remains material.</p></Card>}
      <Card className="mb-3 flex flex-wrap items-center gap-2 p-3">
        <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">{(['case', 'all'] as const).map(s => <button key={s} onClick={() => setScope(s)} className={cx('rounded-md px-3 py-1.5', scope === s ? 'bg-white font-semibold shadow-sm' : 'text-slate-500')}>{s === 'case' ? current.name : 'All cases'}</button>)}</div>
        <select value={mod} onChange={e => setMod(e.target.value)}><option value="all">All modules</option>{['M1', 'M2', 'M3', 'M4', 'M5'].map(x => <option key={x}>{x}</option>)}</select>
        <select value={status} onChange={e => setStatus(e.target.value)}><option value="all">All statuses</option>{['Accepted', 'Modified', 'Proposed', 'Needs Review', 'Rejected'].map(x => <option key={x}>{x}</option>)}</select>
        <input placeholder="Search…" value={q} onChange={e => setQ(e.target.value)} className="min-w-48 flex-1" />
        <span className="text-xs text-slate-500">{rows.length} records</span>
      </Card>
      <Card className="overflow-x-auto">
        <table className="tbl w-full">
          <thead><tr><th>ID</th><th>Class</th><th>Source</th><th>Evidence</th><th>Maps to</th><th>Status</th><th className="w-28"></th></tr></thead>
          <tbody>{rows.map(e => {
            const ok = usable(e)
            return (
              <tr key={e.id} id={'ev-' + e.id} className={cx(!e.accessible && 'opacity-60', e.reviewStatus === 'Rejected' && 'opacity-50', param === e.id && 'bg-teal-50/60')}>
                <td className="font-mono text-xs font-bold text-navy">{e.id}{conflicts.some(c => c.includes(e.id)) && <div title="In a contradiction pair" className="mt-1 text-[10px] font-normal text-amber-600">conflict</div>}</td>
                <td><TagChip tag={e.tag} /></td>
                <td className="min-w-40"><div className="text-xs font-medium text-navy">{e.publisher}</div><div className="text-[11px] text-slate-500">{e.date} · {e.phase}</div>{e.url && <a href={e.url} target="_blank" className="mt-1 inline-flex items-center gap-1 text-[11px] text-teal-700"><ExternalLink size={11} />source</a>}</td>
                <td className="max-w-md"><div className={cx('font-medium text-navy', e.reviewStatus === 'Rejected' && 'line-through')}>{e.title}</div><div className="text-xs text-slate-600">{e.excerpt ? <q className="italic">{e.excerpt}</q> : e.summary}</div>
                  <div className="mt-1 flex flex-wrap gap-1">{e.origin === 'ai' && <Pill className="bg-violet-100 text-violet-700">AI-suggested</Pill>}{!e.accessible && <Pill className="bg-slate-200"><Ban size={10} />Inaccessible — lead only</Pill>}{e.weak && <Pill className="bg-amber-100 text-amber-800">Weak — evidence needed</Pill>}{!e.excerptVerified && e.origin === 'seed' && <Pill>Paraphrased — excerpt to capture</Pill>}{!ok && e.accessible && !e.weak && e.reviewStatus !== 'Rejected' && <Pill className="bg-violet-50 text-violet-700">Not scored until approved</Pill>}</div></td>
                <td className="text-[11px] text-slate-600">{[...new Set(e.links.filter(l => scope === 'all' || l.caseId === current.id).map(l => `${scope === 'all' ? l.caseId + ' ' : ''}${l.module}${l.module === 'M5' && l.target !== 'context' ? '#' + l.target : ''}${l.direction !== 'context' ? ' ' + l.direction : ''}`))].map(s => <div key={s}>{s}</div>)}</td>
                <td><span className={cx('rounded px-2 py-0.5 text-[11px] font-semibold', STATUS_CLS[e.reviewStatus])}>{e.reviewStatus}</span></td>
                <td><div className="flex gap-1">
                  {(e.reviewStatus === 'Proposed' || e.reviewStatus === 'Needs Review') && <><button title="Accept" onClick={() => upsertEvidence({ ...e, reviewStatus: 'Accepted', reviewer: e.reviewer || 'Reviewer' })} className="rounded p-1 text-green-600 hover:bg-green-50"><Check size={15} /></button><button title="Reject" onClick={() => upsertEvidence({ ...e, reviewStatus: 'Rejected' })} className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={15} /></button></>}
                  <button title="Edit / modify" onClick={() => setEdit(e)} className="rounded p-1 text-slate-500 hover:bg-slate-100"><Pencil size={14} /></button>
                  <button title="Withhold (remove from pack)" onClick={() => removeEvidence(e.id)} className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14} /></button>
                </div></td>
              </tr>
            )
          })}</tbody>
        </table>
      </Card>
      {edit && <EvidenceEditor initial={edit} onClose={() => setEdit(null)} />}
    </div>
  )
}
