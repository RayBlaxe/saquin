import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const preferredRegion = 'sin1'

const KEY = process.env.SUMOPOD_API_KEY ?? ''

function summarize(html: string) {
  const title = /<title>([^<]*)<\/title>/i.exec(html)?.[1] ?? null
  const code =
    /error code:?\s*(?:<[^>]+>\s*)*([0-9]{3,4})/i.exec(html)?.[1] ??
    /Error\s*([0-9]{4})/i.exec(html)?.[1] ??
    null
  const ray = /Ray ID:?\s*(?:<[^>]+>\s*)*([a-z0-9]+)/i.exec(html)?.[1] ?? null
  const body = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return { title, code, ray, snippet: body.slice(0, 300) }
}

async function probe(label: string, url: string, init: RequestInit) {
  try {
    const res = await fetch(url, { ...init, cache: 'no-store', signal: AbortSignal.timeout(10_000) })
    const text = await res.text()
    const isHtml = text.trimStart().startsWith('<')
    return {
      label,
      status: res.status,
      cfRay: res.headers.get('cf-ray'),
      cfMitigated: res.headers.get('cf-mitigated'),
      contentType: res.headers.get('content-type'),
      body: isHtml ? summarize(text) : text.slice(0, 300),
    }
  } catch (error) {
    return { label, error: String(error) }
  }
}

export async function GET() {
  const type = 'application/json'
  const body = JSON.stringify({
    order_id: `SAQ-DIAG-${Date.now()}`,
    amount: 15000,
    currency: 'IDR',
    expires_in_hours: 1,
    payment_method_type_code: 'QRIS',
  })
  const browserUa =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15'
  const results = [
    await probe('sandbox default', 'https://api-pay-sandbox.sumopod.com/api/v1/payments', {
      method: 'POST',
      headers: { 'Content-Type': type, 'X-Api-Key': KEY },
      body,
    }),
    await probe('sandbox browser UA', 'https://api-pay-sandbox.sumopod.com/api/v1/payments', {
      method: 'POST',
      headers: {
        'Content-Type': type,
        'X-Api-Key': KEY,
        'User-Agent': browserUa,
        Accept: 'application/json, text/plain, */*',
        Origin: 'https://saquin.vercel.app',
        Referer: 'https://saquin.vercel.app/',
      },
      body,
    }),
    await probe('live GET (sandbox key)', 'https://api-pay.sumopod.com/api/v1/payments', {
      method: 'GET',
      headers: { 'X-Api-Key': KEY },
    }),
  ]
  return NextResponse.json({ results })
}
