import { isCustomerAiExecutionEnabled, isCustomerAiPilotTestSyntheticEnabled } from '@/config/customer-ai-workforce'
import { groqInputCostSubunitsPer1k, groqOutputCostSubunitsPer1k } from '@/config/groq-backend'
import {
  estimateModelCostSubunits,
  resolveModelProviderConfig,
  type ModelProviderConfig,
} from '@/lib/platform/customer-ai-workforce/model-provider-registry'
import { invokeGroqChatCompletion } from '@/lib/platform/customer-ai-workforce/providers/groq-inference-client'

export type ModelInferenceOutcome =
  | {
      ok: true
      kind: 'MOCK' | 'LIVE'
      structuredOutput: Record<string, unknown>
      tokensAttributed: number
      inputTokens?: number
      outputTokens?: number
      estimatedCostSubunits?: number | null
      liveProvider: boolean
      providerKey?: string
      correlationId?: string
    }
  | { ok: false; kind: 'DISABLED'; message: string }
  | { ok: false; kind: 'BLOCKED'; code: 'PROVIDER_NOT_AUTHORIZED'; message: string }
  | {
      ok: false
      kind: 'INVALID_OUTPUT' | 'PROVIDER_ERROR'
      message: string
      providerConfig?: ModelProviderConfig
      code?: string
    }

/**
 * Provider-neutral inference seam. Live paid providers remain BLOCKED until separately authorized.
 * Mock inference is available only for isolated test / synthetic flags.
 */
export function validateStructuredModelOutput(output: unknown): output is Record<string, unknown> {
  return typeof output === 'object' && output !== null && !Array.isArray(output)
}

export function estimateGroqCostSubunits(input: { inputTokens: number; outputTokens: number }): number | null {
  const inRate = groqInputCostSubunitsPer1k()
  const outRate = groqOutputCostSubunitsPer1k()
  if (inRate == null && outRate == null) return null
  const inPart = inRate != null ? (input.inputTokens / 1000) * inRate : 0
  const outPart = outRate != null ? (input.outputTokens / 1000) * outRate : 0
  return Math.ceil(inPart + outPart)
}

/** Conservative pre-call reservation using pricing and max output bounds. */
export function estimateInferenceReservationSubunits(input: {
  promptExcerpt?: string
  untrustedPrompt?: string
  maxOutputTokens: number
}): number {
  const text = input.untrustedPrompt ?? input.promptExcerpt ?? ''
  const estimatedInputTokens = Math.ceil(text.length / 3) + 512
  const priced = estimateGroqCostSubunits({
    inputTokens: estimatedInputTokens,
    outputTokens: input.maxOutputTokens,
  })
  if (priced != null) return Math.max(1, priced)
  return Math.max(1, estimatedInputTokens + input.maxOutputTokens)
}

export function verifiedInferenceSettlementSubunits(input: {
  totalTokens: number
  inputTokens: number
  outputTokens: number
}): number {
  const priced = estimateGroqCostSubunits(input)
  return Math.max(1, priced ?? input.totalTokens)
}

function detectHealthcareRejection(content: string | undefined): boolean {
  if (!content) return false
  return /\b(PHI|HIPAA|ePHI|patient\s+record|medical\s+record)\b/i.test(content)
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
  if (!provider.liveAuthorized) {
    return {
      ok: false,
      kind: 'BLOCKED',
      code: 'PROVIDER_NOT_AUTHORIZED',
      message: 'Live model provider is not authorized; enable CUSTOMER_AI_PILOT_TEST_SYNTHETIC for mock inference only',
    }
  }
  return {
    ok: false,
    kind: 'BLOCKED',
    code: 'PROVIDER_NOT_AUTHORIZED',
    message: 'Use runProviderNeutralModelInferenceAsync for live provider execution',
  }
}

export async function runProviderNeutralModelInferenceAsync(
  input: {
    customerAccountId: string
    idempotencyKey: string
    taskKind: string
    locale: string
    promptExcerpt?: string
    untrustedPrompt?: string
  },
  deps?: Parameters<typeof invokeGroqChatCompletion>[1],
): Promise<ModelInferenceOutcome> {
  if (!isCustomerAiExecutionEnabled()) {
    return { ok: false, kind: 'DISABLED', message: 'AI execution remains disabled' }
  }
  if (detectHealthcareRejection(input.untrustedPrompt ?? input.promptExcerpt)) {
    return { ok: false, kind: 'BLOCKED', code: 'PROVIDER_NOT_AUTHORIZED', message: 'Healthcare boundary' }
  }
  const provider = resolveModelProviderConfig()
  if (!provider.ok) {
    if (provider.code === 'DISABLED') {
      return { ok: false, kind: 'DISABLED', message: provider.message }
    }
    return {
      ok: false,
      kind: 'BLOCKED',
      code: 'PROVIDER_NOT_AUTHORIZED',
      message: provider.message,
    }
  }
  if (isCustomerAiPilotTestSyntheticEnabled()) {
    return runProviderNeutralModelInference({
      taskKind: input.taskKind,
      locale: input.locale,
      promptExcerpt: input.promptExcerpt,
    })
  }
  if (!provider.liveAuthorized) {
    return {
      ok: false,
      kind: 'BLOCKED',
      code: 'PROVIDER_NOT_AUTHORIZED',
      message: 'Live model provider is not authorized',
    }
  }
  if (provider.config.providerKey !== 'groq' || !provider.config.modelId) {
    return {
      ok: false,
      kind: 'BLOCKED',
      code: 'PROVIDER_NOT_AUTHORIZED',
      message: 'Only Groq live inference is implemented in Batch 2',
    }
  }
  const groq = await invokeGroqChatCompletion(
    {
      customerAccountId: input.customerAccountId,
      idempotencyKey: input.idempotencyKey,
      modelId: provider.config.modelId,
      taskKind: input.taskKind,
      locale: input.locale,
      maxOutputTokens: provider.config.maxOutputTokens,
      userContent: input.untrustedPrompt ?? input.promptExcerpt,
    },
    deps,
  )
  if (!groq.ok) {
    return {
      ok: false,
      kind: 'PROVIDER_ERROR',
      message: groq.message,
      code: groq.code,
      providerConfig: provider.config,
    }
  }
  const estimatedCostSubunits = estimateGroqCostSubunits({
    inputTokens: groq.inputTokens,
    outputTokens: groq.outputTokens,
  })
  return {
    ok: true,
    kind: 'LIVE',
    structuredOutput: {
      ...groq.structuredOutput,
      providerKey: 'groq',
      modelId: groq.modelId,
      correlationId: groq.correlationId,
      estimatedCostSubunits,
    },
    tokensAttributed: groq.totalTokens,
    inputTokens: groq.inputTokens,
    outputTokens: groq.outputTokens,
    estimatedCostSubunits,
    liveProvider: true,
    providerKey: 'groq',
    correlationId: groq.correlationId,
  }
}