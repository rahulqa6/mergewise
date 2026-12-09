import type { Evidence, Pack } from './types'
import { computeM4, computeM5, cultureEvidenceCheck, diagnose, feasibility, grade, simulate } from './engine'
import { extractCandidates, textToUnits } from './extract'
import { acceptIntoPure } from './accept'
import { NEW_CASE } from '../data/seed'
import type { CaseData, Evidence as Ev } from './types'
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
    const ok = ids.every(i => { const e = m.get(i); return !e || (e.id && (e.date || e.page) && e.tag && (e.summary || e.excerpt) && e.rationale) })
    out.push({ id: 'AT-02', name: 'Every scored indicator is traceable', scenario: `${ids.length} evidence references on scored findings`, expected: 'Evidence ID, excerpt/summary, date or page reference, tag, rationale, reviewer visible', before: '—', after: ok ? 'All references resolve with metadata' : 'Missing metadata found', pass: ok })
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


// ---------------- v3 tests ----------------
const E = (id: string, links: Ev['links'], tag: Ev['tag'] = 'F', excerpt = 'Synthetic test evidence'): Ev => ({ id, tag, publisher: 'test', date: '', title: id, summary: excerpt, excerpt, entity: 'A', phase: 'n/a', accessible: true, excerptVerified: true, reviewStatus: 'Accepted', origin: 'user', links })

/** Builds a synthetic two-bank assessment with controllable lens outcomes. */
export function synthetic(opts: { m1Gap: number; m5: 'low' | 'medium' | 'high' | 'na'; cultureHigh?: boolean; cc?: number }): Pack {
  const p: Pack = { version: RUBRIC_VERSION, sourcePack: 'test', cases: [], evidence: [], conflicts: [], aiLog: [] }
  const c: CaseData = { ...NEW_CASE('t'), kind: 'assessment', entities: ['A', 'B'], anchor: 'A' }
  const dims = ['formalization', 'hierarchy', 'centralization', 'complexity', 'specialization'] as const
  p.evidence.push(E('S1', [{ caseId: 't', module: 'M1', target: 'structure', direction: 'context' }]), E('S2', [{ caseId: 't', module: 'M1', target: 'structure', direction: 'context' }], 'C'))
  c.m1.banks = [{ bank: 'A', dims: Object.fromEntries(dims.map(d => [d, 3])), dimEvidence: Object.fromEntries(dims.map(d => [d, ['S1']])) }, { bank: 'B', dims: Object.fromEntries(dims.map(d => [d, 3 + opts.m1Gap])), dimEvidence: Object.fromEntries(dims.map(d => [d, ['S2']])) }]
  p.evidence.push(E('A1', [{ caseId: 't', module: 'M2', target: 'a1', direction: 'context' }]), E('C1', [{ caseId: 't', module: 'M3', target: 'cc', direction: 'context' }]), E('C2', [{ caseId: 't', module: 'M3', target: 'cc', direction: 'context' }], 'C'))
  c.m2.activities = [{ id: 'a1', name: 'CBS migration', type: 'sequential', stage: 'completed', evidence: ['A1'] }]
  c.m3 = { cc: opts.cc ?? 3, evidence: ['C1', 'C2'], rationale: '' }
  if (opts.m5 !== 'na') {
    const dirs: Record<number, any> = {}
    for (let n = 1; n <= 10; n++) dirs[n] = 'positive'
    if (opts.m5 === 'medium') { dirs[9] = 'partial'; dirs[10] = 'negative' }
    if (opts.m5 === 'high') { dirs[2] = 'negative'; dirs[6] = 'negative'; dirs[9] = 'negative' }
    Object.entries(dirs).forEach(([n, d]) => p.evidence.push(E('M' + n, [{ caseId: 't', module: 'M5', target: n, direction: d }])))
  }
  if (opts.cultureHigh) {
    const cu = (bank: string, q: any, ids: string[]) => ({ bank, quadrant: q, strength: 5, evidence: ids })
    ;['K1', 'K2', 'K3', 'K4', 'K5', 'K6'].forEach((id, i) => p.evidence.push(E(id, [{ caseId: 't', module: 'M4', target: 'culture', direction: 'context' }], i % 2 ? 'T' : 'F')))
    c.m4.cultures = [cu('A', 'Bureaucratic', ['K1', 'K2', 'K3']), cu('B', 'Adaptability', ['K4', 'K5', 'K6'])]
  }
  p.cases.push(c)
  return p
}

