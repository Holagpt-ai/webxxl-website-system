import { NextResponse } from 'next/server'
import {
  getRequestHeader,
  LEGACY_WEBXXL_REQUEST_HEADERS,
  WEBSTAR_REQUEST_HEADERS,
} from '@/lib/http/webstar-request-headers'
import { ingestFirstPartyConversionEvent } from '@/lib/platform/analytics/capture/ingest-service'
import { readCaptureRequestBody } from '@/lib/platform/analytics/capture/read-body'
import type { CaptureEventBody } from '@/lib/platform/analytics/capture/validate-payload'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const bodyRead = await readCaptureRequestBody(request)
  if (!bodyRead.ok) {
    return NextResponse.json({ code: bodyRead.code, message: bodyRead.message }, { status: 413 })
  }
  const rawBody = bodyRead.rawBody
  let parsed: CaptureEventBody
  try {
    parsed = rawBody ? (JSON.parse(rawBody) as CaptureEventBody) : {}
  } catch {
    return NextResponse.json({ code: 'INVALID_JSON', message: 'Invalid JSON body' }, { status: 400 })
  }
  const result = await ingestFirstPartyConversionEvent({
    publicKeyId: getRequestHeader(
      request,
      WEBSTAR_REQUEST_HEADERS.captureKey,
      LEGACY_WEBXXL_REQUEST_HEADERS.captureKey,
    ),
    idempotencyKeyHeader: request.headers.get('x-idempotency-key'),
    signatureHeader: getRequestHeader(
      request,
      WEBSTAR_REQUEST_HEADERS.signature,
      LEGACY_WEBXXL_REQUEST_HEADERS.signature,
    ),
    timestampHeader: getRequestHeader(
      request,
      WEBSTAR_REQUEST_HEADERS.timestamp,
      LEGACY_WEBXXL_REQUEST_HEADERS.timestamp,
    ),
    rawBody,
    parsed,
  })
  if (!result.ok) {
    return NextResponse.json({ code: result.code, message: result.message }, { status: result.status })
  }
  return NextResponse.json(
    { ok: true, eventId: result.eventId, duplicate: result.duplicate },
    { status: result.duplicate ? 200 : 201 },
  )
}
