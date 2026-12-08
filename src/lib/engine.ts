// Deterministic scoring engine. Pure functions only. AI never calls these with unapproved input.
import type { Band, CaseData, Dim, Evidence, Grade, Interdependence, Pack, Quadrant } from './types'
import { DIMENSIONS, INTERDEPENDENCE, M1_BANDS, M1_MIN_COMPARABLE, M4_MIN, M5_INDICATORS, M5_MIN_ASSESSABLE, QUADRANTS, THREE_ENTITY_UPLIFT } from './rubric'

/** Evidence may feed a score only if approved, inspectable and not flagged weak. */
export function usable(e: Evidence | undefined): boolean {
  if (!e) return false
  return (e.reviewStatus === 'Accepted' || e.reviewStatus === 'Modified') && e.accessible && !e.weak
}
export const idx = (pack: Pack) => new Map(pack.evidence.map(e => [e.id, e]))
const primary = (t: string) => t.charAt(0)

/** Confidence grade for a finding from its usable evidence. */
export function grade(ids: string[], pack: Pack): { grade: Grade; reasons: string[] } {
  const m = idx(pack)
  const ev = ids.map(i => m.get(i)).filter(usable) as Evidence[]
  const reasons: string[] = []
  if (ev.length === 0) return { grade: 'Insufficient', reasons: ['No usable (approved, accessible) evidence'] }
  const f = ev.filter(e => primary(e.tag) === 'F').length
  const ct = ev.filter(e => ['C', 'T'].includes(primary(e.tag))).length
  const inf = ev.filter(e => primary(e.tag) === 'I').length
  let g: Grade
  if (inf === ev.length) g = 'D'
  else if (ev.length >= 2 && f >= 1) g = 'A'
  else if (f >= 1 || ct >= 2) g = 'B'
  else g = 'C'
  reasons.push(`${ev.length} usable source(s): ${f} F, ${ct} C/T, ${inf} I`)
  const conflict = pack.conflicts.some(([a, b]) => ids.includes(a) && ids.includes(b) && usable(m.get(a)) && usable(m.get(b)))
  const order: Grade[] = ['A', 'B', 'C', 'D', 'Insufficient']
  const down = (x: Grade) => order[Math.min(order.indexOf(x) + 1, 3)]
  if (conflict) { g = down(g); reasons.push('Unresolved contradiction → downgraded one level') }
  if (ev.some(e => !e.excerptVerified) && (g === 'A')) { g = 'B'; reasons.push('Excerpt not yet verified against original → capped at B') }
  return { grade: g, reasons }
}

// ---------- M1 ----------
export interface M1Result { assessable: boolean; comparable: Dim[]; gaps: Partial<Record<Dim, number>>; distance: number | null; band: Band | null; flag: boolean; reason: string; coverage: number }
export function bandFromGap(mean: number): Band { return mean < M1_BANDS.lowBelow ? 'Low' : mean <= M1_BANDS.highAbove ? 'Medium' : 'High' }
export function computeM1Values(a: Partial<Record<Dim, number | null>>, b: Partial<Record<Dim, number | null>>): Omit<M1Result, 'flag'> {
  const comparable = DIMENSIONS.map(d => d.key).filter(k => typeof a[k] === 'number' && typeof b[k] === 'number')
  const gaps: Partial<Record<Dim, number>> = {}
  comparable.forEach(k => { gaps[k] = Math.abs((a[k] as number) - (b[k] as number)) })
  const coverage = comparable.length / 5
  if (comparable.length < M1_MIN_COMPARABLE) return { assessable: false, comparable, gaps, distance: null, band: null, coverage, reason: `Only ${comparable.length} of 5 dimensions comparable — rule requires ≥ ${M1_MIN_COMPARABLE}. Distance NA.` }
  const distance = comparable.reduce((s, k) => s + (gaps[k] as number), 0) / comparable.length
  return { assessable: true, comparable, gaps, distance, band: bandFromGap(distance), coverage, reason: `Mean absolute gap over ${comparable.length} comparable dimensions = ${distance.toFixed(2)}` }
}
export function computeM1(c: CaseData): M1Result {
  const [a, b] = c.m1.banks
  const base = computeM1Values(a?.dims ?? {}, b?.dims ?? {})
  return { ...base, flag: !!c.m1.hierarchyFlag }
}

