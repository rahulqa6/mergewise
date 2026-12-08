// UNIVERSAL CORE — frozen constants. Changing anything here is a MODEL REVISION and must be logged.
import type { Dim, Interdependence, Quadrant } from './types'

export const RUBRIC_VERSION = 'v2.0-revised'
export const SOURCE_PACK_VERSION = 'SP-2026-12 (E1–E26, K1–K8)'

export const DIMENSIONS: { key: Dim; label: string; a1: string; a3: string; a5: string; evidence: string }[] = [
  { key: 'formalization', label: 'Formalization', a1: 'Predominantly informal / ad hoc rules', a3: 'Documented policies with material local discretion', a5: 'Extensive codification, standard procedures, tightly specified compliance', evidence: 'Policy manuals, HR circulars, process manuals; comparable period' },
  { key: 'hierarchy', label: 'Hierarchy', a1: 'Few layers; broad spans', a3: 'Several defined levels; moderate escalation', a5: 'Many layers, narrow spans, multiple approval tiers', evidence: 'Grade structure, org charts, delegation and escalation matrices' },
  { key: 'centralization', label: 'Centralization', a1: 'Decision rights broadly delegated', a3: 'Mixed local and central authority', a5: 'Most material decisions reserved to senior/central offices', evidence: 'Published lending/delegation powers, approval matrices' },
  { key: 'complexity', label: 'Complexity', a1: 'Limited geographic/product/functional differentiation', a3: 'Moderate zones, regions, products, specialist units', a5: 'Extensive geographic, product, functional and subsidiary differentiation', evidence: 'Annual reports, org charts, zone/region and subsidiary disclosures' },
  { key: 'specialization', label: 'Specialization', a1: 'Generalist roles, limited specialist units', a3: 'Mix of generalist and specialist roles', a5: 'Extensive specialist verticals, central processing, professional roles', evidence: 'Business/functional structure, specialist hubs, role descriptions' },
]
export const M1_MIN_COMPARABLE = 4 // provisional safeguard — pending faculty approval
export const M1_BANDS = { lowBelow: 1.0, highAbove: 2.0 }

export const INTERDEPENDENCE: Record<Interdependence, { label: string; band: 'Low' | 'Medium' | 'High'; test: string; example: string; required: number; rank: number }> = {
  pooled: { label: 'Pooled', band: 'Low', rank: 1, required: 2, test: 'Entities share resources or outcomes but operate largely independently; no material process dependency.', example: 'Shared capital or branding while systems and processes remain separate.' },
  sequential: { label: 'Sequential', band: 'Medium', rank: 2, required: 3, test: "One entity's output, data, customer record or process is transferred into and then operated through the other's platform; dependency is predominantly one-way.", example: 'Target customer/data migration and cut-over to the anchor core banking system.' },
  reciprocal: { label: 'Reciprocal', band: 'High', rank: 3, required: 4, test: 'Both sides repeatedly adapt to each other; joint redesign changes operating practices, decision rights or workflows on both sides.', example: 'Joint redesign of credit underwriting, risk appetite or operating model with mutual workflow changes.' },
}
export const M2_RULES = ['Technology migration alone is not reciprocal.', 'A shared vendor or joint project team does not establish reciprocal interdependence unless mutual operational adjustment is evidenced.', 'Deal-level ID = highest type evidenced among committed or executed activities.']

export const M3_ANCHORS = [
  { score: 1, label: 'Absent / ineffective', text: 'No credible formal coordination architecture evidenced, or mechanisms lack remit/authority and coordination failures are recorded.' },
  { score: 2, label: 'Basic', text: 'Mechanisms announced or established, but representation, decision rights, cadence, feedback and actual use are unclear or weakly evidenced.' },
  { score: 3, label: 'Developing', text: 'Formal mechanisms with identifiable scope and some cross-entity representation; some use evidenced; authority, frequency, issue closure or independent outcome evidence incomplete.' },
  { score: 4, label: 'Strong', text: 'Multiple complementary mechanisms, balanced representation, clear roles/decision rights, regular cadence, documented use, issue resolution and corroboration beyond management announcement.' },
  { score: 5, label: 'Embedded / effective', text: 'All score-4 features plus repeated effectiveness, closed-loop resolution, feedback acted upon, independent corroboration and measurable outcomes.' },
]
export const THREE_ENTITY_UPLIFT = 1

