// Rule-based, transparent evidence extraction (no paid AI). Pure functions — unit-tested in Node.
// Every candidate keeps its verbatim sentence, document name and page/paragraph reference,
// and starts as "pending" until a human verifies it.
import type { Candidate, Direction, DocType, Module, Tag } from './types'

export interface Unit { ref: string; text: string }

interface Rule { module: Module; target: string; label: string; re: RegExp; hr?: boolean; hint?: string; w: number }

const R = (module: Module, target: string, label: string, re: RegExp, w = 1, hr = false, hint?: string): Rule => ({ module, target, label, re, w, hr, hint })

export const RULES: Rule[] = [
  // M1 — structural dimensions (target = dimension key)
  R('M1', 'formalization', 'Formalization', /\b(standard operating procedures?|SOPs?|policy manual|code of conduct|compliance framework|documented polic|board-approved polic|circulars?|rule ?book|master direction)\b/i),
  R('M1', 'hierarchy', 'Hierarchy', /\b(grades?|scale [IVX]+|layers?|reporting levels?|span of control|general managers?|chief general managers?|deputy general|assistant general|officer cadre|clerical cadre|org(anisation|anization)al structure|organogram)\b/i, 1, true),
  R('M1', 'centralization', 'Centralization', /\b(delegation of (financial )?powers?|delegated authority|sanctioning (powers?|authority)|approval (authority|matrix)|head office approval|corporate office|centrali[sz]ed decision|decentrali[sz]|discretionary powers?)\b/i),
  R('M1', 'complexity', 'Complexity', /\b(zones?|zonal offices?|regional offices?|circles?|verticals?|subsidiar(y|ies)|overseas branches|business segments?|\d[\d,]* branches)\b/i),
  R('M1', 'specialization', 'Specialization', /\b(speciali[sz]ed (branches|verticals|cells|units)|specialist officers?|centrali[sz]ed processing|CPCs?|processing cent(re|er)s?|hubs?|centres? of excellence|credit processing)\b/i),
  // M2 — integration activities
  R('M2', 'activity', 'Integration activity', /\b(migrat\w*|core banking|CBS|data (migration|mapping)|platform integration|IT integration|systems? integration|cut-?over|IFSC|rebrand\w*|amalgamat\w*|branch (integration|rationali[sz]ation)|harmoni[sz]\w*)\b/i),
  R('M2', 'reciprocal', 'Joint redesign (reciprocal cue)', /\b(jointly (re)?design\w*|co-?creat\w*|best of both|mutual(ly)? adapt\w*|joint process (re)?design|both banks (adopt|adapt)\w*)\b/i, 2),
  // M3 — coordination mechanisms
  R('M3', 'cc', 'Coordination mechanism', /\b(integration (committee|office|team|management office)|IMO|steering committee|task ?forces?|functional teams?|joint teams?|working groups?|war ?room|integration council|liaison|coordination committee|\d+ committees)\b/i, 2),
  // M4 — culture signals with Daft quadrant hints
  R('M4', 'culture', 'Culture: adaptability', /\b(innovat\w*|agil\w*|experiment\w*|entrepreneur\w*|digital-first|fail fast)\b/i, 1, false, 'Adaptability'),
  R('M4', 'culture', 'Culture: achievement', /\b(performance[- ]linked|performance culture|targets?|KPIs?|accountab\w*|meritocra\w*|result[- ]oriented)\b/i, 1, false, 'Achievement'),
  R('M4', 'culture', 'Culture: clan', /\b(family|belonging|mentor\w*|employee[- ]first|caring|collegial|team spirit|people[- ]centric)\b/i, 1, false, 'Clan'),
  R('M4', 'culture', 'Culture: bureaucratic', /\b(hierarchical culture|procedur\w* compliance|rule-bound|bureaucra\w*|conservative|risk-averse|seniority-based)\b/i, 1, false, 'Bureaucratic'),
  R('M4', 'culture', 'Culture / identity', /\b(culture|cultural|values|identity|heritage|legacy (staff|employees|bank)|ethos|work culture|subculture)\b/i, 1),
  // M5 — eleven change indicators
  R('M5', '1', 'Urgency case', /\b(rationale|imperative|synerg\w*|need to (merge|consolidate)|strategic fit|scale (benefits|advantage))\b/i),
  R('M5', '2', 'Guiding coalition', /\b(steering committee|integration committee chaired|leadership team (from|drawn)|executive directors? from (both|each))\b/i),
  R('M5', '3', 'Vision & roadmap', /\b(roadmap|milestones?|integration plan|day[- ]one|100[- ]day|timeline|blueprint|target operating model)\b/i),
  R('M5', '4', 'Change teams & champions', /\b(change (agents?|champions?|ambassadors?)|integration teams?|buddy (branch|system)|transition teams?)\b/i),
  R('M5', '5', 'Top-management sponsorship', /\b(MD (&|and) CEO|managing director|chairman|chairperson|board (oversight|reviewed|approved)|top management)\b/i),
  R('M5', '6', 'Employee participation', /\b(employee (survey|consultation|feedback|engagement)|pulse survey|town ?halls?|consult\w* (with )?(unions?|employees|staff|officers)|bipartite|staff meetings)\b/i, 1, true),
  R('M5', '7', 'Customer alignment', /\b(customer (communication|migration|continuity|experience|impact)|service continuity|seamless (for|to) customers|customer grievance)\b/i),
  R('M5', '8', 'Communication & training', /\b(training|trained|e-?learning|workshops?|capacity building|reskill\w*|upskill\w*|communication (plan|campaign)|FAQs?)\b/i, 1, true),
  R('M5', '9', 'Fairness / psychological safety', /\b(fair\w*|transparen\w*|merit\w*|non-?discriminat\w*|seniority|service conditions|pay parity|no retrenchment|job security|protection of (pay|service))\b/i, 1, true),
  R('M5', '10', 'Feedback & issue resolution', /\b(helpdesk|help ?desk|grievance\w*|redressal|query (resolution|cell)|issue (log|resolution|tracker)|escalation (matrix|mechanism))\b/i, 1, true),
  R('M5', '11', 'Resistance & disruption', /\b(strike|protest\w*|agitation|union (opposition|opposed|demands?)|attrition|resign\w*|exits?|litigation|writ petition|court|VRS|voluntary retirement|disruption|outage)\b/i, 2, true),
]

