import { isCustomerAiExecutionEnabled, isCustomerAiPilotTestSyntheticEnabled } from '@/config/customer-ai-workforce'
import {
  estimateModelCostSubunits,
  resolveModelProviderConfig,
  type ModelProviderConfig,
} from '@/lib/platform/customer-ai-workforce/model-provider-registry'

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
  | {
      ok: false
      kind: 'INVALID_OUTPUT'
      message: string
      providerConfig: ModelProviderConfig
    }

/**
 * Provider-neutral inference seam. Live paid providers remain BLOCKED until separately authorized.
 * Mock inference is available only for isolated test / synthetic flags.
 */
export function validateStructuredModelOutput(output: unknown): output is Record<string, unknown> {
  return typeof output === 'object' && output !== null && !Array.isArray(output)
}

export function runProviderNeutralModelInference(input: {
  taskKind: string
  locale: string
  promptExcerpt?: string
}): ModelInferenceOutcome {
  if (!isCustomerAiExecutionEnabled()) {
    return { ok: false, kind: 'DISABLED', message: 'AI execution remains disabled' }
  }
  const provider = resolveModelProviderConfig()
  if (!provider.ok && provider.code === 'DISABLED') {
    return { ok: false, kind: 'DISABLED', message: provider.message }
  }
  if (isCustomerAiPilotTestSyntheticEnabled()) {
    const tokensAttributed = 1
    const config = provider.ok ? provider.config : null
    const costSubunits = config ? estimateModelCostSubunits({ tokens: tokensAttributed, config }) : null
    return {
      ok: true,
      kind: 'MOCK',
      structuredOutput: {
        synthesis: 'MOCK_INFERENCE',
        taskKind: input.taskKind,
        locale: input.locale,
        summary: 'Isolated mock inference output — not a live provider response',
        providerKey: config?.providerKey ?? 'disabled',
        estimatedCostSubunits: costSubunits,
      },
      tokensAttributed,
      liveProvider: false,
    }
  }
  if (!provider.ok) {
    return {
      ok: false,
      kind: 'BLOCKED',
      code: 'PROVIDER_NOT_AUTHORIZED',
      message: provider.message,
    }
  }
  return {
    ok: false,
    kind: 'BLOCKED',
    code: 'PROVIDER_NOT_AUTHORIZED',
    message: 'Live model provider is not authorized; enable CUSTOMER_AI_PILOT_TEST_SYNTHETIC for mock inference only',
  }
}