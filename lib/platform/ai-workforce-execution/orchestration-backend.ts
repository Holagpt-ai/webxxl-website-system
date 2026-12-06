import { createMemoryOrchestrationPort } from '@/lib/platform/ai-workforce-execution/memory-orchestration-port'
import type { WorkforceOrchestrationPort } from '@/lib/platform/ai-workforce-execution/orchestration-port'
import { createPrismaOrchestrationPort } from '@/lib/platform/ai-workforce-execution/prisma-orchestration-port'
import { isAiWorkforceExecutionDurablePersistenceConnected } from '@/lib/platform/ai-workforce-execution/runtime-gates'
import { getAiWorkforceOrchestrationStore } from '@/lib/platform/ai-workforce-execution/store'

export function resolveWorkforceOrchestrationPort(): WorkforceOrchestrationPort {
  if (isAiWorkforceExecutionDurablePersistenceConnected()) {
    return createPrismaOrchestrationPort()
  }
  return createMemoryOrchestrationPort(getAiWorkforceOrchestrationStore())
}