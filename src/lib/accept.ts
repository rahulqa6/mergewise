import type { Pack } from './types'

/** Turns verified candidates into Evidence records and wires them into the case (pure). */
export function acceptIntoPure(pack: Pack, cid: string, ids: string[]): Pack {
  const p: Pack = JSON.parse(JSON.stringify(pack))
  const c = p.cases.find(x => x.id === cid)!
  let n = p.evidence.filter(e => e.origin === 'upload').length
  for (const cand of (c.candidates ?? []).filter(x => ids.includes(x.id) && x.status === 'pending')) {
    const id = 'D' + (++n)
    const link = { caseId: cid, module: cand.module, target: cand.module === 'M2' ? 'a-' + id : cand.target, direction: cand.direction }
    p.evidence.push({ id, tag: cand.tag, publisher: cand.docName, date: '', title: cand.text.slice(0, 90) + (cand.text.length > 90 ? '…' : ''), summary: `${cand.cues.join(', ')}`, excerpt: cand.text, entity: cand.entity, phase: 'n/a', page: cand.page, docName: cand.docName, accessible: true, excerptVerified: true, reviewStatus: 'Accepted', origin: 'upload', reviewer: 'Reviewer', rationale: `Verified from ${cand.docName}, ${cand.page}. Rule cues: ${cand.cues.join(', ')}${cand.hint ? ` · quadrant hint: ${cand.hint}` : ''}.`, links: [link] })
    if (cand.module === 'M1') {
      const b = c.m1.banks.find(x => x.bank === cand.entity) ?? c.m1.banks[0]
      b.dimEvidence = b.dimEvidence ?? {}
      const k = cand.target as keyof NonNullable<typeof b.dimEvidence>
      b.dimEvidence[k] = [...(b.dimEvidence[k] ?? []), id]
    }
    if (cand.module === 'M2') c.m2.activities.push({ id: 'a-' + id, name: cand.text.slice(0, 110), type: cand.target === 'reciprocal' ? 'reciprocal' : 'sequential', stage: /\b(will|plan|propos|expected)/i.test(cand.text) ? 'planned' : 'completed', evidence: [id] })
    if (cand.module === 'M4') { const cu = c.m4.cultures.find(x => x.bank === cand.entity); if (cu) cu.evidence = [...cu.evidence, id] }
    cand.status = 'accepted'; cand.evidenceId = id
  }
  return p
}