// ---------- M2 ----------
export interface M2Result { assessable: boolean; type: Interdependence | null; band: Band | null; activities: { id: string; name: string; type: Interdependence; stage: string; counted: boolean }[]; evidence: string[]; reason: string }
export function computeM2(c: CaseData, pack: Pack): M2Result {
  const m = idx(pack)
  const linkedTo = (aid: string) => pack.evidence.filter(e => e.links.some(l => l.caseId === c.id && l.module === 'M2' && l.target === aid)).map(e => e.id)
  const actEv = (a: { id: string; evidence: string[] }) => [...new Set([...a.evidence, ...linkedTo(a.id)])]
  const acts = c.m2.activities.map(a => ({ id: a.id, name: a.name, type: a.type, stage: a.stage, counted: actEv(a).some(i => usable(m.get(i))) }))
  const counted = acts.filter(a => a.counted)
  if (!counted.length) return { assessable: false, type: null, band: null, activities: acts, evidence: [], reason: 'No integration activity is supported by usable evidence.' }
  const top = counted.reduce((p, a) => INTERDEPENDENCE[a.type].rank > INTERDEPENDENCE[p.type].rank ? a : p)
  const evidence = c.m2.activities.filter(a => counted.some(x => x.id === a.id)).flatMap(actEv).filter(i => usable(m.get(i)))
  return { assessable: true, type: top.type, band: INTERDEPENDENCE[top.type].band, activities: acts, evidence: [...new Set(evidence)], reason: `Highest evidenced activity type: ${INTERDEPENDENCE[top.type].label} ("${top.name}")` }
}

// ---------- M3 ----------
export interface M3Result { assessable: boolean; cc: number | null; required: number | null; base: number | null; uplift: number; gap: number | null; misfit: boolean; evidence: string[]; reason: string }
export function computeM3(c: CaseData, pack: Pack, m2 = computeM2(c, pack)): M3Result {
  const m = idx(pack)
  const linked = pack.evidence.filter(e => e.links.some(l => l.caseId === c.id && l.module === 'M3' && l.target === 'cc')).map(e => e.id)
  const ev = [...new Set([...c.m3.evidence, ...linked])].filter(i => usable(m.get(i)))
  const cc = ev.length && c.m3.cc != null ? c.m3.cc : null
  const base = m2.type ? INTERDEPENDENCE[m2.type].required : null
  const uplift = c.entities.length >= 3 ? THREE_ENTITY_UPLIFT : 0
  const required = base != null ? Math.min(5, base + uplift) : null
  const gap = cc != null && required != null ? Math.max(0, required - cc) : null
  let reason: string
  if (cc == null) reason = 'No usable evidence supports a coordination-capacity score → NA.'
  else if (required == null) reason = `CC ${cc}/5, but required capacity is unknown because M2 is NA.`
  else reason = `Required = ${m2.type} ${base}${uplift ? ` + ${uplift} three-entity modifier = ${required}` : ''}; CC = ${cc}; gap = max(0, ${required} − ${cc}) = ${gap}`
  return { assessable: cc != null, cc, required, base, uplift, gap, misfit: (gap ?? 0) >= 1, evidence: ev, reason }
}

