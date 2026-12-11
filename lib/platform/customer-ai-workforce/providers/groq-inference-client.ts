import { createHash } from 'node:crypto'
import {
  groqMaxRetries,
  groqRequestTimeoutMs,
  isGroqHttpTransportMockEnabled,
  resolveGroqApiKey,
} from '@/config/groq-backend'
import { validateStructuredModelOutput } from '@/lib/platform/customer-ai-workforce/model-inference'

export type GroqHttpTransport = {
  postJson(
    url: string,
    headers: Record<string, string>,
    body: unknown,
    signal?: AbortSignal,
  ): Promise<{ status: number; json: unknown }>
}

export type GroqInferenceErrorCode =
  | 'NOT_CONFIGURED'
  | 'TIMEOUT'
  | 'RATE_LIMIT'
  | 'MODEL_UNAVAILABLE'
  | 'INVALID_OUTPUT'
  | 'PROVIDER_ERROR'
  | 'UNAUTHORIZED'

export type GroqInferenceResult =
  | {
      ok: true
      structuredOutput: Record<string, unknown>
      inputTokens: number
      outputTokens: number
      totalTokens: number
      modelId: string
      correlationId: string
    }
  | { ok: false; code: GroqInferenceErrorCode; message: string; retryable: boolean }

function defaultTransport(): GroqHttpTransport {
  if (isGroqHttpTransportMockEnabled()) {
    return {
      async postJson() {
        throw new Error('GROQ_HTTP_TRANSPORT_MOCK_ENABLED requires an injected mock transport')
      },
    }
  }
  return {
    async postJson(url, headers, body, signal) {
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal,
      })
      const json = (await res.json().catch(() => ({}))) as unknown
      return { status: res.status, json }
    },
  }
}

export function buildGroqTaskSystemPrompt(input: { taskKind: string; locale: string }): string {
  const lang = input.locale.toLowerCase().startsWith('es') ? 'Spanish' : 'English'
  return [
    'You are a server-side drafting assistant for WebXXL customer AI workforce tasks.',
    `Respond in ${lang} when producing user-visible text.`,
    'Return a single JSON object only. No markdown fences.',
    'Never authorize payments, messages, publishing, or record mutations.',
    `Task kind: ${input.taskKind}.`,
    'Required JSON keys: synthesis (string), taskKind (string), locale (string), summary (string).',
  ].join(' ')
}

function correlationId(input: { customerAccountId: string; idempotencyKey: string }): string {
  return createHash('sha256')
    .update(`${input.customerAccountId}:${input.idempotencyKey}`)
    .digest('hex')
    .slice(0, 16)
}

function parseGroqChatCompletion(json: unknown): GroqInferenceResult | null {
  if (typeof json !== 'object' || json === null) return null
  const body = json as {
    choices?: Array<{ message?: { content?: string } }>
    usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number }
    model?: string
    error?: { message?: string; type?: string }
  }
  if (body.error) {
    const type = body.error.type ?? ''
    if (type.includes('rate_limit')) {
      return { ok: false, code: 'RATE_LIMIT', message: body.error.message ?? 'Groq rate limit', retryable: true }
    }
    return { ok: false, code: 'PROVIDER_ERROR', message: body.error.message ?? 'Groq error', retryable: false }
  }
  const content = body.choices?.[0]?.message?.content
  if (!content) return { ok: false, code: 'INVALID_OUTPUT', message: 'Empty Groq completion', retryable: false }
  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    return { ok: false, code: 'INVALID_OUTPUT', message: 'Groq response was not valid JSON', retryable: false }
  }
  if (!validateStructuredModelOutput(parsed)) {
    return { ok: false, code: 'INVALID_OUTPUT', message: 'Groq JSON failed structured validation', retryable: false }
  }
  const usage = body.usage
  if (
    !usage ||
    typeof usage.prompt_tokens !== 'number' ||
    typeof usage.completion_tokens !== 'number' ||
    typeof usage.total_tokens !== 'number'
  ) {
    return { ok: false, code: 'INVALID_OUTPUT', message: 'Groq usage metadata missing', retryable: false }
  }
  const inputTokens = usage.prompt_tokens
  const outputTokens = usage.completion_tokens
  return {
    ok: true,
    structuredOutput: parsed,
    inputTokens,
    outputTokens,
    totalTokens: usage.total_tokens,
    modelId: body.model ?? 'unknown',
    correlationId: '',
  }
}

export async function invokeGroqChatCompletion(
  input: {
    customerAccountId: string
    idempotencyKey: string
    modelId: string
    taskKind: string
    locale: string
    maxOutputTokens: number
    userContent?: string
  },
  deps: { transport?: GroqHttpTransport } = {},
): Promise<GroqInferenceResult> {
  if (!isGroqHttpTransportMockEnabled() && !resolveGroqApiKey()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'GROQ_API_KEY is not configured', retryable: false }
  }
  const transport = deps.transport ?? defaultTransport()
  const corr = correlationId(input)
  const apiKey = resolveGroqApiKey() ?? 'mock-groq-key'
  const url = 'https://api.groq.com/openai/v1/chat/completions'
  const body = {
    model: input.modelId,
    max_tokens: input.maxOutputTokens,
    temperature: 0.2,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: buildGroqTaskSystemPrompt({ taskKind: input.taskKind, locale: input.locale }) },
      {
        role: 'user',
        content:
          input.userContent?.trim() ||
          `Produce structured JSON for task ${input.taskKind}. Do not include PHI or payment authorization.`,
      },
    ],
  }

  let attempt = 0
  const maxAttempts = groqMaxRetries() + 1
  while (attempt < maxAttempts) {
    attempt += 1
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), groqRequestTimeoutMs())
    try {
      const res = await transport.postJson(
        url,
        {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          'X-Request-ID': corr,
        },
        body,
        controller.signal,
      )
      if (res.status === 401 || res.status === 403) {
        return { ok: false, code: 'UNAUTHORIZED', message: 'Groq API rejected credentials', retryable: false }
      }
      if (res.status === 429) {
        if (attempt < maxAttempts) continue
        return { ok: false, code: 'RATE_LIMIT', message: 'Groq rate limit exceeded', retryable: true }
      }
      if (res.status === 404 || res.status === 400) {
        const parsed = parseGroqChatCompletion(res.json)
        if (parsed && !parsed.ok && parsed.code === 'INVALID_OUTPUT') return parsed
        return { ok: false, code: 'MODEL_UNAVAILABLE', message: 'Groq model or request rejected', retryable: false }
      }
      if (res.status >= 500) {
        if (attempt < maxAttempts) continue
        return { ok: false, code: 'PROVIDER_ERROR', message: 'Groq server error', retryable: true }
      }
      const parsed = parseGroqChatCompletion(res.json)
      if (!parsed) {
        return { ok: false, code: 'INVALID_OUTPUT', message: 'Unparseable Groq response', retryable: false }
      }
      if (parsed.ok) return { ...parsed, correlationId: corr, modelId: parsed.modelId || input.modelId }
      if (parsed.retryable && attempt < maxAttempts) continue
      return parsed
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        return { ok: false, code: 'TIMEOUT', message: 'Groq request timed out', retryable: attempt < maxAttempts }
      }
      if (attempt < maxAttempts) continue
      return { ok: false, code: 'PROVIDER_ERROR', message: 'Groq transport failed', retryable: false }
    } finally {
      clearTimeout(timeout)
    }
  }
  return { ok: false, code: 'PROVIDER_ERROR', message: 'Groq retries exhausted', retryable: false }
}