const NEG = /\b(strike|protest|agitation|opposed|opposition|dissatisf\w*|discriminat(ed|ion against)|unfair|delay\w*|disrupt\w*|outage|attrition (rose|increased|of \d)|resigned|litigation|court|complain\w*|confusion|anxiety|resent\w*|failed|failure|glitch\w*|not (been )?(resolved|addressed)|pending)\b/i
const OUTCOME = /\b(completed|implemented|conducted|trained|resolved|achieved|rolled out|covered|closed|reached|launched|operational|established|held|migrated|integrated)\b|\b\d[\d,.]*\s*(%|per ?cent|employees|staff|officers|sessions|branches|grievances|queries)\b/i
const PLAN = /\b(will|shall|plans? to|planned|propos\w*|intend\w*|expected to|aims? to|to be (set up|constituted|launched)|would)\b/i
const MULTI_DAY = /\b(indefinite|multi-?day|(two|three|four|five|\d+)[- ]day|weeks?-long|repeated|series of)\b/i

export function tagForDoc(t: DocType): Tag {
  if (t === 'Regulatory or exchange filing') return 'F'
  if (t === 'News / third-party report' || t === 'Union / employee statement') return 'T'
  return 'C'
}

export function directionFor(rule: Rule, s: string): Direction {
  if (rule.module === 'M1' || rule.module === 'M2' || rule.module === 'M3' || rule.module === 'M4') return 'context'
  if (rule.target === '11') {
    if (/\b(no (strike|attrition|disruption)|without (any )?(disruption|strike))\b/i.test(s)) return 'positive'
    return MULTI_DAY.test(s) || /\b(attrition|litigation|court|outage|disruption)\b/i.test(s) ? 'negative' : 'signal'
  }
  if (NEG.test(s)) return 'negative'
  if (PLAN.test(s) && !OUTCOME.test(s)) return 'partial'
  if (OUTCOME.test(s)) return 'positive'
  return 'partial' // an announcement without outcome is never treated as performance
}

