// Vercel serverless function: proposes candidate evidence from pasted text ONLY.
// The model never scores. The client re-validates every excerpt verbatim against the pasted text.
export const config = { runtime: 'edge' }

const SYSTEM = `You extract candidate evidence for a post-merger integration diagnostic (MERGEWISE) ONLY from the text provided.
Rules: Quote verbatim (exact substring of the text, max 300 chars). Never invent facts, sources, dates or URLs. Never assign final scores or ratings.
Mark interpretations as tag "I". Use tag "F" only for regulatory/official records, "C" for bank/government/partner claims, "T" for journalist/union/employee/analyst accounts.
Map each item to one module: M1 (structural dimensions: formalization, hierarchy, centralization, complexity, specialization), M2 (integration activity interdependence: pooled/sequential/reciprocal), M3 (coordination mechanisms: committees, teams, representation, decision rights, cadence, issue closure), M4 (culture: values, identity, subculture, practices), M5 (change execution indicators 1-11: 1 urgency,2 coalition,3 roadmap,4 change teams,5 sponsorship,6 participation,7 customer alignment,8 communication/training,9 fairness,10 feedback/issue resolution,11 resistance/disruption).
Return ONLY JSON: {"items":[{"excerpt":"...","entity":"...","tag":"F|C|T|I","module":"M1|M2|M3|M4|M5","target":"structure|<activity>|cc|culture|1..11","direction":"positive|negative|partial|signal|context","rationale":"..."}]}. If nothing relevant, return {"items":[]}.`

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'GET') {
    return json({ available: !!(process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY), provider: process.env.ANTHROPIC_API_KEY ? 'anthropic' : process.env.OPENAI_API_KEY ? 'openai' : null })
  }
  const { text, context } = await req.json().catch(() => ({ text: '' }))
  if (!text || typeof text !== 'string' || text.length > 20000) return json({ error: 'Provide 1–20,000 characters of source text.' }, 400)
  const user = `Case context: ${context ?? 'n/a'}\n\nSOURCE TEXT:\n"""${text}"""`
  try {
    let out = ''
    if (process.env.ANTHROPIC_API_KEY) {
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: process.env.AI_MODEL || 'claude-sonnet-4-5', max_tokens: 2000, system: SYSTEM, messages: [{ role: 'user', content: user }] }),
      })
      const d = await r.json()
      if (!r.ok) return json({ error: d?.error?.message || 'AI provider error' }, 502)
      out = d.content?.[0]?.text ?? ''
    } else if (process.env.OPENAI_API_KEY) {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
        body: JSON.stringify({ model: process.env.AI_MODEL || 'gpt-4o-mini', response_format: { type: 'json_object' }, messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: user }] }),
      })
      const d = await r.json()
      if (!r.ok) return json({ error: d?.error?.message || 'AI provider error' }, 502)
      out = d.choices?.[0]?.message?.content ?? ''
    } else {
      return json({ error: 'AI offline — no API key configured. Demo Mode active.' }, 503)
    }
    const m = out.match(/\{[\s\S]*\}/)
    const parsed = m ? JSON.parse(m[0]) : { items: [] }
    const items = (Array.isArray(parsed.items) ? parsed.items : []).filter((i: any) => typeof i?.excerpt === 'string' && text.includes(i.excerpt))
    return json({ items, rejected: (parsed.items?.length ?? 0) - items.length })
  } catch (e: any) {
    return json({ error: 'Could not parse AI output: ' + (e?.message ?? 'unknown') }, 502)
  }
}

function json(body: unknown, status = 200) { return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } }) }
