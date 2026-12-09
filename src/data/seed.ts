import type { AILogEntry, CaseData, Evidence, EvidenceLink, Pack, Phase, Tag } from '../lib/types'
import { RUBRIC_VERSION, SOURCE_PACK_VERSION } from '../lib/rubric'

const L = (caseId: string, module: EvidenceLink['module'], target: string, direction: EvidenceLink['direction'] = 'context'): EvidenceLink => ({ caseId, module, target, direction })
const ev = (id: string, tag: Tag, publisher: string, date: string, title: string, summary: string, entity: string, phase: Phase, links: EvidenceLink[], extra: Partial<Evidence> = {}): Evidence => ({
  id, tag, publisher, date, title, summary, entity, phase, links, accessible: true, excerptVerified: false, reviewStatus: 'Accepted', origin: 'seed', reviewer: 'Group 10 (provisional)', rationale: 'Paraphrased from the original evidence register — exact excerpt to be captured.', ...extra,
})

export const EVIDENCE: Evidence[] = [
  ev('E1', 'F/C', 'Business Standard (PTI)', '2019-04-01', 'BoB pips PNB to be largest nationalised lender', 'Effective date, scale and swap ratios of the BoB–Vijaya–Dena amalgamation.', 'BoB', '0–12m', [L('bob', 'M2', 'context')]),
  ev('E2', 'F', 'The Week', '2018-12-01', 'Bank unions plan strike on Dec 26 against BoB-Vijaya-Dena merger', 'UFBU strike call against the merger; event duration and impact not supplied.', 'Unions', 'pre-merger', [L('bob', 'M5', '11', 'signal')]),
  ev('E3', 'F', 'Business Standard', '2018-05-12', 'RBI tells Dena Bank to stop lending, puts it under PCA', 'Dena PCA restrictions and gross NPA context — contextual urgency modifier, not an execution outcome.', 'Dena', 'pre-merger', [L('bob', 'M5', 'context')]),
  ev('E4', 'C/T', 'BoB news coverage', '2019-05-08', 'After merger, BoB looks at changing work culture of Dena, Vijaya', 'Office-hour alignment, FAQs, a query/redressal cell, VRS, branch rationalisation and a single former-Vijaya employee quotation on leadership accessibility.', 'BoB', '0–12m', [L('bob', 'M2', 'a3'), L('bob', 'M3', 'cc'), L('bob', 'M5', '4', 'positive'), L('bob', 'M5', '5', 'positive'), L('bob', 'M5', '8', 'positive'), L('bob', 'M5', '10', 'partial'), L('bob', 'M4', 'culture')]),
  ev('E5', 'T/C', 'Business Standard', '2019-09-22', 'Cricket, culture and PSU bank merger', 'Buddy branches, town halls, pulse surveys, training, 3+3 legacy CGMs among 15, exits and heritage museums.', 'BoB', '0–12m', [L('bob', 'M3', 'cc'), L('bob', 'M5', '4', 'positive'), L('bob', 'M5', '6', 'positive'), L('bob', 'M5', '8', 'positive'), L('bob', 'M4', 'culture')]),
  ev('E6', 'C', 'BoB / Accenture release', '2020-10-19', 'Technology integration of former Vijaya Bank branches', 'Technology partner involvement and migration of former Vijaya customers/branches; application and data-centre consolidation.', 'BoB', '12–36m', [L('bob', 'M2', 'a1'), L('bob', 'M3', 'cc')]),
  ev('E7', 'F/C', 'Business Standard (PTI)', '2020-12-20', 'BoB completes integration of erstwhile Dena, Vijaya banks', 'Branch integration completion milestones.', 'BoB', '12–36m', [L('bob', 'M2', 'a2')]),
  ev('E8', 'T/C', 'People Matters', '2018-09-25', 'BoB, Vijaya and Dena mega merger to lead to job losses?', 'Service-condition assurances and leadership communication; no outcome evidence.', 'BoB', 'pre-merger', [L('bob', 'M5', '5', 'positive'), L('bob', 'M5', '9', 'partial')]),
  ev('E9', 'C', 'Business Standard', '2019-10-23', 'PNB-UBI-OBC merger: automated HR integration to quell staff discrimination', 'Merit-based HR integration software, peer review, scale and committees.', 'PNB', 'pre-merger', [L('pnb', 'M2', 'a2'), L('pnb', 'M3', 'cc'), L('pnb', 'M5', '5', 'positive'), L('pnb', 'M5', '6', 'positive'), L('pnb', 'M5', '9', 'partial'), L('pnb', 'M4', 'culture')]),
  ev('E10', 'C', 'Business Today (PTI)', '2019-10-02', '34 functional teams to ensure smooth merger of PNB, UBI, OBC', '34 functional teams with two members from each bank; harmonisation period.', 'PNB', 'pre-merger', [L('pnb', 'M3', 'cc'), L('pnb', 'M5', '2', 'partial'), L('pnb', 'M5', '4', 'positive')]),
  ev('E11', 'C', 'Business Today', '2020-12-28', 'PNB finishes IT integration of all branches of two merged banks', 'Claim of completed IT integration of OBC and UBI branches into PNB.', 'PNB', '0–12m', [L('pnb', 'M2', 'a1')]),
  ev('E12', 'C', 'Millennium Post', '2021-04-01', 'PNB 2.0 emerges stronger', 'Staff scale, comment that staff came from different working cultures, technology timing.', 'PNB', '12–36m', [L('pnb', 'M4', 'culture')]),
  ev('E13', 'F', 'Udayavani (PTI)', '2020-03-05', '10 state-owned banks announce share swap ratios for mergers', 'Swap ratios.', 'PNB', 'pre-merger', [L('pnb', 'M2', 'context')]),
  ev('E14', 'F', 'Onmanorama', '2018-05-15', 'Total liability from Nirav Modi fraud is Rs 14,356.84 crore, says PNB', 'PNB control-environment context.', 'PNB', 'pre-merger', [L('pnb', 'M1', 'context')]),
  ev('E15', 'F', 'RBI press release', '2019-01-31', 'Banks removed from PCA framework', 'OBC removed from the PCA framework.', 'OBC', 'pre-merger', [L('pnb', 'M5', 'context')]),
  ev('E16', 'C', 'Business Today', '2019-08-30', 'Canara Bank, Syndicate Bank merge to become 4th largest PSB', "Scale and the government's 'similar culture' rationale.", 'Government', 'pre-merger', [L('canara', 'M4', 'culture')]),
  ev('E17', 'C', 'Business Standard', '2019-12-07', '30 committees monitoring the Canara-Syndicate merger process', 'About 30 committees incl. an HR committee; selected CGM arithmetic; core banking versions 10.2 vs 11.6.', 'Canara', 'pre-merger', [L('canara', 'M1', 'structure'), L('canara', 'M2', 'a1'), L('canara', 'M3', 'cc'), L('canara', 'M5', '2', 'partial'), L('canara', 'M5', '4', 'partial')]),
  ev('E18', 'T', 'The News Minute', '2019-09-04', 'Why bank unions in coastal Karnataka are upset with mergers', 'Union opposition, identity-loss concern and founding histories.', 'Unions', 'pre-merger', [L('canara', 'M4', 'culture'), L('canara', 'M5', '11', 'signal')]),
  ev('E19', 'F', 'Business Standard (PTI)', '2020-04-01', 'South Canara loses two more banks with merger', 'Syndicate origins and Vijaya founding history.', 'Syndicate', '0–12m', [L('canara', 'M4', 'culture'), L('bob', 'M4', 'culture')]),
  ev('E20', 'T', 'The Hindu via inkl', '2020-04-15', 'Coast losing credit of being cradle of banking industry', 'Staff adjustment concerns and regional identity.', 'Syndicate', '0–12m', [L('canara', 'M4', 'culture')]),
  ev('E21', 'T', 'Moneylife', '2020-12-01', 'The PSB mega-mergers: raw wounds at all levels – Part 2', "Sector-wide critique by a former union leader; generic attribution and 'it is learnt' language.", 'Sector', '0–12m', [L('canara', 'M5', '9', 'negative')], { weak: true, rationale: 'Weak attribution — tagged T; cannot be used as a deal-specific fact without corroboration. Generates an evidence-needed prompt only.' }),
  ev('E22', 'C', 'Business Today', '2021-05-24', "This bank's IFSC codes to be disabled from July 1", 'Syndicate IFSC code deactivation.', 'Canara', '12–36m', [L('canara', 'M2', 'a1')]),
  ev('E23', '—', 'The Morning Context', '2022-03-14', 'Canara Bank is a house divided', 'Paywalled — headline only; content cannot be inspected.', 'Canara', 'later', [L('canara', 'M4', 'culture', 'negative')], { accessible: false, rationale: 'Inaccessible lead — excluded from scoring; seek accessible corroboration.' }),
  ev('E24', 'F', 'Moneylife', '2019-08-30', '10 banks merged to create four large banks; unions call for protest', 'UFBU demonstrations; event severity, duration and impact not supplied.', 'Unions', 'pre-merger', [L('pnb', 'M5', '11', 'signal')]),
  ev('E25', 'C', 'Business Standard', '2019-09-04', 'BoB to share its merger experience with 10 PSBs', 'Peer knowledge-sharing claim.', 'BoB', '0–12m', [L('bob', 'M3', 'context')]),
  ev('E26', 'F', 'Encyclopaedia Britannica', '—', 'Chrysler: From Daimler to Stellantis', 'Merger completion date and later sale; course-case date check.', 'Daimler–Chrysler', 'n/a', []),
  ev('K1', 'C', 'Kotak Mahindra Bank', '2016-07-01', 'Annual Report FY2015–16 — technology integration', 'Evaluation of both systems, source-data mapping, validation, upload, UAT, phased core-banking roll-out to ING Vysya branches, One Team Helpdesk.', 'Kotak', '0–12m', [L('kotak', 'M2', 'a1'), L('kotak', 'M3', 'cc'), L('kotak', 'M5', '10', 'positive')], { url: 'https://www.kotak.bank.in/content/dam/Kotak/investor-relation/Financial-Result/Annual-Reports/FY-2016/kotak-mahindra-bank/Kotak_Mahindra_Bank_Limited_FY16.pdf' }),
  ev('K2', 'C', 'Kotak Mahindra Bank', '2016-07-01', 'Annual Report FY2015–16 — HR integration', "Training for 6,500+ employees, culture harmonisation, PULSE survey, cross-pollination, temporary 'bank in a bank', phased organisational design.", 'Kotak', '0–12m', [L('kotak', 'M3', 'cc'), L('kotak', 'M5', '6', 'positive'), L('kotak', 'M5', '8', 'positive'), L('kotak', 'M4', 'culture')], { url: 'https://www.kotak.bank.in/content/dam/Kotak/investor-relation/Financial-Result/Annual-Reports/FY-2016/kotak-mahindra-bank/Kotak_Mahindra_Bank_Limited_FY16.pdf' }),
  ev('K3', 'C', 'Kotak / ING Vysya', '2014-11-20', 'Kotak Mahindra Bank and ING Vysya Bank announce merger', 'Transaction rationale; statement that both organizations had strong cultures.', 'Kotak', 'pre-merger', [L('kotak', 'M4', 'culture')]),
  ev('K4', 'F', 'ING', '2015-04-07', 'ING Vysya Bank completes merger with Kotak Mahindra Bank', 'Merger completion and combined entity description.', 'ING', '0–12m', [L('kotak', 'M2', 'context')]),
  ev('K5', 'T', 'The Economic Times', '2014-11-22', 'ING Vysya–Kotak merger: integration could be a big challenge', 'Contemporaneous employee/union and cultural-integration concerns.', 'ING Vysya staff', 'pre-merger', [L('kotak', 'M5', '11', 'signal')]),
  ev('K6', 'T', 'Business Standard / PTI', '2015-01-03', 'ING Vysya Bank staff concerned over merger with Kotak', 'Employee concerns about service conditions and pension arrangements.', 'ING Vysya staff', 'pre-merger', [L('kotak', 'M5', '9', 'context')]),
  ev('K7', 'T', 'Business Today', '2016-01-23', 'Kotak Mahindra scales up its footprint with the acquisition of ING Vysya', 'Management acknowledgement that IT and people integration remained challenging.', 'Kotak', '0–12m', [L('kotak', 'M5', '7', 'partial')]),
  ev('K8', 'T', 'The Economic Times', '2017-06-01', 'Why the Kotak-ING Vysya bank merger has not been as inexpensive as believed', 'Technology/customer-related issues and an IMO/steering structure; retrospective management account.', 'Kotak', '12–36m', [L('kotak', 'M5', '7', 'partial'), L('kotak', 'M3', 'context')]),
]

