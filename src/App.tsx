import { Activity, BookOpen, ClipboardList, Database, Download, FilePlus2, FileSearch, FileText, FlaskConical, Gauge, Home, Library as LibraryIcon, Lightbulb, Lock, ScrollText, ShieldAlert, SlidersHorizontal, Sparkles, Wand2 } from 'lucide-react'
import { useApp, type Route } from './store'
import { cx } from './components/ui'
import { RUBRIC_VERSION } from './lib/rubric'
import HomePage from './pages/Home'
import Dashboard from './pages/Dashboard'
import EvidencePage from './pages/Evidence'
import Assistant from './pages/Assistant'
import Trace from './pages/Trace'
import Tour from './components/Tour'
import Assess from './pages/Assess'
import Score from './pages/Score'
import Report from './pages/Report'
import Simulator from './pages/Simulator'
import Library from './pages/Library'
import { VerdictBadge } from './components/ui'
import { feasibility } from './lib/engine'
import { Intake, Recommendations, StressLab, Limitations, Methodology, AILog, ExportPage } from './pages/Other'

const NAV: { r: Route; label: string; icon: typeof Home; group: string; param?: string }[] = [
  { r: 'home', label: 'Overview', icon: Home, group: 'Product' },
  { r: 'assess', label: 'New Merger Assessment', icon: FilePlus2, group: 'Assess two banks' },
  { r: 'score', label: 'Scoring Workbench', icon: SlidersHorizontal, group: 'Assess two banks' },
  { r: 'report', label: 'Feasibility Report', icon: FileText, group: 'Assess two banks' },
  { r: 'simulator', label: 'Redesign Simulator', icon: Wand2, group: 'Assess two banks' },
  { r: 'library', label: 'Case Library', icon: LibraryIcon, group: 'Diagnose' },
  { r: 'dashboard', label: 'Diagnostic Dashboard', icon: Gauge, group: 'Diagnose' },
  { r: 'evidence', label: 'Evidence Register', icon: Database, group: 'Diagnose' },
  { r: 'trace', label: 'Show Evidence', icon: FileSearch, group: 'Diagnose' },
  { r: 'intake', label: 'Case Intake', icon: ClipboardList, group: 'Diagnose' },
  { r: 'assistant', label: 'AI Evidence Assistant', icon: Sparkles, group: 'Diagnose' },
  { r: 'options', label: 'Recommendations', icon: Lightbulb, group: 'Act & validate' },
  { r: 'stress', label: 'Stress-Test Lab', icon: FlaskConical, group: 'Act & validate' },
  { r: 'limits', label: 'Human Judgment', icon: ShieldAlert, group: 'Act & validate' },
  { r: 'method', label: 'Methodology', icon: BookOpen, group: 'Act & validate' },
  { r: 'ailog', label: 'AI Use Log', icon: ScrollText, group: 'Act & validate' },
  { r: 'export', label: 'Export', icon: Download, group: 'Act & validate' },
]

export default function App() {
  const { route, nav, pack, caseId, setCaseId, diag, current } = useApp()
  const groups = [...new Set(NAV.map(n => n.group))]
  const Page = { assess: Assess, score: Score, report: Report, simulator: Simulator, library: Library, home: HomePage, intake: Intake, evidence: EvidencePage, assistant: Assistant, dashboard: Dashboard, trace: Trace, options: Recommendations, stress: StressLab, limits: Limitations, method: Methodology, ailog: AILog, export: ExportPage }[route] ?? HomePage
  return (
    <div className="flex min-h-screen">
      <aside className="no-print fixed inset-y-0 left-0 z-20 hidden w-64 flex-col bg-navy text-slate-300 lg:flex">
        <button onClick={() => nav('home')} className="flex items-center gap-3 px-5 py-5 text-left">
          <svg width="34" height="34" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#12264A" /><circle cx="12.5" cy="16" r="6.5" fill="none" stroke="#0EA5A4" strokeWidth="2.5" /><circle cx="19.5" cy="16" r="6.5" fill="none" stroke="#fff" strokeWidth="2.5" /></svg>
          <div><div className="font-serif text-lg font-semibold tracking-wide text-white">MERGEWISE</div><div className="text-[11px] text-slate-400">PMI Risk Analyzer</div></div>
        </button>
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {groups.map(g => (
            <div key={g} className="mt-3">
              <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">{g}</div>
              {NAV.filter(n => n.group === g).map(n => (
                <button key={n.r} onClick={() => nav(n.r)} className={cx('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition', route === n.r ? 'bg-white/10 font-medium text-white' : 'hover:bg-white/5 hover:text-white')}>
                  <n.icon size={16} className={route === n.r ? 'text-teal' : ''} />{n.label}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="border-t border-white/10 px-5 py-4 text-[11px] leading-relaxed text-slate-400">
          <div className="mb-1 flex items-center gap-1.5 text-slate-300"><Lock size={12} /> Universal Core · Rubric {RUBRIC_VERSION}</div>
          IIM Lucknow · DWO · Section E Group 10
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="no-print sticky top-0 z-10 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white/85 px-6 py-3 backdrop-blur">
          <div className="text-xs font-medium text-slate-500">Case</div>
          <select value={caseId} onChange={e => setCaseId(e.target.value)} className="min-w-64 !py-1.5 font-medium text-navy">
            <optgroup label="Your assessments">{pack.cases.filter(c => c.kind === 'assessment').map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>
            <optgroup label="Case library">{pack.cases.filter(c => c.kind !== 'assessment').map(c => <option key={c.id} value={c.id}>{c.name}{c.comparator ? ' (comparator)' : ''}</option>)}</optgroup>
          </select>
          <button onClick={() => nav('library')} className="text-xs font-medium text-teal-700 hover:underline">Library</button>
          <div className="ml-auto flex items-center gap-2 text-xs text-slate-500">
            <Activity size={14} className="text-teal" /> Overall: <span className="font-semibold text-navy">{diag.overallLabel}</span>
            <button onClick={() => nav('report')}><VerdictBadge v={feasibility(current, pack, diag).verdict} /></button>
          </div>
          <select className="lg:hidden" value={route} onChange={e => nav(e.target.value as Route)}>{NAV.map(n => <option key={n.r} value={n.r}>{n.label}</option>)}</select>
        </header>
        <main key={route + caseId} className="mx-auto w-full max-w-7xl flex-1 px-6 py-8"><Page /></main>
        <Tour />
        <footer className="no-print border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-500">IIM Lucknow • DWO • Section E Group 10 • Faculty: Dr. Nabila Khan · Secondary/public data only · AI proposes, humans decide</footer>
      </div>
    </div>
  )
}