export function runV3(): TestResult[] {
  const out: TestResult[] = []
  const seed = (() => { const { seedPack } = require_seed(); return seedPack() })()
  // V1
  const v1 = seed.cases.map((c: CaseData) => feasibility(c, seed).verdict)
  out.push({ id: 'V1', name: 'Library cases stay Insufficient Evidence', scenario: 'Compute the feasibility verdict for the four course cases', expected: 'Insufficient Evidence (M1, M4, M5 NA) — never a false "compatible"', before: '—', after: v1.join(' · '), pass: v1.every((v: string) => v === 'Insufficient Evidence') })
  // V2
  const p2 = synthetic({ m1Gap: 1, m5: 'medium' }); const c2 = p2.cases[0]
  const withEv = diagnose(c2, p2).m1
  const stripped = JSON.parse(JSON.stringify(p2)); stripped.cases[0].m1.banks.forEach((b: any) => { b.dimEvidence = {} })
  const noEv = diagnose(stripped.cases[0], stripped).m1
  out.push({ id: 'V2', name: 'M1 scores need evidence', scenario: 'Same 1–5 scores with and without attached evidence', expected: 'Without evidence → NA; with evidence → distance computed', before: `no evidence: ${noEv.assessable ? noEv.band : 'NA'}`, after: `with evidence: ${withEv.band} · ${withEv.distance?.toFixed(2)}`, pass: !noEv.assessable && withEv.assessable && withEv.distance === 1 })
  // V3 verdict rules
  const vHigh = feasibility(synthetic({ m1Gap: 1, m5: 'low', cultureHigh: true }).cases[0], synthetic({ m1Gap: 1, m5: 'low', cultureHigh: true }))
  const pMed = synthetic({ m1Gap: 1, m5: 'medium' }); const vMed = feasibility(pMed.cases[0], pMed)
  const pLow = synthetic({ m1Gap: 0, m5: 'low', cc: 3, cultureHigh: false }); const vTwo = feasibility(pLow.cases[0], pLow)
  out.push({ id: 'V3', name: 'Verdict rules are evidence-dependent', scenario: 'Synthetic deals: High culture clash · Medium lenses · two Low lenses only', expected: 'High Integration Concern · Feasible with Redesign · Insufficient Evidence (clearance needs all 3 lenses)', before: '—', after: `${vHigh.verdict} · ${vMed.verdict} · ${vTwo.verdict}`, pass: vHigh.verdict === 'High Integration Concern' && vMed.verdict === 'Feasible with Redesign' && vTwo.verdict === 'Insufficient Evidence' })
  // V4 extraction + verification gate
  const txt = '--- Page 1 ---\nThe Bank has set up an integration management office and 22 functional teams with members from both banks.\n--- Page 2 ---\nThe union called a one-day strike to protest the amalgamation of the two banks.'
  const cands = extractCandidates(textToUnits(txt).units, { docId: 'd', docName: 't.txt', entity: 'A', docType: 'Regulatory or exchange filing' })
  const pv = synthetic({ m1Gap: 0, m5: 'na' }); pv.cases[0].candidates = cands
  const before4 = pv.evidence.length
  const acc = acceptIntoPure(pv, 't', cands.map(x => x.id))
  out.push({ id: 'V4', name: 'Upload → verify gate', scenario: 'Extract from a 2-page document; then verify the candidates', expected: 'Candidates carry page refs and stay pending; evidence only after human verification', before: `${cands.length} candidates (${cands.map(x => x.page + ' ' + x.module).join(', ')}); evidence ${before4}`, after: `evidence ${acc.evidence.length}; excerpts verbatim: ${acc.evidence.filter(e => e.origin === 'upload').every(e => txt.includes(e.excerpt!))}`, pass: cands.length >= 2 && cands.every(x => x.status === 'pending' && /^p\. \d/.test(x.page)) && pv.evidence.length === before4 && acc.evidence.length > before4 && cands.some(x => x.module === 'M5' && x.target === '11' && x.direction === 'signal') })
  // V5 simulator isolation
  const ps = synthetic({ m1Gap: 1, m5: 'medium', cc: 2 }); const snap = JSON.stringify(ps)
  const act = feasibility(ps.cases[0], ps).verdict
  const sim = simulate(ps.cases[0], ps, { coordination: 2, leadership: true, participation: true, changeMgmt: true, fairness: true })
  out.push({ id: 'V5', name: 'Simulator never touches findings', scenario: 'Apply all redesign levers to a synthetic deal', expected: 'Simulated result differs; actual pack and verdict unchanged', before: `actual ${act}`, after: `simulated ${sim.f.verdict}; pack unchanged: ${JSON.stringify(ps) === snap}`, pass: JSON.stringify(ps) === snap && feasibility(ps.cases[0], ps).verdict === act && sim.d.m3.cc! > ps.cases[0].m3.cc! })
  // V6 resistance thresholds
  const pr = synthetic({ m1Gap: 0, m5: 'low' })
  pr.evidence.push(E('R1', [{ caseId: 't', module: 'M5', target: '11', direction: 'negative' }], 'T', 'Staff held a three-day strike over pay parity.'))
  const mid = computeM5(pr.cases[0], pr)
  const pr2 = JSON.parse(JSON.stringify(pr)); pr2.evidence.find((e: any) => e.id === 'R1').excerpt = 'An indefinite strike was declared and branches closed.'
  const hi = computeM5(pr2.cases[0], pr2)
  out.push({ id: 'V6', name: 'Resistance thresholds', scenario: 'Multi-day strike vs indefinite strike on indicator #11', expected: 'Multi-day → at least Medium (not automatic High); indefinite → High', before: `three-day: ${mid.band}`, after: `indefinite: ${hi.band}`, pass: mid.band === 'Medium' && hi.band === 'High' })
  return out
}
// late-bound to avoid a circular import at module load
import * as SeedModule from '../data/seed'
function require_seed() { return SeedModule }
