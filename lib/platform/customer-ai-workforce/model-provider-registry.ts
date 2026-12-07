import { isCustomerAiExecutionEnabled } from '@/config/customer-ai-workforce'
import { resolveGroqApiKey } from '@/config/groq-backend'

export type LiveModelProviderKey =
  | 'disabled'
  | 'groq'
  | 'openai_compatible'
  | 'anthropic_compatible'
  | 'google_vertex_compatible'

export type ModelProviderConfig = {
  providerKey: LiveModelProviderKey
  modelId: string | null
  timeoutMs: number
  maxOutputTokens: number
  costEstimateSubunitsPer1kTokens: number | null
}

export type ModelProviderResolution =
  | { ok: true; config: ModelProviderConfig; liveAuthorized: boolean }
  | { ok: false; code: 'DISABLED' | 'PROVIDER_NOT_AUTHORIZED' | 'NOT_CONFIGURED'; message: string }

const DEFAULT_TIMEOUT_MS = 30_000

/** Resolves model configuration without performing live inference or selecting a vendor. */
export function resolveModelProviderConfig(): ModelProviderResolution {
  if (!isCustomerAiExecutionEnabled()) {
    return { ok: false, code: 'DISABLED', message: 'CUSTOMER_AI_EXECUTION_ENABLED is false' }
  }
  const requested = (process.env.CUSTOMER_AI_MODEL_PROVIDER_KEY ?? 'disabled').trim() as LiveModelProviderKey
  const liveFlag = process.env.CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED === '1' || process.env.CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED === 'true'
  const modelId = process.env.CUSTOMER_AI_MODEL_ID?.trim() || null
  const maxOutputTokens = Number(process.env.CUSTOMER_AI_MAX_OUTPUT_TOKENS ?? '4096')
  if (requested === 'disabled' || !liveFlag) {
    return {
      ok: true,
      config: {
        providerKey: 'disabled',
        modelId,
        timeoutMs: DEFAULT_TIMEOUT_MS,
        maxOutputTokens,
        costEstimateSubunitsPer1kTokens: null,
      },
      liveAuthorized: false,
    }
  }
  if (requested === 'groq') {
    if (!modelId) {
      return { ok: false, code: 'NOT_CONFIGURED', message: 'CUSTOMER_AI_MODEL_ID is required for Groq inference' }
    }
    if (!resolveGroqApiKey() && process.env.GROQ_HTTP_TRANSPORT_MOCK_ENABLED !== 'true' && process.env.GROQ_HTTP_TRANSPORT_MOCK_ENABLED !== '1') {
      return { ok: false, code: 'NOT_CONFIGURED', message: 'GROQ_API_KEY is not configured' }
    }
    return {
      ok: true,
      config: {
        providerKey: 'groq',
        modelId,
        timeoutMs: DEFAULT_TIMEOUT_MS,
        maxOutputTokens,
        costEstimateSubunitsPer1kTokens: Number(process.env.CUSTOMER_AI_GROQ_BLEND_SUBUNITS_PER_1K ?? '') || null,
      },
      liveAuthorized: true,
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