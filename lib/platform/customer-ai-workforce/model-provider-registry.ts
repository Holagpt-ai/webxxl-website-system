import { isCustomerAiExecutionEnabled } from '@/config/customer-ai-workforce'

export type LiveModelProviderKey = 'disabled' | 'openai_compatible' | 'anthropic_compatible' | 'google_vertex_compatible'

export type ModelProviderConfig = {
  providerKey: LiveModelProviderKey
  modelId: string | null
  timeoutMs: number
  maxOutputTokens: number
  costEstimateSubunitsPer1kTokens: number | null
}

export type ModelProviderResolution =
  | { ok: true; config: ModelProviderConfig; liveAuthorized: false }
  | { ok: false; code: 'DISABLED' | 'PROVIDER_NOT_AUTHORIZED' | 'NOT_CONFIGURED'; message: string }

const DEFAULT_TIMEOUT_MS = 30_000

/** Resolves model configuration without performing live inference or selecting a vendor. */
export function resolveModelProviderConfig(): ModelProviderResolution {
  if (!isCustomerAiExecutionEnabled()) {
    return { ok: false, code: 'DISABLED', message: 'CUSTOMER_AI_EXECUTION_ENABLED is false' }
  }
  const requested = (process.env.CUSTOMER_AI_MODEL_PROVIDER_KEY ?? 'disabled').trim() as LiveModelProviderKey
  if (requested === 'disabled' || !process.env.CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED) {
    return {
      ok: true,
      config: {
        providerKey: 'disabled',
        modelId: process.env.CUSTOMER_AI_MODEL_ID?.trim() || null,
        timeoutMs: DEFAULT_TIMEOUT_MS,
        maxOutputTokens: Number(process.env.CUSTOMER_AI_MAX_OUTPUT_TOKENS ?? '4096'),
        costEstimateSubunitsPer1kTokens: null,
      },
      liveAuthorized: false,
    }
  }
  return {
    ok: false,
    code: 'PROVIDER_NOT_AUTHORIZED',
    message:
      'Live model provider credentials require explicit owner authorization (CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED) and approved vendor selection',
  }
}

export function estimateModelCostSubunits(input: { tokens: number; config: ModelProviderConfig }): number | null {
  if (!input.config.costEstimateSubunitsPer1kTokens) return null
  return Math.ceil((input.tokens / 1000) * input.config.costEstimateSubunitsPer1kTokens)
}