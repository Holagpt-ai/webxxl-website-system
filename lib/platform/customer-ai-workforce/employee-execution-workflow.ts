import { isCustomerAiWorkforceEnabled } from '@/config/customer-ai-workforce'
import { isWorkflowEnqueueEnabled } from '@/config/workflow-backend'
import { enqueueWorkflowJob } from '@/lib/platform/workflow/enqueue-service'

export function isCustomerAiEmployeeWorkflowEnqueueEnabled(): boolean {
  return isCustomerAiWorkforceEnabled() && isWorkflowEnqueueEnabled()
}

export async function maybeEnqueueCustomerAiEmployeeExecution(input: {
  executionRecordId: string
  customerAccountId: string
  employeeId: string
  managedSiteId?: string | null
  idempotencyKey: string
  requestFingerprint: string
}): Promise<{ queued: boolean; workflowJobId?: string; reason?: string }> {
  if (!isCustomerAiEmployeeWorkflowEnqueueEnabled()) {
    return { queued: false, reason: 'enqueue_disabled' }
  }

  const enqueue = await enqueueWorkflowJob({
    jobKind: 'CUSTOMER_AI_EMPLOYEE_EXECUTE',
    customerAccountId: input.customerAccountId,
    managedSiteId: input.managedSiteId ?? null,
    correlationId: input.executionRecordId,
    sourceType: 'CustomerAiExecutionRecord',
    sourceId: input.executionRecordId,
    sourceRevisionHash: input.requestFingerprint,
    idempotencyKey: `customer-ai-execute:${input.customerAccountId}:${input.idempotencyKey}`,
    payloadRef: {
      executionRecordId: input.executionRecordId,
      employeeId: input.employeeId,
      externalEffects: false,
    },
  })

  if (!enqueue.ok) {
    return { queued: false, reason: enqueue.message ?? enqueue.error }
  }
  return { queued: true, workflowJobId: enqueue.value.id }
}