export const QUADRANTS: Record<Quadrant, { focus: 'External' | 'Internal'; structure: 'Flexibility' | 'Stability'; test: string; insufficient: string; x: number; y: number }> = {
  Adaptability: { focus: 'External', structure: 'Flexibility', x: 1, y: 0, test: 'Experimentation, learning, decentralised initiative, innovation, rapid response, willingness to revise routines.', insufficient: 'Empowerment language alone is insufficient.' },
  Achievement: { focus: 'External', structure: 'Stability', x: 1, y: 1, test: 'Explicit targets, performance measurement, customer/market outcomes, accountability, formal performance management.', insufficient: 'Growth rhetoric alone is insufficient.' },
  Clan: { focus: 'Internal', structure: 'Flexibility', x: 0, y: 0, test: 'Participation, employee development, mentoring, shared decision-making, collaboration, belonging.', insufficient: 'Employee welfare statements alone are insufficient.' },
  Bureaucratic: { focus: 'Internal', structure: 'Stability', x: 0, y: 1, test: 'Formal rules, standardisation, hierarchy, central approval, procedural compliance, predictable coordination.', insufficient: 'A rulebook alone is insufficient if participation and flexibility dominate practice.' },
}
export const M4_MIN = { indicators: 3, sourceTypes: 2, behavioural: 1, strengthSourceTypes: 2 }

export const M5_INDICATORS = [
  { n: 1, name: 'Urgency case communicated', need: 'Specific rationale communicated to affected groups; not merely a deal announcement.' },
  { n: 2, name: 'Guiding coalition established', need: 'Named accountable coalition with cross-legacy representation and mandate.' },
  { n: 3, name: 'Vision and integration roadmap', need: 'Communicated target operating model, milestones and dependencies.' },
  { n: 4, name: 'Change teams and champions', need: 'Teams/champions with named remit, authority and evidence of work.' },
  { n: 5, name: 'Top-management sponsorship', need: 'Visible, sustained sponsorship and decisions resolving barriers.' },
  { n: 6, name: 'Employee participation', need: 'Consultation, co-design, surveys or representation with documented response.' },
  { n: 7, name: 'Alignment with user/customer needs', need: 'Customer/employee impact assessment, service continuity and remediation.' },
  { n: 8, name: 'Communication and training', need: 'Two-way communication and role-specific training with reach/uptake evidence.' },
  { n: 9, name: 'Psychological safety / fairness', need: 'Safeguards for non-discrimination, grievance access and fair role mapping.' },
  { n: 10, name: 'Feedback and issue resolution', need: 'Grievance/issue channels, response times, closure and changes made.' },
  { n: 11, name: 'Resistance and disruption outcomes', need: 'Attributed strikes, protests, litigation, exits or service disruption — duration, scale, impact.' },
]
export const M5_MIN_ASSESSABLE = 7
export const RESISTANCE_THRESHOLDS = [
  { level: 'Signal only', text: 'One-day demonstration/protest or isolated union statement.' },
  { level: 'At least Medium', text: 'Multi-day strike, repeated protests with material service impact, sustained blocking litigation, or attributable exits > 1% of affected staff.' },
  { level: 'High', text: 'Repeated multi-day disruption, material customer/service interruption, court/regulatory intervention blocking integration, or attributable exits > 3%.' },
]

export const GRADES = [
  { g: 'A', rule: 'At least two independent credible sources, at least one F, corroborate the same indicator; no unresolved material contradiction.' },
  { g: 'B', rule: 'One strong F source, or two consistent but partly dependent C/T sources; limitations explicit.' },
  { g: 'C', rule: 'One C or T source, or a source with material attribution/independence limitations.' },
  { g: 'D', rule: 'Inference only, weak/ambiguous source, or unresolved conflict — supports a hypothesis, not a rating.' },
  { g: 'Insufficient', rule: 'No usable evidence, or source content cannot be inspected.' },
]

export const TAGS: Record<string, { label: string; meaning: string; cls: string }> = {
  F: { label: 'Fact', meaning: 'Regulatory filing, official record or independently corroborated fact', cls: 'bg-blue-50 text-blue-700 ring-blue-200' },
  C: { label: 'Company/govt claim', meaning: 'Statement by bank, government or technology partner — possible self-reporting bias', cls: 'bg-violet-50 text-violet-700 ring-violet-200' },
  T: { label: 'Third-party claim', meaning: 'Journalist, analyst, union or employee account — check independence', cls: 'bg-orange-50 text-orange-700 ring-orange-200' },
  I: { label: 'Inference', meaning: 'Analytical interpretation — never presented as source fact', cls: 'bg-white text-slate-600 ring-slate-300 ring-dashed' },
}

export const FRAMEWORKS = [
  { module: 'M1', name: 'Structural Distance', lens: 'Organizational structure — structural dimensions; mechanistic vs organic design (Daft)', klass: 'Structure' },
  { module: 'M2', name: 'Integration Demand', lens: 'Thompson — pooled, sequential, reciprocal interdependence', klass: 'Technology' },
  { module: 'M3', name: 'Coordination Capacity', lens: 'Differentiation & integration — integrating mechanisms', klass: 'Structure' },
  { module: 'M4', name: 'Cultural Distance & Strength', lens: 'Daft four culture types; culture strength; subcultures (Gelfand tight–loose = supplementary inference only)', klass: 'Culture' },
  { module: 'M5', name: 'Change Execution & Resistance', lens: 'Kotter change implementation; resistance to change', klass: 'Change' },
] as const
