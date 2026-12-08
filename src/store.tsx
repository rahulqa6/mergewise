import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { CaseData, Evidence, Pack } from './lib/types'
import { seedPack, NEW_CASE } from './data/seed'
import { diagnose, type Diagnosis } from './lib/engine'

const KEY = 'mergewise-pack-v2'
export type Route = 'home' | 'intake' | 'evidence' | 'assistant' | 'dashboard' | 'trace' | 'options' | 'stress' | 'limits' | 'method' | 'ailog' | 'export'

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
  }
  return <C.Provider value={value}>{children}</C.Provider>
}