export function splitSentences(text: string): string[] {
  // A line that ends without lowercase/comma (a heading) followed by a capitalised line is a boundary.
  const blocks = text.split(/(?<=[A-Z0-9)\]:—-])[ \t]*\n(?=\s*[A-Z])/)
  if (blocks.length > 1) return blocks.flatMap(b => splitSentences1(b))
  return splitSentences1(text)
}
function splitSentences1(text: string): string[] {
  return text.replace(/\s+/g, ' ').split(/(?<=[.!?;])\s+(?=[A-Z0-9"“(])/).map(s => s.trim()).filter(s => s.length >= 25 && s.length <= 700)
}

/** Splits plain text into units. Honours form-feeds and "--- Page N ---" / "[Page N]" markers; else paragraphs. */
export function textToUnits(text: string): { units: Unit[]; label: 'page' | 'paragraph' } {
  const marker = /(?:^|\n)\s*(?:-{2,}\s*)?\[?\s*page\s+(\d+)\s*\]?(?:\s*-{2,})?\s*(?:\n|$)/gi
  if (text.includes('\f')) return { label: 'page', units: text.split('\f').map((t, i) => ({ ref: `p. ${i + 1}`, text: t })).filter(u => u.text.trim()) }
  const parts = text.split(marker)
  if (parts.length > 2) {
    const units: Unit[] = []
    for (let i = 1; i < parts.length; i += 2) units.push({ ref: `p. ${parts[i]}`, text: (i === 1 && parts[0].trim() ? parts[0] + '\n' : '') + (parts[i + 1] ?? '') })
    return { label: 'page', units: units.filter(u => u.text.trim()) }
  }
  return { label: 'paragraph', units: text.split(/\n\s*\n/).map((t, i) => ({ ref: `¶ ${i + 1}`, text: t })).filter(u => u.text.trim()) }
}

export function extractCandidates(units: Unit[], meta: { docId: string; docName: string; entity: string; docType: DocType }, max = 160): Candidate[] {
  const out: Candidate[] = []
  const seen = new Set<string>()
  const tag = tagForDoc(meta.docType)
  units.forEach(u => splitSentences(u.text).forEach(s => {
    const hits = RULES.filter(r => r.re.test(s))
    if (!hits.length) return
    // Best rule per module for this sentence; keep up to 2 modules per sentence.
    const byModule = new Map<Module, Rule[]>()
    hits.forEach(h => byModule.set(h.module, [...(byModule.get(h.module) ?? []), h]))
    const ranked = [...byModule.entries()].map(([m, rs]) => ({ m, rs, w: rs.reduce((a, r) => a + r.w, 0) })).sort((a, b) => b.w - a.w).slice(0, 2)
    ranked.forEach(({ m, rs, w }) => {
      const best = rs.reduce((a, r) => (r.w > a.w || (r.hint && !a.hint) ? r : a))
      const target = m === 'M2' ? (rs.some(r => r.target === 'reciprocal') ? 'reciprocal' : 'activity') : best.target
      const key = m + target + s
      if (seen.has(key)) return
      seen.add(key)
      const cues = [...new Set(rs.flatMap(r => (s.match(new RegExp(r.re.source, 'gi')) ?? []).map(x => x.toLowerCase())))].slice(0, 5)
      out.push({ id: `${meta.docId}-${out.length + 1}`, docId: meta.docId, docName: meta.docName, entity: meta.entity, page: u.ref, text: s, module: m, target, direction: directionFor(best, s), tag, cues, hr: rs.some(r => r.hr), hint: rs.find(r => r.hint)?.hint, score: w + (OUTCOME.test(s) ? 1 : 0) + (cues.length > 1 ? 1 : 0), status: 'pending' })
    })
  }))
  return out.sort((a, b) => b.score - a.score).slice(0, max)
}

export const TARGET_LABEL = (c: Pick<Candidate, 'module' | 'target'>) => {
  if (c.module === 'M5') return `M5 #${c.target} ${RULES.find(r => r.module === 'M5' && r.target === c.target)?.label ?? ''}`
  if (c.module === 'M1') return `M1 · ${c.target}`
  if (c.module === 'M2') return c.target === 'reciprocal' ? 'M2 · joint redesign cue' : 'M2 · integration activity'
  if (c.module === 'M3') return 'M3 · coordination mechanism'
  return 'M4 · culture'
}
