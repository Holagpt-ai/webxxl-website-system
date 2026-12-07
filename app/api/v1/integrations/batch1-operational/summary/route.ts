import { NextResponse } from 'next/server'
import { AuthError } from '@/lib/portal/authz'
import { buildBatch1OperationalProviderSummary } from '@/lib/platform/integration-execution/batch1-operational-providers'
import {
  Batch1IntegrationApiError,
  requireBatch1OperationalApiActor,
} from '@/lib/platform/integration-execution/batch1-route-auth'

export async function GET() {
  try {
    const actor = await requireBatch1OperationalApiActor()
    const summary = await buildBatch1OperationalProviderSummary(actor.customerAccountId)
    return NextResponse.json(summary, { status: 200 })
  } catch (error) {
    if (error instanceof Batch1IntegrationApiError) {
      return NextResponse.json({ code: error.code, message: error.message }, { status: error.status })
    }
    if (error instanceof AuthError) {
      return NextResponse.json({ code: 'UNAUTHORIZED', message: 'Unauthorized' }, { status: 401 })
    }
    console.error('batch1 operational summary failed', error)
    return NextResponse.json({ code: 'INTERNAL_ERROR', message: 'Batch 1 summary failed' }, { status: 500 })
  }
}