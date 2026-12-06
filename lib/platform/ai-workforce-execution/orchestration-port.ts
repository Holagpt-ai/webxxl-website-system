import type { AiWorkforcePreparationApprovalRecord } from '@/lib/platform/ai-workforce-execution/approval-records'
import type { AiWorkforcePreparation } from '@/lib/platform/ai-workforce-execution/types'

export type WorkforceOrchestrationPortKind = 'memory' | 'prisma'

export interface WorkforceOrchestrationPort {
  readonly kind: WorkforceOrchestrationPortKind
  nextId(): Promise<string>
  nextApprovalId?(): Promise<string>
  findPreparationById(id: string): Promise<AiWorkforcePreparation | null>
  findPreparationByIdempotency(customerAccountId: string, idempotencyKey: string): Promise<AiWorkforcePreparation | null>
  savePreparation(preparation: AiWorkforcePreparation): Promise<void>
  getApproval(id: string): Promise<AiWorkforcePreparationApprovalRecord | null>
  saveApproval(approval: AiWorkforcePreparationApprovalRecord): Promise<void>
  bindApprovalAndPreparationAtomic?(input: {
    approvalId: string
    customerAccountId: string
    preparationId: string
    actionHash: string
    decision: 'APPROVED' | 'REJECTED'
    at: Date
    preparationUpdate: Pick<
      AiWorkforcePreparation,
      'status' | 'approvalId' | 'approverUserId' | 'workflow' | 'coverageState'
    >
  }): Promise<
    | { ok: true; approval: AiWorkforcePreparationApprovalRecord }
    | { ok: false; code: string; message: string }
  >
  consumeApprovalAtomic(input: {
    approvalId: string
    customerAccountId: string
    preparationId: string
    actionHash: string
    decision: 'APPROVED' | 'REJECTED'
    at: Date
  }): Promise<
    | { ok: true; approval: AiWorkforcePreparationApprovalRecord }
    | { ok: false; code: string; message: string }
  >
  isAccountPaused(customerAccountId: string): Promise<boolean>
  upsertAccountPause(input: {
    customerAccountId: string
    active: boolean
    reason?: string
    setByUserId: string
    updatedAt: Date
  }): Promise<void>
  periodUsageSubunits(customerAccountId: string, periodKey: string): Promise<number>
  reserveBudgetAtomic(input: {
    customerAccountId: string
    periodKey: string
    idempotencyKey: string
    requestFingerprint: string
    amountSubunits: number
    hardCeilingSubunits: number
  }): Promise<{ ok: true } | { ok: false; code: string; message: string }>
}