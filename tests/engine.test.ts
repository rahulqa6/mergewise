import { describe, it, expect } from 'vitest'
import { seedPack } from '../src/data/seed'
import { runAll, runV3 } from '../src/lib/stress'
import { computeM1Values } from '../src/lib/engine'
describe('MERGEWISE engine', () => {
  it('passes all stress and acceptance tests on the seed pack', () => {
    const r = runAll(seedPack())
    r.forEach(t => { if (!t.pass) console.log(t) })
    expect(r.every(t => t.pass)).toBe(true)
  })
  it('passes all v3 tests', () => {
    const r = runV3()
    r.forEach(t => { if (!t.pass) console.log(t) })
    expect(r.every(t => t.pass)).toBe(true)
  })
  it('M1 needs >=4 comparable dimensions', () => {
    expect(computeM1Values({ formalization: 4, hierarchy: 5, centralization: 4 }, { formalization: 2, hierarchy: 3, centralization: 3 }).assessable).toBe(false)
    const r = computeM1Values({ formalization: 4, hierarchy: 5, centralization: 4, complexity: 3 }, { formalization: 2, hierarchy: 3, centralization: 3, complexity: 3 })
    expect(r.distance).toBeCloseTo(1.25); expect(r.band).toBe('Medium')
  })
})
import { readFileSync } from 'node:fs'
import { extractCandidates, textToUnits } from '../src/lib/extract'
import { acceptIntoPure } from '../src/lib/accept'
import { feasibility } from '../src/lib/engine'
import { synthetic } from '../src/lib/stress'
describe('sample documents end-to-end', () => {
  it('extracts evidence from all four fictional samples and reaches a verdict after scoring', () => {
    const files = [['alpha_bank_annual_report_extract.txt', 'A', 'Annual report / company disclosure'], ['alpha_beta_integration_disclosure.txt', 'A', 'Regulatory or exchange filing'], ['beta_bank_annual_report_extract.txt', 'B', 'Annual report / company disclosure'], ['beta_bank_union_news_report.txt', 'B', 'News / third-party report']] as const
    const p = synthetic({ m1Gap: 0, m5: 'na' }); const c = p.cases[0]
    c.m1.banks.forEach(b => { b.dims = {}; b.dimEvidence = {} }); c.m2.activities = []; c.m3 = { cc: null, evidence: [], rationale: '' }
    p.evidence = []
    c.candidates = files.flatMap(([f, ent, ty], i) => extractCandidates(textToUnits(readFileSync('public/samples/' + f, 'utf8')).units, { docId: 'd' + i, docName: f, entity: ent, docType: ty }))
    const byMod = c.candidates.reduce((a: any, x) => (a[x.module] = (a[x.module] ?? 0) + 1, a), {})
    console.log('candidates', c.candidates.length, byMod, 'M5 targets', [...new Set(c.candidates.filter(x => x.module === 'M5').map(x => x.target + ':' + x.direction))].join(' '))
    const q = acceptIntoPure(p, 't', c.candidates.map(x => x.id))
    const qc = q.cases[0]
    // reviewer scoring (as a human would in the workbench)
    const dims = ['formalization', 'hierarchy', 'centralization', 'complexity', 'specialization'] as const
    const A = [5, 5, 5, 5, 4], B = [2, 2, 2, 2, 1]
    qc.m1.banks.forEach((b, bi) => dims.forEach((d, i) => { b.dims[d] = (bi ? B : A)[i]; b.dimEvidence = b.dimEvidence ?? {}; if (!b.dimEvidence[d]?.length) b.dimEvidence[d] = q.evidence.filter(e => e.entity === b.bank && e.links.some(l => l.module === 'M1')).slice(0, 1).map(e => e.id) }))
    qc.m3.cc = 2
    const f = feasibility(qc, q)
    console.log('verdict', f.verdict, f.basis, f.reasons.map(r => r.area + ': ' + r.text).join(' | '))
    expect(c.candidates.length).toBeGreaterThan(20)
    expect(['Feasible with Redesign', 'High Integration Concern']).toContain(f.verdict)
  })
})
