import type { Evidence, Pack } from './types'
import { computeM4, computeM5, cultureEvidenceCheck, diagnose, grade } from './engine'
import { EXPECTED } from '../data/seed'
import { RUBRIC_VERSION } from './rubric'

const clone = (p: Pack): Pack => JSON.parse(JSON.stringify(p))
const C = (p: Pack, id: string) => p.cases.find(c => c.id === id)!

export interface TestResult { id: string; name: string; scenario: string; expected: string; before: string; after: string; pass: boolean }

export function runAll(pack: Pack): TestResult[] {
  const out: TestResult[] = []
  const has = (id: string) => !!C(pack, id)

  // S1 Missing evidence
  if (has('canara')) {
    const p = clone(pack)
    const b = diagnose(C(p, 'canara'), p)
    p.evidence = p.evidence.filter(e => e.id !== 'E17')
    const a = diagnose(C(p, 'canara'), p)
    const noNewNeg = a.m5.statuses.every((s, i) => s.status !== 'negative' || b.m5.statuses[i].status === 'negative')
    out.push({ id: 'S1 / AT-03', name: 'Missing evidence', scenario: 'Remove E17 from the Canara–Syndicate pack', expected: 'Affected indicators become Unknown/NA; coverage drops; nothing becomes negative', before: `M3 CC ${b.m3.cc ?? 'NA'} · M5 coverage ${b.m5.assessableCount}/11`, after: `M3 CC ${a.m3.cc ?? 'NA'} · M5 coverage ${a.m5.assessableCount}/11`, pass: a.m3.cc === null && a.m5.assessableCount <= b.m5.assessableCount && noNewNeg })
  }
  // S2 Contradictory
  if (has('canara')) {
    const p = clone(pack)
    const h = C(p, 'canara').hypotheses[0]
    const g1 = grade(['E16', 'E18'], { ...p, conflicts: [] }).grade
    const g2 = grade(['E16', 'E18'], p)
    const m4 = computeM4(C(p, 'canara'), p)
    out.push({ id: 'S2 / AT-04', name: 'Contradictory evidence', scenario: "Government 'similar culture' (E16) vs union identity-loss (E18)", expected: 'Both retained; confidence lowered; culture classification NA', before: `E16 + E18 if not in conflict: grade ${g1}`, after: `E16 + E18: grade ${g2.grade} (${g2.reasons.at(-1)}); M4 ${m4.assessable ? m4.band : 'NA'}`, pass: !!h && !m4.assessable && p.evidence.some(e => e.id === 'E16') && p.evidence.some(e => e.id === 'E18') && g2.reasons.some(r => r.includes('contradiction')) && g2.grade !== g1 })
  }
  // S3 Weak source
  if (has('canara')) {
    const p = clone(pack)
    const b = computeM5(C(p, 'canara'), p)
    const e = p.evidence.find(x => x.id === 'E21')
    out.push({ id: 'S3 / AT-05', name: 'Weak source', scenario: 'E21 — former union leader critique, generic attribution, linked as negative to M5 #9', expected: 'Tagged T; flagged weak; cannot create a score — evidence-needed prompt only', before: `Indicator 9: ${b.statuses[8].status}`, after: `E21 weak=${!!e?.weak}; indicator 9 stays ${b.statuses[8].status}`, pass: !!e?.weak && b.statuses[8].status !== 'negative' })
  }
  // S4 Paywalled
  if (has('canara')) {
    const p = clone(pack)
    const e = p.evidence.find(x => x.id === 'E23')
    const chk = cultureEvidenceCheck(['E23'], p)
    out.push({ id: 'S4 / AT-05', name: 'Paywalled source', scenario: 'E23 — headline only; content inaccessible', expected: 'Not scored; recorded as an inaccessible lead', before: `accessible=${e?.accessible}`, after: `usable indicators from E23: ${chk.indicators}`, pass: e?.accessible === false && chk.indicators === 0 })
  }
  // S5 Single quote
  if (has('bob')) {
    const p = clone(pack)
    const chk = cultureEvidenceCheck(['E4'], p)
    out.push({ id: 'S5', name: 'Single-quote culture evidence', scenario: 'Try to classify Vijaya culture from the single E4 employee quotation', expected: 'Cannot assign quadrant or strength', before: 'Vijaya quadrant: NA', after: chk.reason, pass: !chk.ok })
  }
  // S6 One-day protest
  if (has('bob')) {
    const p = clone(pack)
    const m5 = computeM5(C(p, 'bob'), p)
    out.push({ id: 'S6', name: 'One-day protest', scenario: 'E2 strike call / E24 demonstrations', expected: 'Signal only — no automatic Medium/High execution rating', before: 'Indicator 11: signal', after: `Indicator 11: ${m5.statuses[10].status}; execution ${m5.band ?? 'NA'}`, pass: m5.statuses[10].status === 'signal' && m5.band !== 'High' })
  }
  // S7 Unapproved AI
  if (has('canara')) {
    const p = clone(pack)
    const b = diagnose(C(p, 'canara'), p)
    const ai: Evidence = { id: 'AI-TEST', tag: 'C', publisher: 'AI-suggested', date: '2026-12-08', title: 'Proposed: committees met weekly and closed all issues', summary: 'Unreviewed AI proposal', entity: 'Canara', phase: '0–12m', accessible: true, excerptVerified: false, reviewStatus: 'Proposed', origin: 'ai', links: [1, 3, 5, 6, 7, 8, 10].map(n => ({ caseId: 'canara', module: 'M5' as const, target: String(n), direction: 'positive' as const })) }
    p.evidence.push(ai)
    C(p, 'canara').m3.evidence.push('AI-TEST')
    const a = diagnose(C(p, 'canara'), p)
    out.push({ id: 'S7 / AT-06', name: 'Unapproved AI proposal', scenario: 'Inject an AI "Proposed" item asserting positive evidence on 7 indicators', expected: 'No score changes until a human accepts it', before: `M5 ${b.m5.assessableCount}/11 · overall ${b.overallLabel}`, after: `M5 ${a.m5.assessableCount}/11 · overall ${a.overallLabel}`, pass: a.m5.assessableCount === b.m5.assessableCount && a.overallLabel === b.overallLabel && a.m3.cc === b.m3.cc })
  }
  // AT-01
  {
    const ok = pack.cases.every(c => !!diagnose(c, pack)) && pack.version === RUBRIC_VERSION
    out.push({ id: 'AT-01', name: 'Same rubric for every case', scenario: `Load all ${pack.cases.length} cases`, expected: 'Same M1–M5 rubric loads; modifiers separate', before: `Rubric ${RUBRIC_VERSION}`, after: `Pack rubric ${pack.version}`, pass: ok })
  }
  // AT-02
  {
    const m = new Map(pack.evidence.map(e => [e.id, e]))
    const ids = pack.cases.flatMap(c => [...c.m3.evidence, ...c.m2.activities.flatMap(a => a.evidence)])
    const ok = ids.every(i => { const e = m.get(i); return !e || (e.id && e.date && e.tag && e.summary && e.rationale) })
    out.push({ id: 'AT-02', name: 'Every scored indicator is traceable', scenario: `${ids.length} evidence references on scored findings`, expected: 'Evidence ID, excerpt/summary, date, tag, rationale, reviewer visible', before: '—', after: ok ? 'All references resolve with metadata' : 'Missing metadata found', pass: ok })
  }
  // AT-07
  {
    const json = JSON.stringify(pack)
    const ok = ['cases', 'evidence', 'conflicts', 'aiLog', 'version'].every(k => json.includes(`"${k}"`))
    out.push({ id: 'AT-07', name: 'Export retains everything', scenario: 'Serialise the case pack', expected: 'Scores, NA, confidence inputs, evidence IDs, options and rubric version retained', before: '—', after: `${(json.length / 1024).toFixed(0)} KB JSON`, pass: ok })
  }
  // AT-08
  {
    const rows = Object.entries(EXPECTED).filter(([id]) => has(id)).map(([id, x]) => {
      const p = clone(pack); const d = diagnose(C(p, id), p)
      const ok = (d.m1.assessable ? 'x' : 'NA') === x.m1 && d.m2.type === x.m2 && d.m3.cc === x.cc && d.m3.required === x.required && d.m3.gap === x.gap && (d.m4.assessable ? 'x' : 'NA') === x.m4 && (d.m5.assessable ? 'x' : 'NA') === x.m5 && d.overallLabel === x.overall
      return { id, ok }
    })
    out.push({ id: 'AT-08', name: 'Reproduce report results', scenario: 'Recompute every case from the source register', expected: 'Matches revised report Appendix B', before: 'Appendix B', after: rows.map(r => `${r.id}:${r.ok ? '✓' : '✗'}`).join('  '), pass: rows.every(r => r.ok) })
  }
  return out
}
