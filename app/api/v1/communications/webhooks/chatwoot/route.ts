import { NextResponse } from 'next/server'
import {
  getRequestHeader,
  LEGACY_WEBXXL_REQUEST_HEADERS,
  WEBSTAR_REQUEST_HEADERS,
} from '@/lib/http/webstar-request-headers'
import { COMMS_WEBHOOK_REPLAY_TOLERANCE_SECONDS, isChatwootWebhookIngestEnabled } from '@/config/comms-backend'
import { ingestChatwootWebhook } from '@/lib/platform/comms/webhook-ingest-service'
import { commsResultHttpStatus } from '@/lib/platform/comms/comms-api-map'

export async function POST(request: Request) {
  if (!isChatwootWebhookIngestEnabled()) {
    return NextResponse.json(
      { code: 'NOT_CONFIGURED', message: 'Chatwoot webhook ingest disabled' },
      { status: 503 },
    )
  }
  const relaySecret = process.env.COMMS_CHATWOOT_RELAY_SECRET ?? null
  if (!relaySecret) {
    return NextResponse.json(
      { code: 'NOT_CONFIGURED', message: 'Chatwoot relay secret not configured' },
      { status: 503 },
    )
  }

  const rawBody = await request.text()
  const signatureHeader = getRequestHeader(
    request,
    WEBSTAR_REQUEST_HEADERS.chatwootSignature,
    LEGACY_WEBXXL_REQUEST_HEADERS.chatwootSignature,
  )
  const timestampHeader = getRequestHeader(
    request,
    WEBSTAR_REQUEST_HEADERS.chatwootTimestamp,
    LEGACY_WEBXXL_REQUEST_HEADERS.chatwootTimestamp,
  )
  const clientIdempotencyKey = request.headers.get('x-idempotency-key')
  const providerInstanceId = process.env.CHATWOOT_PROVIDER_INSTANCE_ID ?? 'chatwoot_staging_infra02'

  const result = await ingestChatwootWebhook({
    providerInstanceId,
    rawBody,
    signatureHeader,
    timestampHeader,
    relaySecret,
    clientIdempotencyKey,
    toleranceSeconds: COMMS_WEBHOOK_REPLAY_TOLERANCE_SECONDS,
  })
  if (!result.ok) {
    return NextResponse.json({ code: result.code, message: result.message }, { status: commsResultHttpStatus(result.code) })
  }
  return NextResponse.json({
    receipt: result.value,
    note: 'CRM processing remains PENDING until trusted worker processCommsWebhookReceiptById runs (worker not activated in COMMS-06A).',
  })
}