const mods = (o: Partial<CaseData['modifiers']>): CaseData['modifiers'] => ({ ownership: 'Public sector; government pay regime', regulatory: 'Standard', platformOverlap: 'Different core banking platforms', footprint: 'Multi-regional', shocks: 'None recorded', ...o })

export const CASES: CaseData[] = [
  {
    id: 'canara', name: 'Canara–Syndicate', short: 'Canara', entities: ['Canara Bank', 'Syndicate Bank'], anchor: 'Canara Bank', effectiveDate: '2020-04-01', route: 'Government-led PSB amalgamation',
    modifiers: mods({ platformOverlap: 'Same vendor, different CBS versions (10.2 vs 11.6)', footprint: 'Both founded in coastal Karnataka; strong regional identity' }),
    m1: { banks: [{ bank: 'Canara Bank', dims: {} }, { bank: 'Syndicate Bank', dims: {} }], hierarchyFlag: { note: 'Selected CGM arithmetic (E17) raises a senior-post mapping question; post/grade structures may not map one-to-one.', evidence: ['E17'] }, note: 'E16/E17/E19 are insufficient for a five-dimension comparison.' },
    m2: { activities: [{ id: 'a1', name: 'Core-banking migration of Syndicate onto the Canara environment (CBS 10.2 vs 11.6) and IFSC deactivation', type: 'sequential', stage: 'completed', evidence: ['E17', 'E22'] }], note: 'Consistent with a one-way migration dependency. No evidence of mutual process redesign.' },
    m3: { cc: 2, evidence: ['E17'], rationale: 'About 30 committees and an HR committee are announced. Balanced representation, decision authority, utilisation, feedback loops and issue-resolution effectiveness are not evidenced — basic architecture only.' },
    m4: { cultures: [{ bank: 'Canara Bank', quadrant: null, strength: null, evidence: [] }, { bank: 'Syndicate Bank', quadrant: null, strength: null, evidence: [] }], note: 'Identity salience is visible; culture quadrant and strength are not measurable from supplied evidence.' },
    m5: { note: 'Resistance threshold not met on evidence supplied.' },
    hypotheses: [{ text: 'Identity-loss risk for Syndicate staff and the coastal-Karnataka franchise', module: 'M4', grade: 'C', evidence: ['E16', 'E18', 'E19', 'E20'], optionTriggers: ['C', 'F'] }],
    gaps: ['Committee membership and decision rights', 'Meeting cadence, actions and issue closure', 'Actual platform migration plan and completion date', 'Employee and customer disruption data', 'Comparable pre-merger structure data (org charts, grade maps, delegation matrices)'],
    alternatives: [
      { title: 'Joint process-design groups with equal legacy representation', benefit: 'Stronger legitimacy and learning', tradeoff: 'Slower and resource intensive' },
      { title: 'Centralised integration office with explicit decision rights and local escalation', benefit: 'Faster standardisation', tradeoff: 'Risks perceived anchor dominance and loss of local knowledge' },
      { title: 'Phased migration with readiness gates and customer/employee feedback', benefit: 'Limits cut-over risk', tradeoff: 'Extends dual-running costs and uncertainty' },
    ],
    dealDiagnostic: 'Sequential technology-integration demand; the available coordination architecture is basic relative to that demand. Senior-post mapping and identity preservation require investigation.',
  },
  {
    id: 'bob', name: 'BoB–Vijaya–Dena', short: 'BoB', entities: ['Bank of Baroda', 'Vijaya Bank', 'Dena Bank'], anchor: 'Bank of Baroda', effectiveDate: '2019-04-01', route: 'Government-led PSB amalgamation',
    modifiers: mods({ regulatory: 'Dena Bank under RBI PCA (E3) — urgency modifier, not an execution outcome', footprint: 'Gujarat (BoB, Dena) + coastal Karnataka (Vijaya)' }),
    m1: { banks: [{ bank: 'Bank of Baroda', dims: {} }, { bank: 'Vijaya Bank', dims: {} }, { bank: 'Dena Bank', dims: {} }], note: 'E4 reports office-hour alignment and branch rationalisation, but not comparable bank-level 1–5 values. Prior distance of 0.8 withdrawn.' },
    m2: { activities: [
      { id: 'a1', name: 'Migration of former Vijaya customers/branches; application and data-centre consolidation', type: 'sequential', stage: 'completed', evidence: ['E6'] },
      { id: 'a2', name: 'Branch integration of Dena and Vijaya into BoB', type: 'sequential', stage: 'completed', evidence: ['E7'] },
      { id: 'a3', name: 'Branch rationalisation and office-hour alignment', type: 'sequential', stage: 'completed', evidence: ['E4'] },
    ], note: 'Target-to-anchor migration and harmonisation. No evidence that both legacy banks changed each other’s processes.' },
    m3: { cc: 3, evidence: ['E4', 'E5', 'E6'], rationale: 'Buddy branches, town halls, pulse surveys, 3+3 legacy CGMs among 15, FAQs/redressal cell and a technology partner are visible. Independent evidence of frequency, issue closure and effectiveness is limited; E5 is a single mixed company/third-party article. Score 3, not 5.' },
    m4: { cultures: [{ bank: 'Bank of Baroda', quadrant: null, strength: null, evidence: [] }, { bank: 'Vijaya Bank', quadrant: null, strength: null, evidence: [] }, { bank: 'Dena Bank', quadrant: null, strength: null, evidence: [] }], note: 'One former Vijaya employee quotation (E4), heritage museums (E5), protests and founding histories do not establish organization-wide quadrant or strength.' },
    m5: { note: 'Several documented positive signals, but fewer than seven fully assessable indicators. One-day strike call = signal only.' },
    hypotheses: [{ text: 'Vijaya subculture / identity concern after absorption', module: 'M4', grade: 'C', evidence: ['E4', 'E5', 'E19'], optionTriggers: ['B', 'C', 'F'] }],
    gaps: ['Comparable five-dimension structural profiles for BoB, Vijaya and Dena', 'Mandate and authority of the legacy-CGM representation', 'Issue-closure records for the redressal cell', 'Attribution of exits to integration', 'Multi-source culture evidence for each bank'],
    alternatives: [
      { title: 'Preserve deliberately: retain selected Vijaya regional leadership and heritage for a defined period', benefit: 'Protects regional franchise and employee legitimacy', tradeoff: 'Two-tier culture; slower harmonisation' },
      { title: 'Blend: cross-legacy leadership and shared rituals with real decision authority', benefit: 'Builds shared identity', tradeoff: 'Slow, expensive, vulnerable to tokenism' },
      { title: 'Independent, legacy-segmented pulse surveys with transparent issue closure', benefit: 'Early warning on subculture conflict', tradeoff: 'Survey fatigue; politically sensitive results' },
    ],
    dealDiagnostic: 'Sequential integration demand with a one-point coordination gap after the three-entity modifier. Overall risk cannot be ranked: structural, cultural and execution lenses are NA.',
  },
  {
    id: 'pnb', name: 'PNB–OBC–UBI', short: 'PNB', entities: ['Punjab National Bank', 'Oriental Bank of Commerce', 'United Bank of India'], anchor: 'Punjab National Bank', effectiveDate: '2020-04-01', route: 'Government-led PSB amalgamation',
    modifiers: mods({ shocks: 'COVID-19 during integration', regulatory: 'OBC removed from PCA (E15); PNB control-environment context (E14)', footprint: 'North (PNB, OBC) + East (UBI)' }),
    m1: { banks: [{ bank: 'Punjab National Bank', dims: {} }, { bank: 'Oriental Bank of Commerce', dims: {} }, { bank: 'United Bank of India', dims: {} }], note: 'E9–E13 provide scale, team and migration facts, not comparable five-dimension structural profiles.' },
    m2: { activities: [
      { id: 'a1', name: 'IT integration of OBC and UBI branches into PNB', type: 'sequential', stage: 'completed', evidence: ['E11'] },
      { id: 'a2', name: 'HR integration and mapping onto PNB structure', type: 'sequential', stage: 'planned', evidence: ['E9'] },
    ], note: 'Cross-bank team representation is coordination evidence, not proof of reciprocal redesign.' },
    m3: { cc: 3, evidence: ['E10', 'E9'], rationale: '34 functional teams with two members from each bank; merit-based HR integration software and peer review. Decision rights, actual cadence, issue closure and independent effectiveness are not available. Score 3.' },
    m4: { cultures: [{ bank: 'Punjab National Bank', quadrant: null, strength: null, evidence: [] }, { bank: 'Oriental Bank of Commerce', quadrant: null, strength: null, evidence: [] }, { bank: 'United Bank of India', quadrant: null, strength: null, evidence: [] }], note: 'No multi-source behavioural evidence maps each bank on both Daft axes.' },
    m5: { note: 'Demonstrations (E24): duration and impact not established; no threshold event.' },
    hypotheses: [{ text: 'People-integration tension over HR mapping and perceived discrimination', module: 'M4', grade: 'C', evidence: ['E9', 'E12'], optionTriggers: ['E', 'F'] }],
    gaps: ['Decision rights and cadence of the 34 functional teams', 'Outcome evidence for HR mapping fairness', 'Comparable structural profiles for three legacy banks', 'Employee/customer disruption during COVID-period migration'],
    alternatives: [
      { title: 'Two-stage integration of process domains to reduce simultaneous three-way load', benefit: 'Lower coordination load; clearer learning', tradeoff: 'Longer timeline; temporary dual systems' },
      { title: 'Independent feedback: legacy-segmented grievance metrics with published closure', benefit: 'Early warning on fairness concerns', tradeoff: 'Privacy and survey-fatigue risks' },
      { title: 'Transparent post-mapping criteria with appeals', benefit: 'Reduces perceived favouritism', tradeoff: 'Cost; litigation risk if criteria are opaque' },
    ],
    dealDiagnostic: 'Three-way sequential integration demand with developing coordination capacity and a one-point gap. Limited evidence on outcomes remains the central concern.',
  },
  {
    id: 'kotak', name: 'Kotak–ING Vysya', short: 'Kotak', comparator: true, entities: ['Kotak Mahindra Bank', 'ING Vysya Bank'], anchor: 'Kotak Mahindra Bank', effectiveDate: '2015-04-01', route: 'Voluntary private-bank merger',
    modifiers: mods({ ownership: 'Private sector; market pay regime', platformOverlap: 'Integrated technology solution selected after evaluating both systems', footprint: 'Pan-India; ING Vysya strong in South India' }),
    m1: { banks: [{ bank: 'Kotak Mahindra Bank', dims: {} }, { bank: 'ING Vysya Bank', dims: {} }], note: 'Sources describe integration but do not provide comparable five-dimension scores for both banks.' },
    m2: { activities: [{ id: 'a1', name: 'Phased roll-out of the selected core banking system to ING Vysya branches (data mapping, validation, UAT)', type: 'sequential', stage: 'completed', evidence: ['K1'] }], note: 'Predominantly target migration; joint evaluation does not by itself prove reciprocal operating redesign.' },
    m3: { cc: 4, evidence: ['K1', 'K2'], rationale: "Training for 6,500+ employees, culture harmonisation, PULSE survey, cross-pollination, temporary 'bank in a bank', One Team Helpdesk and phased design — balanced transition mechanisms with documented use. Company self-reporting limits confidence. 4/5 provisional." },
    m4: { cultures: [{ bank: 'Kotak Mahindra Bank', quadrant: null, strength: null, evidence: [] }, { bank: 'ING Vysya Bank', quadrant: null, strength: null, evidence: [] }], note: "The announcement claims both had strong cultures; no independent multi-source classification on Daft's two axes." },
    m5: { note: 'Positive: training, survey, helpdesk, phased integration, UAT. Contrary: employee uncertainty before close; IT/people integration challenging later. Mapping provisional.' },
    hypotheses: [],
    gaps: ['Independent corroboration of company-reported HR integration', 'Comparable structural data for both banks', 'Attrition and service-disruption data attributable to integration', 'Full eleven-indicator M5 assessment'],
    alternatives: [
      { title: 'Use as a comparator for coordination design, not as a low-risk benchmark', benefit: 'Tests the unchanged engine outside PSB route', tradeoff: 'Cannot validate thresholds alone' },
      { title: 'Collect independent employee-review and attrition data', benefit: 'Corroborates self-reported mechanisms', tradeoff: 'Public review data is noisy and selective' },
      { title: 'Complete all five modules under unchanged rules', benefit: 'Prerequisite to a generalizability claim', tradeoff: 'Requires structural/HR material not yet sourced' },
    ],
    dealDiagnostic: 'Comparator candidate: structured coordination (CC 4 vs required 3, no gap) and phased migration are documented, but structural, cultural and execution lenses remain NA — validation pending.',
  },
]