// ---------- M4 ----------
export function quadrantDistance(a: Quadrant, b: Quadrant): number {
  const qa = QUADRANTS[a], qb = QUADRANTS[b]
  return Math.abs(qa.x - qb.x) + Math.abs(qa.y - qb.y)
}
/** Classification protocol check for a set of evidence IDs offered to classify one bank's culture. */
export function cultureEvidenceCheck(ids: string[], pack: Pack): { ok: boolean; indicators: number; sourceTypes: number; reason: string } {
  const m = idx(pack)
  const ev = ids.map(i => m.get(i)).filter(usable) as Evidence[]
  const types = new Set(ev.map(e => primary(e.tag)))
  const behavioural = ev.filter(e => primary(e.tag) === 'F').length
  const ok = ev.length >= M4_MIN.indicators && types.size >= M4_MIN.sourceTypes && behavioural >= M4_MIN.behavioural
  return { ok, indicators: ev.length, sourceTypes: types.size, reason: ok ? 'Minimum classification protocol met.' : `Needs ≥${M4_MIN.indicators} independent indicators across ≥${M4_MIN.sourceTypes} source types incl. ≥1 behavioural/structural source (have ${ev.length} indicator(s), ${types.size} type(s)).` }
}
export interface M4Result { assessable: boolean; distance: number | null; band: Band | null; risk: string; reason: string; coverage: number }
export function computeM4(c: CaseData, pack: Pack): M4Result {
  const cu = c.m4.cultures
  const valid = cu.map(x => ({ ...x, proto: cultureEvidenceCheck(x.evidence, pack) }))
  const filled = valid.reduce((s, x) => s + (x.quadrant && x.proto.ok ? 1 : 0) + (x.strength != null && x.proto.ok ? 1 : 0), 0)
  const coverage = cu.length ? filled / (cu.length * 2) : 0
  const ready = valid.length >= 2 && valid.every(x => x.quadrant && x.strength != null && x.proto.ok)
  if (!ready) return { assessable: false, distance: null, band: null, risk: 'NA', coverage, reason: 'Culture type and/or strength not classifiable for every legacy bank under the minimum protocol → M4 NA. Hypotheses retained separately.' }
  const [a, b] = valid
  const d = quadrantDistance(a.quadrant!, b.quadrant!)
  const strong = (a.strength! >= 4 && b.strength! >= 4)
  if (strong && d >= 1) return { assessable: true, distance: d, band: 'High', risk: 'Culture-clash risk', coverage, reason: `Both strong (≥4) and distance ${d} → High culture clash.` }
  if (strong && d === 0) return { assessable: true, distance: d, band: 'Medium', risk: 'Identity-loss risk', coverage, reason: 'Both strong at distance 0 → Medium identity-loss risk.' }
  return { assessable: true, distance: d, band: d >= 1 ? 'Medium' : 'Low', risk: d >= 1 ? 'Cultural distance with weak/mixed strength' : 'Similar cultures, not both strong', coverage, reason: `Distance ${d}; strengths ${a.strength}/${b.strength}.` }
}

// ---------- M5 ----------
export type IndStatus = 'positive' | 'negative' | 'partial' | 'signal' | 'unknown'
export interface M5Result { assessable: boolean; band: Band | null; statuses: { n: number; name: string; status: IndStatus; evidence: string[] }[]; assessableCount: number; negPartial: number; severeEvent: boolean; coverage: number; reason: string }
export function computeM5(c: CaseData, pack: Pack): M5Result {
  const statuses = M5_INDICATORS.map(ind => {
    const links = pack.evidence.filter(usable).flatMap(e => e.links.filter(l => l.caseId === c.id && l.module === 'M5' && l.target === String(ind.n)).map(l => ({ e, l })))
    const dirs = links.map(x => x.l.direction)
    const status: IndStatus = dirs.includes('negative') ? 'negative' : dirs.includes('partial') ? 'partial' : dirs.includes('positive') ? 'positive' : dirs.includes('signal') ? 'signal' : 'unknown'
    return { n: ind.n, name: ind.name, status, evidence: [...new Set(links.map(x => x.e.id))] }
  })
  const assessableCount = statuses.filter(s => ['positive', 'negative', 'partial'].includes(s.status)).length
  const negPartial = statuses.filter(s => s.status === 'negative' || s.status === 'partial').length
  const severeEvent = statuses[10].status === 'negative'
  const coverage = assessableCount / 11
  if (assessableCount < M5_MIN_ASSESSABLE && !severeEvent) return { assessable: false, band: null, statuses, assessableCount, negPartial, severeEvent, coverage, reason: `${assessableCount}/11 indicators assessable (< ${M5_MIN_ASSESSABLE}) and no verified severe resistance event → execution NA, regardless of positive announcements.` }
  if (severeEvent) return { assessable: true, band: 'High', statuses, assessableCount, negPartial, severeEvent, coverage, reason: 'Verified severe resistance/disruption event meets the High threshold.' }
  const negatives = statuses.filter(s => s.status === 'negative').length
  if (negPartial < 2) {
    if (negatives === 0) return { assessable: true, band: 'Low', statuses, assessableCount, negPartial, severeEvent, coverage, reason: `${assessableCount}/11 assessable, predominantly positive, no material negative, no severe event → Low.` }
  }
  const band: Band = negatives >= 3 ? 'High' : 'Medium'
  return { assessable: true, band, statuses, assessableCount, negPartial, severeEvent, coverage, reason: `${assessableCount}/11 assessable with ${negPartial} negative/partial indicator(s) → ${band}.` }
}

