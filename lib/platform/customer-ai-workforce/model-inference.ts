import { isCustomerAiExecutionEnabled, isCustomerAiPilotTestSyntheticEnabled } from '@/config/customer-ai-workforce'

export type ModelInferenceOutcome =
  | {
      ok: true
      kind: 'MOCK'
      structuredOutput: Record<string, unknown>
      tokensAttributed: number
      liveProvider: false
    }
  | { ok: false; kind: 'DISABLED'; message: string }
  | { ok: false; kind: 'BLOCKED'; code: 'PROVIDER_NOT_AUTHORIZED'; message: string }

/**
 * Provider-neutral inference seam. Live paid providers remain BLOCKED until separately authorized.
 * Mock inference is available only for isolated test / synthetic flags.
 */
export function runProviderNeutralModelInference(input: {
  taskKind: string
  locale: string
  promptExcerpt?: string
}): ModelInferenceOutcome {
  if (!isCustomerAiExecutionEnabled()) {
    return { ok: false, kind: 'DISABLED', message: 'AI execution remains disabled' }
  }
  if (isCustomerAiPilotTestSyntheticEnabled()) {
    return {
      ok: true,
      kind: 'MOCK',
      structuredOutput: {
        synthesis: 'MOCK_INFERENCE',
        taskKind: input.taskKind,
        locale: input.locale,
        summary: 'Isolated mock inference output — not a live provider response',
      },
      tokensAttributed: 1,
      liveProvider: false,
    }
  }
  return {
    ok: false,
    kind: 'BLOCKED',
    code: 'PROVIDER_NOT_AUTHORIZED',
    message: 'Live model provider is not authorized; enable CUSTOMER_AI_PILOT_TEST_SYNTHETIC for mock inference only',
  }
}