export const NEW_CASE = (id: string): CaseData => ({
  id, name: 'New case', short: 'New', entities: ['Acquirer', 'Target'], anchor: 'Acquirer', effectiveDate: '', route: 'Voluntary private merger',
  modifiers: mods({ ownership: '', regulatory: '', platformOverlap: '', footprint: '', shocks: '' }),
  m1: { banks: [{ bank: 'Acquirer', dims: {} }, { bank: 'Target', dims: {} }], note: '' },
  m2: { activities: [], note: '' }, m3: { cc: null, evidence: [], rationale: '' },
  m4: { cultures: [{ bank: 'Acquirer', quadrant: null, strength: null, evidence: [] }, { bank: 'Target', quadrant: null, strength: null, evidence: [] }], note: '' },
  m5: { note: '' }, hypotheses: [], gaps: ['Everything — add evidence to begin'], alternatives: [], dealDiagnostic: 'No evidence yet: every module is NA. Missing evidence is never treated as low risk.',
})

export const AI_LOG: AILogEntry[] = [
  { id: 'L1', date: '2026-11', member: 'Group 10', tool: 'ChatGPT (revision session)', purpose: 'Review the midterm report against the faculty evaluation; identify contradictions and required revisions', contribution: 'Issue inventory, revised methodology, consistency review', disposition: 'Accepted with team review required', verification: 'Source documents inspected; scoring decisions subject to team confirmation' },
  { id: 'L2', date: '2026-11', member: 'Group 10', tool: 'ChatGPT (revision session)', purpose: 'Clarify M1–M5 decision rules, evidence thresholds, NA handling and aggregation', contribution: 'Draft anchors and scoring logic', disposition: 'Modified to preserve original course frameworks; new safeguards labelled', verification: 'To be checked against the prescribed Daft & Uppal edition' },
  { id: 'L3', date: '2026-11', member: 'Group 10', tool: 'ChatGPT web research', purpose: 'Find public sources for Kotak–ING Vysya and assess the Gray Ark URL', contribution: 'Source leads and summaries', disposition: 'Used selectively; Gray Ark reference rejected (no record of team use)', verification: 'Pages to be reopened and excerpts captured' },
  { id: 'L4', date: '2026-12-08', member: 'Rahul Mahawar', tool: 'Claude (Anthropic)', purpose: 'Write the master build prompt from the revised report; build this web app (React/TypeScript) implementing the frozen rubric', contribution: 'App code, engine functions, seed data from Appendices B–D', disposition: 'Accepted pending team review of every rule and seed value', verification: 'Stress-Test Lab and AT-08 recompute run; team to re-check against the report' },
  { id: 'L6', date: '2026-12-09', member: 'Rahul Mahawar', tool: 'Claude (Anthropic)', purpose: 'Upgrade to v3: two-bank assessment, browser document extraction (pdf.js/mammoth, rule lexicon), evidence-backed M1, feasibility verdict, redesign simulator, report', contribution: 'Code, rules and tests; sample documents are fictional', disposition: 'Accepted pending team review', verification: '27 automated checks (stress, acceptance, v3) + end-to-end browser run' },
  { id: 'L5', date: '—', member: 'Group 10', tool: 'Not documented', purpose: 'Historical dashboard development and evidence extraction (midterm MVP)', contribution: 'Cannot be reconstructed from supplied records', disposition: 'Pending reconstruction', verification: 'Members to supply actual chat logs / version history' },
]

