import { ArrowRight, Layers, Lock, Plus, SlidersHorizontal, FileStack } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Card, Ring, Btn, Pill } from '../components/ui'
import { diagnose, moduleCoverage } from '../lib/engine'
import { FRAMEWORKS } from '../lib/rubric'

export default function HomePage() {
  const { pack, setCaseId, nav, newCase } = useApp()
  return (
    <div className="space-y-10">
      <section className="fade-in relative overflow-hidden rounded-2xl bg-navy px-8 py-12 text-white">
        <div className="absolute -right-16 -top-16 h-72 w-72 rounded-full border-[28px] border-teal/20" />
        <div className="absolute -right-2 top-20 h-56 w-56 rounded-full border-[22px] border-white/5" />
        <div className="relative max-w-2xl">
          <Pill className="bg-white/10 text-teal-50">Post-Merger Integration Risk Analyzer · Indian banking</Pill>
          <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight md:text-5xl">Diagnose integration risk without hiding what you can't know.</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-slate-300">For the head of an Integration Management Office. MERGEWISE turns public evidence into traceable findings on structure, interdependence, coordination, culture and change execution. Thin evidence lowers confidence, never risk.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Btn onClick={() => { setCaseId('canara'); nav('dashboard') }} className="bg-teal hover:bg-teal-600">Open the Canara–Syndicate diagnosis <ArrowRight size={16} /></Btn>
            <Btn variant="outline" onClick={() => nav('method')} className="!bg-transparent !text-white !ring-white/30 hover:!ring-teal">How the engine decides</Btn>
          </div>
        </div>
      </section>

      <section>
        <h2 className="mb-4 font-serif text-xl font-semibold text-navy">Three-layer architecture</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { icon: Lock, t: '1 · Universal Core', d: 'M1–M5 indicators, anchored scales, evidence rules, confidence, coverage and non-compensatory aggregation.', v: 'Never changes between deals', cls: 'border-navy' },
            { icon: SlidersHorizontal, t: '2 · Context Modifiers', d: 'Deal route, ownership/pay regime, number of entities, regulatory status, platform overlap, footprint, external shocks.', v: 'Changes urgency and interpretation — only the 3-entity modifier changes a number', cls: 'border-teal' },
            { icon: FileStack, t: '3 · Organization Evidence', d: 'Sources, excerpts, dates, F/C/T/I tags, indicator mapping, reviewer decisions and unresolved gaps.', v: 'A new deal = a new evidence pack', cls: 'border-slate-300' },
          ].map(x => (
            <Card key={x.t} className={`border-t-4 p-5 ${x.cls}`}>
              <x.icon size={20} className="text-teal" />
              <div className="mt-3 font-semibold text-navy">{x.t}</div>
              <p className="mt-1 text-sm text-slate-600">{x.d}</p>
              <div className="mt-3 text-xs font-medium text-slate-500">{x.v}</div>
            </Card>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-5">
          {FRAMEWORKS.map(f => (
            <div key={f.module} className="rounded-lg bg-white px-3 py-2.5 ring-1 ring-slate-200">
              <div className="text-xs font-bold text-teal-700">{f.module} · {f.klass}</div>
              <div className="text-sm font-medium text-navy">{f.name}</div>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-xl font-semibold text-navy">Cases in this pack</h2>
          <Btn variant="outline" onClick={() => { newCase(); nav('intake') }}><Plus size={16} /> Start new case</Btn>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {pack.cases.map(c => {
            const d = diagnose(c, pack); const cov = moduleCoverage(d)
            const avg = (cov.M1 + cov.M2 + cov.M3 + cov.M4 + cov.M5) / 5
            return (
              <Card key={c.id} onClick={() => { setCaseId(c.id); nav('dashboard') }} className="flex flex-col p-5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold text-navy">{c.name}</div>
                    <div className="text-xs text-slate-500">{c.route}</div>
                  </div>
                  <Ring value={avg} label={`${Math.round(avg * 100)}%`} />
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <BandBadge band={d.overall} label={d.overallLabel} />
                  {d.m2.type && <Pill>M2 {d.m2.type}</Pill>}
                  {d.m3.gap != null && <Pill>M3 gap {d.m3.gap}</Pill>}
                  {c.comparator && <Pill className="bg-teal-50 text-teal-700">Comparator</Pill>}
                </div>
                <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-slate-600">{c.dealDiagnostic}</p>
                <div className="mt-auto pt-3 text-[11px] text-slate-400">Ring = average evidence coverage (observability, not performance)</div>
              </Card>
            )
          })}
        </div>
      </section>
    </div>
  )
}
