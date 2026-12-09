import { useState } from 'react'
import { ChevronLeft, ChevronRight, PlayCircle, X } from 'lucide-react'
import { useApp, type Route } from '../store'

const STEPS: { route: Route; param?: string; title: string; say: string; canara?: boolean }[] = [
  { route: 'home', title: 'The product', say: 'An organizational and HR merger-feasibility analyzer for the IMO head — not financial or regulatory. Five DWO frameworks, a frozen Universal Core, context modifiers, and an evidence pack per deal.' },
  { route: 'assess', title: 'Any two banks: upload', say: 'Define acquirer and target, upload PDF/DOCX/TXT for both. pdf.js and mammoth parse in the browser; a transparent rule lexicon proposes passages with page references. No paid AI.' },
  { route: 'assess', title: 'Human verification', say: 'Each passage shows its document, page and trigger cues. The reviewer corrects the module, indicator, direction and F/C/T/I tag, then verifies or rejects. Only verified passages become evidence.' },
  { route: 'score', title: 'Evidence-backed scoring', say: 'Every M1–M5 score uses explicit 1–5 anchors and must cite verified evidence — an unevidenced score is excluded and the module stays NA. Organizational difference is shown separately from integration readiness.' },
  { route: 'report', title: 'Feasibility verdict', say: 'One of four evidence-dependent verdicts — Compatible, Feasible with Redesign, High Concern, Insufficient Evidence — with structural, cultural, coordination and HR reasons, interventions, trade-offs and missing information. Export to PDF.' },
  { route: 'simulator', title: 'Redesign simulator', say: 'Test coordination, leadership, participation, change-management and fairness levers. Results are hypothetical, run on a copy, and never enter the findings or the report.' },
  { route: 'trace', param: 'M3', canara: true, title: 'Show Evidence (course case)', say: 'Canara–Syndicate from the Case Library: source → excerpt → class → framework → indicator → rule (3 − 2 = 1) → confidence → contradictions → gaps → alternatives.' },
  { route: 'stress', title: 'Stress tests', say: 'Run all: the original seven scenarios, AT-01/02/07/08, and six v3 checks (verdict rules, evidence-backed M1, upload→verify gate, simulator isolation, resistance thresholds). The tool flags uncertainty rather than inventing answers.' },
]

export default function Tour() {
  const { nav, setCaseId } = useApp()
  const [i, setI] = useState<number | null>(null)
  const go = (n: number) => { setI(n); if (STEPS[n].canara) setCaseId('canara'); nav(STEPS[n].route, STEPS[n].param) }
  if (i === null) return (
    <button onClick={() => go(0)} className="no-print fixed bottom-5 right-5 z-30 flex items-center gap-2 rounded-full bg-teal lg:bottom-24 lg:left-5 lg:right-auto px-4 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:bg-teal-600"><PlayCircle size={18} />Demo tour</button>
  )
  const s = STEPS[i]
  return (
    <div className="no-print fixed bottom-5 right-5 z-30 w-[360px] rounded-xl bg-navy p-4 text-white shadow-2xl ring-1 ring-white/10 fade-in">
      <div className="flex items-center justify-between"><span className="text-[11px] font-semibold uppercase tracking-wider text-teal">Step {i + 1} of {STEPS.length}</span><button onClick={() => setI(null)} className="text-slate-400 hover:text-white"><X size={16} /></button></div>
      <div className="mt-1 font-serif text-lg font-semibold">{s.title}</div>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">{s.say}</p>
      <div className="mt-3 flex items-center justify-between">
        <div className="flex gap-1">{STEPS.map((_, j) => <span key={j} className={`h-1.5 w-4 rounded-full ${j === i ? 'bg-teal' : 'bg-white/20'}`} />)}</div>
        <div className="flex gap-1">
          <button disabled={i === 0} onClick={() => go(i - 1)} className="rounded-md p-1.5 hover:bg-white/10 disabled:opacity-30"><ChevronLeft size={18} /></button>
          {i < STEPS.length - 1 ? <button onClick={() => go(i + 1)} className="flex items-center gap-1 rounded-md bg-teal px-3 py-1.5 text-sm font-medium hover:bg-teal-600">Next<ChevronRight size={16} /></button> : <button onClick={() => setI(null)} className="rounded-md bg-teal px-3 py-1.5 text-sm font-medium">Finish</button>}
        </div>
      </div>
    </div>
  )
}