export const seedPack = (): Pack => ({
  version: RUBRIC_VERSION,
  sourcePack: SOURCE_PACK_VERSION,
  cases: JSON.parse(JSON.stringify(CASES)).map((c: CaseData) => ({ ...c, kind: 'library' })),
  evidence: JSON.parse(JSON.stringify(EVIDENCE)),
  conflicts: [['E16', 'E18']],
  aiLog: JSON.parse(JSON.stringify(AI_LOG)),
})

export const OPTIONS = [
  { id: 'A', name: 'Absorb fast', problem: 'Use one rulebook, brand and operating model quickly.', benefit: 'Clear authority; faster standardisation and control convergence.', tradeoff: 'Identity loss, local customer attrition, resistance and talent exits.', when: 'Legacy practices create material control risk, cultural identity is not a major franchise asset, and transition support is funded.' },
  { id: 'B', name: 'Preserve deliberately', problem: 'Retain selected heritage symbols, regional leadership, local-language staffing or customer-facing practices for a defined period.', benefit: 'Protects regional franchise and employee legitimacy; lowers symbolic loss.', tradeoff: 'Two-tier culture, slower harmonisation, perceived unequal treatment.', when: 'Local identity demonstrably supports customer trust or talent retention; specify sunset/review dates and non-negotiable controls.' },
  { id: 'C', name: 'Blend', problem: 'Create cross-legacy leadership, shared rituals and joint redesign of selected processes.', benefit: 'Builds legitimacy and shared identity; surfaces good practices from both sides.', tradeoff: 'Slow, expensive and vulnerable to token representation.', when: 'Both cultures have valuable capabilities and target leaders have real decision authority.' },
  { id: 'D', name: 'Transitional delegation', problem: 'Retain selected legacy branch approval limits temporarily with one escalation path and a sunset date.', benefit: 'Protects decision speed while avoiding abrupt loss of local knowledge.', tradeoff: 'Inconsistent credit risk and control leakage if legacy limits differ.', when: 'Only after mapping old/new delegation, risk appetite, audit controls and a dated convergence plan.' },
  { id: 'E', name: 'Two-stage integration', problem: 'Integrate two entities/process domains first, then the third.', benefit: 'Reduces simultaneous coordination load; clarifies learning.', tradeoff: 'Longer timeline, prolonged uncertainty, temporary dual systems.', when: 'Complex three-way integrations where sequencing is regulatorily and operationally feasible.' },
  { id: 'F', name: 'Independent feedback', problem: 'Legacy-bank segmented pulse surveys, grievance metrics and transparent issue-closure reporting.', benefit: 'Early warning on trust, fairness and subculture conflict.', tradeoff: 'Survey fatigue, privacy concerns, politically sensitive results.', when: 'Employee identity or fairness risks are material; ensure independent administration, anonymity and visible action.' },
  { id: 'G', name: 'Transparent post-mapping', problem: 'Clear post/grade criteria, external assessment where appropriate, redeployment to subsidiaries/new verticals.', benefit: 'Reduces perceived favouritism and unresolved senior-role conflict.', tradeoff: 'Cost, talent loss, litigation or morale damage if criteria are opaque.', when: 'Legacy hierarchy overlap is evidenced; publish criteria, appeals and transition support.' },
]

/** Expected results from the revised report (Appendix B) — used by AT-08. */
export const EXPECTED: Record<string, { m1: string; m2: string; cc: number; required: number; gap: number; m4: string; m5: string; overall: string }> = {
  bob: { m1: 'NA', m2: 'sequential', cc: 3, required: 4, gap: 1, m4: 'NA', m5: 'NA', overall: 'NA / Provisional' },
  pnb: { m1: 'NA', m2: 'sequential', cc: 3, required: 4, gap: 1, m4: 'NA', m5: 'NA', overall: 'NA / Provisional' },
  canara: { m1: 'NA', m2: 'sequential', cc: 2, required: 3, gap: 1, m4: 'NA', m5: 'NA', overall: 'NA / Provisional' },
  kotak: { m1: 'NA', m2: 'sequential', cc: 4, required: 3, gap: 0, m4: 'NA', m5: 'NA', overall: 'NA / Provisional' },
}
