import { describe, it, expect } from 'vitest'
import { seedPack } from '../src/data/seed'
import { runAll } from '../src/lib/stress'
import { computeM1Values } from '../src/lib/engine'
describe('MERGEWISE engine', () => {
  it('passes all stress and acceptance tests on the seed pack', () => {
    const r = runAll(seedPack())
    r.forEach(t => { if (!t.pass) console.log(t) })
    expect(r.every(t => t.pass)).toBe(true)
  })
  it('M1 needs >=4 comparable dimensions', () => {
    expect(computeM1Values({ formalization: 4, hierarchy: 5, centralization: 4 }, { formalization: 2, hierarchy: 3, centralization: 3 }).assessable).toBe(false)
    const r = computeM1Values({ formalization: 4, hierarchy: 5, centralization: 4, complexity: 3 }, { formalization: 2, hierarchy: 3, centralization: 3, complexity: 3 })
    expect(r.distance).toBeCloseTo(1.25); expect(r.band).toBe('Medium')
  })
})
