import { FilePlus2, Trash2 } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Btn, Card, PageHeader, Pill, Ring, VerdictBadge } from '../components/ui'
import { diagnose, feasibility, moduleCoverage } from '../lib/engine'

export default function Library() {
  const { pack, setCaseId, nav, deleteCase } = useApp()
  const lib = pack.cases.filter(c => c.kind !== 'assessment')
  const mine = pack.cases.filter(c => c.kind === 'assessment')
  const card = (c: typeof pack.cases[number], del?: boolean) => {
    const d = diagnose(c, pack); const f = feasibility(c, pack, d); const cov = moduleCoverage(d)
    const avg = (cov.M1 + cov.M2 + cov.M3 + cov.M4 + cov.M5) / 5
    return (
      <Card key={c.id} onClick={() => { setCaseId(c.id); nav(c.kind === 'assessment' ? 'assess' : 'dashboard') }} className="flex flex-col p-5">
        <div className="flex items-start justify-between gap-2"><div><div className="font-semibold text-navy">{c.name}</div><div className="text-xs text-slate-500">{c.route}</div></div><Ring value={avg} /></div>
        <div className="mt-3 flex flex-wrap gap-1.5"><VerdictBadge v={f.verdict} /><BandBadge band={d.overall} label={d.overallLabel} />{c.comparator && <Pill className="bg-teal-50 text-teal-700">Comparator</Pill>}</div>
        <p className="mt-3 line-clamp-3 text-xs text-slate-600">{c.dealDiagnostic}</p>
        <div className="mt-auto flex items-center justify-between pt-3 text-[11px] text-slate-400"><span>{c.kind === 'assessment' ? `${c.documents?.length ?? 0} documents · ${(c.candidates ?? []).filter(x => x.status === 'accepted').length} verified passages` : 'Course case · public sources'}</span>
          {del && <button onClick={e => { e.stopPropagation(); if (confirm(`Delete assessment "${c.name}" from this browser?`)) deleteCase(c.id) }} className="text-slate-400 hover:text-red-600"><Trash2 size={14} /></button>}</div>
      </Card>
    )
  }
  return (
    <div>
      <PageHeader eyebrow="Case Library" title="Cases and assessments" sub="The four course cases stay here as reference applications of the unchanged engine. Your own two-bank assessments are listed separately." right={<Btn onClick={() => nav('assess', 'new')}><FilePlus2 size={16} />New merger assessment</Btn>} />
      <h2 className="mb-3 font-serif text-xl font-semibold text-navy">Your assessments</h2>
      {mine.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{mine.map(c => card(c, true))}</div> : <Card className="p-6 text-sm text-slate-600">No assessments yet. <button className="font-semibold text-teal-700 underline" onClick={() => nav('assess', 'new')}>Start one</button> — define two banks, upload their documents and verify the extracted evidence.</Card>}
      <h2 className="mb-3 mt-8 font-serif text-xl font-semibold text-navy">Course case library</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{lib.map(c => card(c))}</div>
    </div>
  )
}
