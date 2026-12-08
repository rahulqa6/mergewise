import { useState } from 'react'
import { ChevronLeft, ChevronRight, PlayCircle, X } from 'lucide-react'
import { useApp, type Route } from '../store'

const STEPS: { route: Route; param?: string; title: string; say: string }[] = [
  { route: 'home', title: 'The product', say: 'IMO head at an anchor bank. Three layers: a frozen Universal Core, deal-specific Context Modifiers, and an Organization-specific evidence pack. Same engine for every merger.' },
  { route: 'evidence', title: 'Evidence discipline', say: 'Every source is tagged Fact / Company claim / Third-party / Inference. E23 is paywalled and greyed out; E16 vs E18 is a contradiction kept side by side. Absence of evidence is never coded as absence.' },
  { route: 'dashboard', title: 'Canara–Syndicate diagnosis', say: 'M2 Sequential (one-way migration, not reciprocal). M3 CC 2 vs required 3 → gap 1. M1, M4, M5 are NA, so Overall is NA / Provisional with the missing lenses listed. Click a heatmap cell to see the M5 rule live.' },
  { route: 'trace', param: 'M3', title: 'Show Evidence', say: 'Source → excerpt → evidence class → framework → indicator → decision rule with arithmetic (3 − 2 = 1) → confidence C → contradictions → information gaps → three alternative interventions.' },
  { route: 'stress', title: 'Stress tests', say: 'Run all: missing, contradictory, weak, paywalled, single-quote, one-day protest and unapproved-AI scenarios, plus AT-08 reproducing the report. The tool flags uncertainty instead of inventing an answer.' },
  { route: 'assistant', title: 'AI proposes, humans decide', say: 'Load the sample text and propose. Items land as Proposed and cannot move any score until a reviewer accepts them. AI never sets scores or thresholds.' },
  { route: 'options', title: 'Recommendations with trade-offs', say: 'Options A–G with benefit, risk and selection conditions. For Canara, C, F and G are triggered conditionally — analytical alternatives, not proven fixes.' },
  { route: 'limits', title: 'Human judgment', say: 'What public data cannot reveal, and exactly what the IMO must collect internally to move each module off NA.' },
]

export default function Tour() {
  const { nav, setCaseId } = useApp()
  const [i, setI] = useState<number | null>(null)
  const go = (n: number) => { setI(n); if (n === 2 || n === 3 || n === 6) setCaseId('canara'); nav(STEPS[n].route, STEPS[n].param) }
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
