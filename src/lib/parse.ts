// Browser-only file parsing with free, open-source libraries (pdf.js, mammoth). Nothing leaves the browser.
import { textToUnits, type Unit } from './extract'

export async function parseFile(file: File): Promise<{ units: Unit[]; label: 'page' | 'paragraph'; chars: number }> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    const pdfjs = await import('pdfjs-dist')
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
    const units: Unit[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const tc = await page.getTextContent()
      const text = tc.items.map((it: any) => ('str' in it ? it.str + (it.hasEOL ? '\n' : ' ') : '')).join('')
      if (text.trim()) units.push({ ref: `p. ${i}`, text })
    }
    if (!units.length) throw new Error('No selectable text found — this PDF looks scanned. Run free OCR (e.g. ocrmypdf) first, or upload a text version.')
    return { units, label: 'page', chars: units.reduce((a, u) => a + u.text.length, 0) }
  }
  if (name.endsWith('.docx')) {
    const mammoth: any = await import('mammoth/mammoth.browser.min.js')
    const { value } = await (mammoth.default ?? mammoth).extractRawText({ arrayBuffer: await file.arrayBuffer() })
    const r = textToUnits(value)
    return { ...r, chars: value.length }
  }
  if (name.endsWith('.txt') || name.endsWith('.md') || file.type.startsWith('text/')) {
    const text = await file.text()
    const r = textToUnits(text)
    return { ...r, chars: text.length }
  }
  throw new Error('Unsupported file type — upload PDF, DOCX or TXT.')
}
