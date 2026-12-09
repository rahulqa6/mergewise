import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Candidate, CaseData, DocMeta, Evidence, Pack } from './lib/types'
import { seedPack, NEW_CASE } from './data/seed'
import { diagnose, type Diagnosis } from './lib/engine'

const KEY = 'mergewise-pack-v3'
export type Route = 'home' | 'assess' | 'library' | 'score' | 'report' | 'simulator' | 'intake' | 'evidence' | 'assistant' | 'dashboard' | 'trace' | 'options' | 'stress' | 'limits' | 'method' | 'ailog' | 'export'

function load(): Pack {
  try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* ignore */ }
  return seedPack()
}

interface Ctx {
  pack: Pack
  setPack: (p: Pack) => void
  caseId: string
  setCaseId: (id: string) => void
  current: CaseData
  diag: Diagnosis
  route: Route
  param: string
  nav: (r: Route, param?: string) => void
  upsertEvidence: (e: Evidence) => void
  removeEvidence: (id: string) => void
  updateCase: (c: CaseData) => void
  newCase: () => void
  reset: () => void
  createAssessment: (a: { acquirer: string; target: string; route: string; date: string; modifiers: CaseData['modifiers'] }) => string
  deleteCase: (id: string) => void
  addDocuments: (caseId: string, docs: DocMeta[], cands: Candidate[]) => void
  patchCandidate: (caseId: string, id: string, patch: Partial<Candidate>) => void
  acceptCandidates: (caseId: string, ids: string[]) => void
}
const C = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(C)

function parseHash(): { route: Route; param: string } {
  const h = window.location.hash.replace(/^#\/?/, '')
  const [r, p] = h.split('/')
  return { route: (r || 'home') as Route, param: decodeURIComponent(p || '') }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [pack, setPackState] = useState<Pack>(load)
  const [caseId, setCaseIdState] = useState<string>(() => { try { return localStorage.getItem(KEY + '-case') || 'canara' } catch { return 'canara' } })
  const [loc, setLoc] = useState(parseHash)
  useEffect(() => { const f = () => { setLoc(parseHash()); window.scrollTo({ top: 0 }) }; window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  const setPack = (p: Pack) => { setPackState(p); try { localStorage.setItem(KEY, JSON.stringify(p)) } catch { /* ignore */ } }
  const setCaseId = (id: string) => { setCaseIdState(id); try { localStorage.setItem(KEY + '-case', id) } catch { /* ignore */ } }
  const current = pack.cases.find(c => c.id === caseId) ?? pack.cases[0]
  const diag = useMemo(() => diagnose(current, pack), [current, pack])
  const value: Ctx = {
    pack, setPack, caseId: current.id, setCaseId, current, diag, route: loc.route, param: loc.param,
    nav: (r, p) => { window.location.hash = `/${r}${p ? '/' + encodeURIComponent(p) : ''}` },
    upsertEvidence: e => { const ex = pack.evidence.some(x => x.id === e.id); setPack({ ...pack, evidence: ex ? pack.evidence.map(x => x.id === e.id ? e : x) : [...pack.evidence, e] }) },
    removeEvidence: id => setPack({ ...pack, evidence: pack.evidence.filter(e => e.id !== id) }),
    updateCase: c => setPack({ ...pack, cases: pack.cases.map(x => x.id === c.id ? c : x) }),
    newCase: () => { const id = 'case-' + Date.now().toString(36); setPack({ ...pack, cases: [...pack.cases, NEW_CASE(id)] }); setCaseId(id) },
    reset: () => { setPack(seedPack()); setCaseId('canara') },
    createAssessment: a => {
      const id = 'assess-' + Date.now().toString(36)
      const c: CaseData = { ...NEW_CASE(id), kind: 'assessment', createdAt: new Date().toISOString(), name: `${a.acquirer} + ${a.target}`, short: a.acquirer, entities: [a.acquirer, a.target], anchor: a.acquirer, effectiveDate: a.date, route: a.route, modifiers: a.modifiers,
        m1: { banks: [{ bank: a.acquirer, dims: {}, dimEvidence: {} }, { bank: a.target, dims: {}, dimEvidence: {} }], note: '' },
        m4: { cultures: [{ bank: a.acquirer, quadrant: null, strength: null, evidence: [] }, { bank: a.target, quadrant: null, strength: null, evidence: [] }], note: '' },
        gaps: [], dealDiagnostic: 'New assessment — upload documents for both banks, verify extracted evidence, then score M1–M5.', documents: [], candidates: [] }
      setPack({ ...pack, cases: [...pack.cases, c] }); setCaseId(id); return id
    },
    deleteCase: id => { const cases = pack.cases.filter(c => c.id !== id); setPack({ ...pack, cases, evidence: pack.evidence.filter(e => !(e.links.length && e.links.every(l => l.caseId === id))) }); if (caseId === id) setCaseId('canara') },
    addDocuments: (cid, docs, cands) => setPack({ ...pack, cases: pack.cases.map(c => c.id === cid ? { ...c, documents: [...(c.documents ?? []), ...docs], candidates: [...(c.candidates ?? []), ...cands] } : c) }),
    patchCandidate: (cid, id, patch) => setPack({ ...pack, cases: pack.cases.map(c => c.id === cid ? { ...c, candidates: (c.candidates ?? []).map(x => x.id === id ? { ...x, ...patch } : x) } : c) }),
    acceptCandidates: (cid, ids) => setPack(acceptInto(pack, cid, ids)),
  }
  return <C.Provider value={value}>{children}</C.Provider>
}

export { acceptIntoPure as acceptInto } from './lib/accept'
import { acceptIntoPure as acceptInto } from './lib/accept'
