import type { WorkflowJobKind } from '@/lib/platform/workflow/types'
import type { HandlerExecutionContext, HandlerExecutionResult } from '@/lib/platform/workflow/types'
import { executeCommsReceiptWorkflow } from '@/lib/platform/workflow/handlers/comms-receipt'
import { executeMarketingFollowUpWorkflow } from '@/lib/platform/workflow/handlers/marketing-followup'
import { executeSeoSyncPrepareWorkflow } from '@/lib/platform/workflow/handlers/seo-sync-prepare'
import { executeAnalyticsProviderSyncWorkflow } from '@/lib/platform/workflow/handlers/analytics-provider-sync'
import { executeAnalyticsConversionAggregateWorkflow } from '@/lib/platform/workflow/handlers/analytics-conversion-aggregate'
import { executeCommerceWorkflow } from '@/lib/platform/workflow/handlers/commerce-fulfillment'
import { executeWorkforceTaskPrepareWorkflow } from '@/lib/platform/workflow/handlers/workforce-task-prepare'
import { runCustomerAiEmployeeExecutionWorkflow } from '@/lib/platform/customer-ai-workforce/employee-execution-service'

export type WorkflowHandler = (ctx: HandlerExecutionContext, payload: Record<string, unknown>) => Promise<HandlerExecutionResult>

const DISABLED_HANDLER: WorkflowHandler = async () => ({
  outcome: 'BLOCKED',
  errorCode: 'NOT_CONFIGURED',
})

const REGISTRY: Record<WorkflowJobKind, WorkflowHandler> = {
  COMMS_RECEIPT_PROCESS: executeCommsReceiptWorkflow,
  CRM_FOLLOWUP_EVALUATE: executeMarketingFollowUpWorkflow,
  SEO_SYNC_PREPARE: executeSeoSyncPrepareWorkflow,
  ANALYTICS_PROVIDER_SYNC: executeAnalyticsProviderSyncWorkflow,
  ANALYTICS_CONVERSION_AGGREGATE: executeAnalyticsConversionAggregateWorkflow,
  MARKETING_DRAFT_PREPARE: DISABLED_HANDLER,
  SOCIAL_STATUS_RECONCILE: DISABLED_HANDLER,
  WORKFORCE_TASK_PREPARE: executeWorkforceTaskPrepareWorkflow,
  CUSTOMER_AI_EMPLOYEE_EXECUTE: runCustomerAiEmployeeExecutionWorkflow,
  WALLET_RECONCILIATION_REVIEW: DISABLED_HANDLER,
  NOTIFICATION_DELIVERY: DISABLED_HANDLER,
  COMMERCE_PAYMENT_FULFILL: executeCommerceWorkflow,
  COMMERCE_CREDIT_ISSUE_PREPARE: executeCommerceWorkflow,
  COMMERCE_SERVICE_PROVISION_PREPARE: executeCommerceWorkflow,
  COMMERCE_SUBSCRIPTION_LIFECYCLE: executeCommerceWorkflow,
  COMMERCE_FULFILLMENT_RECOVERY: executeCommerceWorkflow,
}

export function getWorkflowHandler(jobKind: string): WorkflowHandler | null {
  if (!(jobKind in REGISTRY)) return null
  return REGISTRY[jobKind as WorkflowJobKind]
}

export function listRegisteredWorkflowKinds(): WorkflowJobKind[] {
  return Object.keys(REGISTRY) as WorkflowJobKind[]
}
