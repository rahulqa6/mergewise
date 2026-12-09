export type Tag = 'F' | 'C' | 'T' | 'I' | 'F/C' | 'C/T' | 'T/C' | '—'
export type ReviewStatus = 'Proposed' | 'Accepted' | 'Modified' | 'Rejected' | 'Needs Review'
export type Direction = 'positive' | 'negative' | 'partial' | 'signal' | 'context'
export type Module = 'M1' | 'M2' | 'M3' | 'M4' | 'M5'
export type Phase = 'pre-merger' | '0–12m' | '12–36m' | 'later' | 'n/a'
export type Band = 'Low' | 'Medium' | 'High'
export type Grade = 'A' | 'B' | 'C' | 'D' | 'Insufficient'
export type Interdependence = 'pooled' | 'sequential' | 'reciprocal'
export type Quadrant = 'Adaptability' | 'Achievement' | 'Clan' | 'Bureaucratic'
export type Dim = 'formalization' | 'hierarchy' | 'centralization' | 'complexity' | 'specialization'

export interface EvidenceLink {
  caseId: string
  module: Module
  /** M5: indicator number "1".."11"; M3: "cc"; M2: activity id; M4: "culture"; M1: "structure" */
  target: string
  direction: Direction
}

export interface Evidence {
  id: string
  tag: Tag
  publisher: string
  date: string
  title: string
  summary: string
  excerpt?: string
  entity: string
  phase: Phase
  url?: string
  accessible: boolean
  weak?: boolean
  excerptVerified: boolean
  reviewStatus: ReviewStatus
  origin: 'seed' | 'user' | 'ai' | 'upload' | 'sim'
  /** Page / paragraph reference inside an uploaded document */
  page?: string
  docName?: string
  reviewer?: string
  rationale?: string
  links: EvidenceLink[]
}

export interface Activity {
  id: string
  name: string
  type: Interdependence
  stage: 'planned' | 'completed'
  evidence: string[]
}

export interface Hypothesis {
  text: string
  module: Module
  grade: Grade
  evidence: string[]
  optionTriggers: string[]
}

export interface CultureEntry {
  bank: string
  quadrant: Quadrant | null
  strength: number | null
  evidence: string[]
}

export interface CaseData {
  id: string
  name: string
  short: string
  entities: string[]
  anchor: string
  effectiveDate: string
  route: string
  modifiers: {
    ownership: string
    regulatory: string
    platformOverlap: string
    footprint: string
    shocks: string
  }
  comparator?: boolean
  kind?: 'library' | 'assessment'
  createdAt?: string
  documents?: DocMeta[]
  candidates?: Candidate[]
  m1: { banks: { bank: string; dims: Partial<Record<Dim, number | null>>; dimEvidence?: Partial<Record<Dim, string[]>> }[]; hierarchyFlag?: { note: string; evidence: string[] }; note: string }
  m2: { activities: Activity[]; note: string }
  m3: { cc: number | null; evidence: string[]; rationale: string }
  m4: { cultures: CultureEntry[]; note: string }
  m5: { note: string }
  hypotheses: Hypothesis[]
  gaps: string[]
  alternatives: { title: string; benefit: string; tradeoff: string }[]
  dealDiagnostic: string
}

export interface AILogEntry {
  id: string
  date: string
  member: string
  tool: string
  purpose: string
  contribution: string
  disposition: string
  verification: string
}

export interface Pack {
  version: string
  sourcePack: string
  cases: CaseData[]
  evidence: Evidence[]
  conflicts: [string, string][]
  aiLog: AILogEntry[]
}

export type DocType = 'Annual report / company disclosure' | 'Regulatory or exchange filing' | 'HR policy / internal document' | 'News / third-party report' | 'Union / employee statement'

export interface DocMeta { id: string; name: string; entity: string; docType: DocType; units: number; unitLabel: 'page' | 'paragraph'; chars: number; uploadedAt: string; candidates: number }

export interface Candidate {
  id: string
  docId: string
  docName: string
  entity: string
  page: string
  text: string
  module: Module
  target: string
  direction: Direction
  tag: Tag
  cues: string[]
  hr: boolean
  hint?: string
  score: number
  status: 'pending' | 'accepted' | 'rejected'
  evidenceId?: string
}