// ---------- Aggregation ----------
const order: Band[] = ['Low', 'Medium', 'High']
export function raise(b: Band): Band { return order[Math.min(order.indexOf(b) + 1, 2)] }
export interface Diagnosis {
  m1: M1Result; m2: M2Result; m3: M3Result; m4: M4Result; m5: M5Result
  lenses: { structural: Band | null; cultural: Band | null; execution: Band | null }
  structuralNote: string
  overall: Band | null
  overallLabel: string
  provisional: boolean
  missing: string[]
}
export function diagnose(c: CaseData, pack: Pack): Diagnosis {
  const m1 = computeM1(c), m2 = computeM2(c, pack), m3 = computeM3(c, pack, m2), m4 = computeM4(c, pack), m5 = computeM5(c, pack)
  let structural: Band | null = null
  let structuralNote = ''
  if (m1.assessable && m1.band) {
    structural = m1.band
    if (m3.misfit && (m2.band === 'Medium' || m2.band === 'High')) { structural = raise(m1.band); structuralNote = `M1 ${m1.band} raised one band: coordination gap ${m3.gap} with ${m2.band} integration demand.` }
    else structuralNote = `M1 band ${m1.band}; no escalation.`
  } else structuralNote = m3.misfit ? `M1 NA — the M3 gap of ${m3.gap} is a diagnostic flag only; escalation cannot create a band from NA.` : 'M1 NA.'
  const lenses = { structural, cultural: m4.band, execution: m5.band }
  const missing = [!structural && 'Structural', !m4.band && 'Cultural', !m5.band && 'Execution'].filter(Boolean) as string[]
  const present = [structural, m4.band, m5.band].filter(Boolean) as Band[]
  const overall = present.length ? present.reduce((p, b) => order.indexOf(b) > order.indexOf(p) ? b : p) : null
  const provisional = missing.length > 0
  const overallLabel = !overall ? 'NA / Provisional' : provisional ? `${overall} (Provisional)` : overall
  return { m1, m2, m3, m4, m5, lenses, structuralNote, overall, overallLabel, provisional, missing }
}

export function moduleCoverage(d: Diagnosis) {
  return {
    M1: d.m1.coverage,
    M2: d.m2.assessable ? 1 : 0,
    M3: d.m3.assessable ? 1 : 0,
    M4: d.m4.coverage,
    M5: d.m5.coverage,
  }
}

export interface OptionTrigger { id: string; why: string; primary: boolean }
export function triggeredOptions(c: CaseData, d: Diagnosis): OptionTrigger[] {
  const out = new Map<string, OptionTrigger>()
  c.hypotheses.forEach(h => h.optionTriggers.forEach(o => { if (!out.has(o)) out.set(o, { id: o, why: `Hypothesis: ${h.text}`, primary: true }) }))
  if (d.m1.flag) out.set('G', { id: 'G', why: 'Hierarchy-mapping flag raised in M1', primary: true })
  if (d.m3.misfit && !out.has('F')) out.set('F', { id: 'F', why: `Coordination gap ${d.m3.gap}`, primary: false })
  if (c.entities.length >= 3 && d.m3.misfit && !out.has('E')) out.set('E', { id: 'E', why: 'Three-entity combination with coordination gap', primary: false })
  return [...out.values()]
}
