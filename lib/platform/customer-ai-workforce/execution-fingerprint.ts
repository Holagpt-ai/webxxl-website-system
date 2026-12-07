import { createHash } from 'node:crypto'
import type { RunCustomerAiEmployeeTaskInput } from '@/lib/platform/customer-ai-workforce/employee-execution-service'

export function buildCustomerAiExecutionRequestFingerprint(
  input: RunCustomerAiEmployeeTaskInput,
  serverDataClassification: string,
): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        customerAccountId: input.customerAccountId,
        employeeId: input.employeeId,
        managedSiteId: input.managedSiteId ?? null,
        actorUserId: input.actorUserId,
        taskKind: input.taskKind,
        toolKey: input.toolKey ?? null,
        locale: input.locale ?? 'en',
        approvalId: input.approvalId ?? null,
        serverDataClassification,
        inputPayload: input.inputPayload ?? {},
      }),
    )
    .digest('hex')
}