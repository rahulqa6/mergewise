// Deterministic scoring engine. Pure functions only. AI never calls these with unapproved input.
import type { Band, CaseData, Dim, Evidence, Grade, Interdependence, Pack, Quadrant } from './types'
import { DIMENSIONS, HR_INTERVENTIONS, INTERDEPENDENCE, M1_BANDS, M1_MIN_COMPARABLE, M4_MIN, M5_INDICATORS, M5_MIN_ASSESSABLE, QUADRANTS, THREE_ENTITY_UPLIFT, type Verdict } from './rubric'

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
export interface M1Result { assessable: boolean; comparable: Dim[]; gaps: Partial<Record<Dim, number>>; distance: number | null; band: Band | null; flag: boolean; reason: string; coverage: number; evidence?: string[]; unbacked?: string[]; values?: [Partial<Record<Dim, number>>, Partial<Record<Dim, number>>] }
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
/** Evidence-backed M1: a dimension score counts only when at least one usable evidence item is attached to it. */
export function computeM1(c: CaseData, pack?: Pack): M1Result {
  const m = pack ? idx(pack) : new Map<string, Evidence>()
  const evidence: string[] = []
  const unbacked: string[] = []
  const backed = (bk: CaseData['m1']['banks'][number] | undefined) => {
    const out: Partial<Record<Dim, number>> = {}
    DIMENSIONS.forEach(d => {
      const v = bk?.dims?.[d.key]
      if (typeof v !== 'number') return
      const ev = (bk?.dimEvidence?.[d.key] ?? []).filter(i => usable(m.get(i)))
      if (ev.length) { out[d.key] = v; evidence.push(...ev) } else unbacked.push(`${bk!.bank} · ${d.label}`)
    })
    return out
  }
  const [a, b] = c.m1.banks
  const va = backed(a), vb = backed(b)
  const base = computeM1Values(va, vb)
  const note = unbacked.length ? ` ${unbacked.length} score(s) entered without usable evidence were excluded (${unbacked.slice(0, 3).join('; ')}${unbacked.length > 3 ? '…' : ''}).` : ''
  return { ...base, reason: base.reason + note, flag: !!c.m1.hierarchyFlag, evidence: [...new Set(evidence)], unbacked, values: [va, vb] }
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
  const ev11 = pack.evidence.filter(e => statuses[10].evidence.includes(e.id))
  const severeEvent = statuses[10].status === 'negative' && ev11.some(e => /\b(indefinite|repeated (multi-?day )?(strikes?|protests?)|court (stay|blocked|injunction)|stayed by (the )?court|customer (outage|interruption)|service interruption|(?:[3-9]|\d{2})(\.\d+)?\s*(%|per ?cent) (attrition|exits?))\b/i.test((e.excerpt ?? '') + ' ' + e.summary))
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
  const m1 = computeM1(c, pack), m2 = computeM2(c, pack), m3 = computeM3(c, pack, m2), m4 = computeM4(c, pack), m5 = computeM5(c, pack)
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


// ---------- v3: Organizational difference vs integration readiness ----------
export function differenceVsReadiness(d: Diagnosis) {
  return {
    difference: [
      { k: 'Structural distance (M1)', v: d.m1.assessable ? `${d.m1.band} · ${d.m1.distance?.toFixed(2)}` : 'NA', band: d.m1.band, note: d.m1.assessable ? 'How differently the banks are designed' : 'Not enough evidenced dimensions' },
      { k: 'Cultural distance & strength (M4)', v: d.m4.assessable ? `${d.m4.band} · ${d.m4.risk}` : 'NA', band: d.m4.band, note: d.m4.assessable ? 'How differently the banks behave' : 'Culture not classifiable under protocol' },
    ],
    readiness: [
      { k: 'Coordination fit (M2 → M3)', v: d.m3.gap != null ? `CC ${d.m3.cc} vs required ${d.m3.required} · gap ${d.m3.gap}` : 'NA', band: d.m3.gap == null ? null : d.m3.gap >= 2 ? 'High' as Band : d.m3.gap === 1 ? 'Medium' as Band : 'Low' as Band, note: 'Whether integrating mechanisms match the interdependence created' },
      { k: 'Change execution & HR (M5)', v: d.m5.band ? `${d.m5.band} · ${d.m5.assessableCount}/11` : `NA · ${d.m5.assessableCount}/11`, band: d.m5.band, note: 'Whether people and change processes are ready' },
    ],
  }
}

// ---------- v3: Feasibility verdict ----------
export interface Reason { area: 'Structural' | 'Cultural' | 'Coordination' | 'HR & change' | 'Evidence'; text: string; kind: 'risk' | 'ok' | 'gap' }
export interface Feasibility { verdict: Verdict; confidence: Grade; hypothesisLevel: boolean; basis: string; reasons: Reason[]; assessableLenses: number; keyRisks: string[]; missing: string[]; interventions: { source: string; action: string; tradeoff: string }[] }
const gOrder: Grade[] = ['A', 'B', 'C', 'D', 'Insufficient']
const worst = (gs: Grade[]) => gs.reduce((w, g) => gOrder.indexOf(g) > gOrder.indexOf(w) ? g : w, 'A' as Grade)

export function feasibility(c: CaseData, pack: Pack, d: Diagnosis = diagnose(c, pack)): Feasibility {
  const lenses = [d.lenses.structural, d.lenses.cultural, d.lenses.execution]
  const assessableLenses = lenses.filter(Boolean).length
  const coordKnown = d.m2.assessable && d.m3.assessable && d.m3.gap != null
  const cultureIds = c.m4.cultures.flatMap(x => x.evidence)
  const m5Ids = d.m5.statuses.flatMap(s => s.evidence)
  const lensGrades: Grade[] = []
  if (d.lenses.structural) lensGrades.push(grade(d.m1.evidence ?? [], pack).grade)
  if (d.lenses.cultural) lensGrades.push(grade(cultureIds, pack).grade)
  if (d.lenses.execution) lensGrades.push(grade(m5Ids, pack).grade)
  if (coordKnown) lensGrades.push(grade(d.m3.evidence, pack).grade)
  const confidence = lensGrades.length ? worst(lensGrades) : 'Insufficient'
  const hasHigh = lenses.includes('High')
  const hasMed = lenses.includes('Medium')
  let verdict: Verdict, basis: string
  if (hasHigh) { verdict = 'High Integration Concern'; basis = `A ${['Structural', 'Cultural', 'Execution'][lenses.indexOf('High')]} lens is High; non-compensatory aggregation means one verified High drives the verdict.` }
  else if (assessableLenses < 2 || !coordKnown) { verdict = 'Insufficient Evidence'; basis = `${assessableLenses}/3 lenses assessable${coordKnown ? '' : '; M2/M3 coordination fit not assessable'} — the minimum for an organizational conclusion is 2 lenses plus M2/M3. Missing evidence is never treated as low risk.` }
  else if (hasMed || (d.m3.gap ?? 0) >= 1) { verdict = 'Feasible with Redesign'; basis = `${assessableLenses}/3 lenses assessable; highest lens ${d.overall ?? 'NA'}${(d.m3.gap ?? 0) >= 1 ? `; coordination gap ${d.m3.gap}` : ''}. Feasible only with the redesign actions listed.` }
  else if (assessableLenses === 3) { verdict = 'Organizationally Compatible'; basis = 'All three lenses assessable and Low; coordination capacity meets integration demand.' }
  else { verdict = 'Insufficient Evidence'; basis = 'Only two lenses assessable and both Low — clearance requires all three lenses (risk can be flagged on less evidence than compatibility).' }
  const hypothesisLevel = confidence === 'C' || confidence === 'D'
  if (verdict === 'Organizationally Compatible' && hypothesisLevel) { verdict = 'Feasible with Redesign'; basis += ' Downgraded: compatibility cannot rest on C/D-grade evidence.' }

  const R: Reason[] = []
  // Structural
  if (d.m1.assessable) {
    const top = Object.entries(d.m1.gaps).sort((a, b) => (b[1] as number) - (a[1] as number)).slice(0, 2).map(([k, v]) => `${k} (gap ${v})`).join(', ')
    R.push({ area: 'Structural', kind: d.m1.band === 'Low' ? 'ok' : 'risk', text: `Structural distance ${d.m1.distance!.toFixed(2)} (${d.m1.band}) over ${d.m1.comparable.length} evidenced dimensions; largest gaps: ${top}.` })
  } else R.push({ area: 'Structural', kind: 'gap', text: `Structural distance not assessable: ${d.m1.comparable.length}/5 dimensions evidenced for both banks (≥4 required).` })
  if (d.m1.flag) R.push({ area: 'Structural', kind: 'risk', text: `Hierarchy-mapping flag: ${c.m1.hierarchyFlag?.note}` })
  // Coordination
  if (coordKnown) R.push({ area: 'Coordination', kind: d.m3.misfit ? 'risk' : 'ok', text: `${INTERDEPENDENCE[d.m2.type!].label} interdependence needs CC ${d.m3.required}; evidenced CC is ${d.m3.cc} → gap ${d.m3.gap}${d.m3.misfit ? ' (coordination misfit)' : ''}.` })
  else R.push({ area: 'Coordination', kind: 'gap', text: !d.m2.assessable ? 'No integration activity evidenced — interdependence (M2) unknown.' : 'Coordination capacity (M3) not evidenced.' })
  // Cultural
  if (d.m4.assessable) R.push({ area: 'Cultural', kind: d.m4.band === 'Low' ? 'ok' : 'risk', text: `${d.m4.risk}: ${d.m4.reason}` })
  else R.push({ area: 'Cultural', kind: 'gap', text: 'Culture type/strength not classifiable for both banks under the minimum protocol.' })
  c.hypotheses.forEach(h => R.push({ area: h.module === 'M4' ? 'Cultural' : 'HR & change', kind: 'risk', text: `Hypothesis (grade ${h.grade}, not a rating): ${h.text}.` }))
  // HR & change
  const st = d.m5.statuses
  const neg = st.filter(s => s.status === 'negative'), part = st.filter(s => s.status === 'partial')
  const hrIdx = [6, 8, 9, 10, 11]
  if (d.m5.assessable) R.push({ area: 'HR & change', kind: d.m5.band === 'Low' ? 'ok' : 'risk', text: `Change execution ${d.m5.band}: ${d.m5.reason}` })
  else R.push({ area: 'HR & change', kind: 'gap', text: `Change execution not assessable: ${d.m5.assessableCount}/11 indicators evidenced (≥7 required).` })
  if (neg.length) R.push({ area: 'HR & change', kind: 'risk', text: `Documented negatives: ${neg.map(s => s.name).join('; ')}.` })
  if (part.length) R.push({ area: 'HR & change', kind: 'risk', text: `Partial (announced, not shown to work): ${part.map(s => s.name).join('; ')}.` })
  const hrPos = st.filter(s => hrIdx.includes(s.n) && s.status === 'positive')
  if (hrPos.length) R.push({ area: 'HR & change', kind: 'ok', text: `HR safeguards evidenced: ${hrPos.map(s => s.name).join('; ')}.` })
  if (st[10].status === 'signal') R.push({ area: 'HR & change', kind: 'risk', text: 'Resistance signal recorded below the threshold (signal only — not scored).' })

  const keyRisks = R.filter(r => r.kind === 'risk').map(r => `${r.area}: ${r.text}`)
  const missing = [
    ...(!d.m1.assessable ? ['M1 — organisation charts, grade maps, delegation matrices and specialist-unit inventories for both banks'] : []),
    ...(!d.m2.assessable ? ['M2 — activity-level integration plan (what is migrated, in which direction, any joint redesign)'] : []),
    ...(!d.m3.assessable ? ['M3 — integration committee membership, decision rights, cadence and issue-closure records'] : []),
    ...(!d.m4.assessable ? ['M4 — ≥3 independent culture indicators per bank across ≥2 source types incl. behavioural evidence'] : []),
    ...st.filter(s => s.status === 'unknown').map(s => `M5 #${s.n} ${s.name} — ${M5_INDICATORS[s.n - 1].need}`),
    ...c.gaps,
  ]
  const interventions = [
    ...(d.m3.misfit ? [{ source: 'M3 gap', action: `Raise coordination capacity by ${d.m3.gap}: add integrating roles/teams with cross-legacy representation, decision rights and an issue-closure cadence`, tradeoff: 'More coordination overhead and slower decisions in the transition' }] : []),
    ...(d.m1.flag ? [{ source: 'M1 hierarchy flag', action: 'Transparent post-mapping with published criteria and appeals', tradeoff: 'Cost, talent loss or litigation if criteria are opaque' }] : []),
    ...st.filter(s => s.status === 'negative' || s.status === 'partial' || (s.status === 'signal' && s.n === 11)).map(s => ({ source: `M5 #${s.n}`, ...HR_INTERVENTIONS[s.n] })),
  ]
  return { verdict, confidence, hypothesisLevel, basis, reasons: R, assessableLenses, keyRisks, missing: [...new Set(missing)], interventions }
}

// ---------- v3: Redesign simulator (never mutates the actual pack) ----------
export interface Levers { coordination: number; leadership: boolean; participation: boolean; changeMgmt: boolean; fairness: boolean }
export const LEVER_INDICATORS: Record<Exclude<keyof Levers, 'coordination'>, number[]> = { leadership: [2, 5], participation: [6, 8], changeMgmt: [3, 4, 10], fairness: [9] }
export function simulate(c: CaseData, pack: Pack, lv: Levers) {
  const p: Pack = JSON.parse(JSON.stringify(pack))
  const sc = p.cases.find(x => x.id === c.id)!
  const applied: string[] = []
  const sim = (n: string, links: Evidence['links']): Evidence => ({ id: 'SIM-' + n, tag: 'I', publisher: 'Redesign simulator', date: '', title: 'Hypothetical intervention (simulated)', summary: 'Assumes the intervention is implemented and evidenced.', entity: c.anchor, phase: 'later', accessible: true, excerptVerified: true, reviewStatus: 'Accepted', origin: 'sim', links })
  if (lv.coordination > 0) {
    const before = sc.m3.cc ?? 2
    sc.m3.cc = Math.min(5, before + lv.coordination)
    p.evidence.push(sim('M3', [{ caseId: c.id, module: 'M3', target: 'cc', direction: 'positive' }]))
    sc.m3.evidence = [...sc.m3.evidence, 'SIM-M3']
    applied.push(`Coordination capacity ${sc.m3.cc === before ? before : `${c.m3.cc ?? 'NA'} → ${sc.m3.cc}`}`)
  }
  ;(Object.keys(LEVER_INDICATORS) as (keyof typeof LEVER_INDICATORS)[]).forEach(k => {
    if (!lv[k]) return
    const inds = LEVER_INDICATORS[k].map(String)
    p.evidence.forEach(e => { e.links = e.links.filter(l => !(l.caseId === c.id && l.module === 'M5' && inds.includes(l.target))) })
    p.evidence.push(sim(k, inds.map(t => ({ caseId: c.id, module: 'M5' as const, target: t, direction: 'positive' as const }))))
    applied.push(`${k} → M5 #${inds.join(', #')} documented positive`)
  })
  const d = diagnose(sc, p)
  return { pack: p, c: sc, d, f: feasibility(sc, p, d), applied }
}
