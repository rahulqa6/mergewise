import { useState } from 'react'
import { FlaskConical, RotateCcw } from 'lucide-react'
import { useApp } from '../store'
import { BandBadge, Btn, Callout, Card, PageHeader, Pill, VerdictBadge, cx } from '../components/ui'
import { feasibility, simulate, type Levers } from '../lib/engine'
import { HR_INTERVENTIONS } from '../lib/rubric'

const LEVERS: { k: Exclude<keyof Levers, 'coordination'>; label: string; inds: number[] }[] = [
  { k: 'leadership', label: 'Leadership: cross-legacy guiding coalition + visible sponsorship', inds: [2, 5] },
  { k: 'participation', label: 'Employee participation: consultation, surveys, role-specific training', inds: [6, 8] },
  { k: 'changeMgmt', label: 'Change management: roadmap, change champions, issue-resolution SLAs', inds: [3, 4, 10] },
  { k: 'fairness', label: 'Fairness: transparent post-mapping, seniority protection, appeals', inds: [9] },
]

export default function Simulator() {
  const { current: c, pack, diag: d } = useApp()
  const [lv, setLv] = useState<Levers>({ coordination: 0, leadership: false, participation: false, changeMgmt: false, fairness: false })
  const actual = feasibility(c, pack, d)
  const s = simulate(c, pack, lv)
  const any = lv.coordination > 0 || LEVERS.some(l => lv[l.k])
  const row = (k: string, a: any, b: any) => <tr key={k}><td className="text-slate-600">{k}</td><td>{a}</td><td className={cx(String(a) !== String(b) && 'bg-violet-50')}>{b}</td></tr>
  return (
    <div>
      <PageHeader eyebrow="Redesign simulator · hypothetical" title={`What if ${c.name} redesigned?`} sub="Test how improvements in coordination, leadership, participation and change management could alter integration risk. Simulations run on a copy and are never saved to the evidence pack or the report." right={<Btn variant="outline" onClick={() => setLv({ coordination: 0, leadership: false, participation: false, changeMgmt: false, fairness: false })}><RotateCcw size={16} />Reset</Btn>} />
      <Callout tone="warn">Simulated results assume each intervention is implemented <b>and evidenced</b>. They show which levers move the verdict — not a forecast, and not a finding.</Callout>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.2fr]">
        <Card className="space-y-4 p-5">
          <div>
            <div className="flex items-center justify-between text-sm"><span className="font-semibold text-navy">Coordination capacity uplift (M3)</span><span className="font-mono">+{lv.coordination}</span></div>
            <input type="range" min={0} max={3} step={1} value={lv.coordination} onChange={e => setLv({ ...lv, coordination: Number(e.target.value) })} className="mt-2 w-full !border-0 !p-0 accent-teal" />
            <div className="text-[11px] text-slate-500">Adds integrating roles, cross-legacy teams with decision rights, cadence and issue closure. Actual CC {d.m3.cc ?? 'NA'} → simulated {s.d.m3.cc ?? 'NA'} (required {d.m3.required ?? 'NA'}).</div>
          </div>
          {LEVERS.map(l => (
            <label key={l.k} className={cx('flex cursor-pointer items-start gap-3 rounded-lg p-3 ring-1', lv[l.k] ? 'bg-teal-50 ring-teal' : 'ring-slate-200 hover:bg-slate-50')}>
              <input type="checkbox" checked={lv[l.k]} onChange={e => setLv({ ...lv, [l.k]: e.target.checked })} className="mt-1" />
              <div><div className="text-sm font-medium text-navy">{l.label}</div><div className="text-[11px] text-slate-500">Sets M5 #{l.inds.join(', #')} to documented positive · trade-off: {HR_INTERVENTIONS[l.inds[0]].tradeoff.toLowerCase()}</div></div>
            </label>
          ))}
        </Card>
        <Card className="p-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200"><div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Actual (evidence)</div><div className="mt-2"><VerdictBadge v={actual.verdict} /></div></div>
            <div className="rounded-lg bg-violet-50 p-3 ring-1 ring-violet-200"><div className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-violet-700"><FlaskConical size={12} />Simulated (hypothetical)</div><div className="mt-2"><VerdictBadge v={s.f.verdict} /></div></div>
          </div>
          <table className="tbl mt-4 w-full"><thead><tr><th></th><th>Actual</th><th>Simulated</th></tr></thead><tbody>
            {row('Structural lens', <BandBadge band={d.lenses.structural} />, <BandBadge band={s.d.lenses.structural} />)}
            {row('Cultural lens', <BandBadge band={d.lenses.cultural} />, <BandBadge band={s.d.lenses.cultural} />)}
            {row('Execution lens', <BandBadge band={d.lenses.execution} />, <BandBadge band={s.d.lenses.execution} />)}
            {row('M3 CC / required / gap', `${d.m3.cc ?? 'NA'} / ${d.m3.required ?? 'NA'} / ${d.m3.gap ?? 'NA'}`, `${s.d.m3.cc ?? 'NA'} / ${s.d.m3.required ?? 'NA'} / ${s.d.m3.gap ?? 'NA'}`)}
            {row('M5 assessable', `${d.m5.assessableCount}/11`, `${s.d.m5.assessableCount}/11`)}
            {row('M5 negative / partial', d.m5.negPartial, s.d.m5.negPartial)}
            {row('Overall', d.overallLabel, s.d.overallLabel)}
          </tbody></table>
          <div className="mt-3 text-xs text-slate-600"><b>Applied:</b> {any ? s.applied.join(' · ') : 'nothing yet — choose levers.'}</div>
          <p className="mt-2 text-xs text-slate-600">{s.f.basis}</p>
          {any && s.f.verdict === actual.verdict && (() => {
            const L = s.d.lenses
            const binding = [L.structural && L.structural !== 'Low' && `structural lens ${L.structural} (a design difference between the banks — these levers do not change it)`, L.execution === 'High' && s.d.m5.severeEvent && 'a verified severe resistance event (past disruption cannot be simulated away)', L.execution && L.execution !== 'Low' && !s.d.m5.severeEvent && `execution lens ${L.execution}`, L.cultural && L.cultural !== 'Low' && `cultural lens ${L.cultural}`, s.f.verdict === 'Insufficient Evidence' && 'missing evidence — redesign cannot substitute for evidence'].filter(Boolean)
            return <p className="mt-2 text-xs text-amber-700">The verdict does not move. Binding constraint: {binding.join('; ') || 'see lenses above'}.</p>
          })()}
          <div className="mt-3 flex flex-wrap gap-1">{s.f.missing.slice(0, 4).map(x => <Pill key={x}>{x.slice(0, 60)}</Pill>)}</div>
        </Card>
      </div>
    </div>
  )
}
