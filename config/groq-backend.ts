function envFlag(name: string, defaultValue = false): boolean {
  const raw = process.env[name]
  if (raw === undefined) return defaultValue
  return raw === '1' || raw.toLowerCase() === 'true'
}

export function resolveGroqApiKey(): string | null {
  const key = process.env.GROQ_API_KEY?.trim()
  return key ? key : null
}

/** Conservative subunits per 1k input tokens (not confirmed usage). */
export function groqInputCostSubunitsPer1k(): number | null {
  const raw = process.env.CUSTOMER_AI_GROQ_INPUT_SUBUNITS_PER_1K?.trim()
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** Conservative subunits per 1k output tokens (not confirmed usage). */
export function groqOutputCostSubunitsPer1k(): number | null {
  const raw = process.env.CUSTOMER_AI_GROQ_OUTPUT_SUBUNITS_PER_1K?.trim()
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function isGroqHttpTransportMockEnabled(): boolean {
  return envFlag('GROQ_HTTP_TRANSPORT_MOCK_ENABLED', false)
}

export function groqRequestTimeoutMs(): number {
  const raw = Number(process.env.CUSTOMER_AI_GROQ_TIMEOUT_MS ?? process.env.CUSTOMER_AI_MODEL_TIMEOUT_MS ?? '30000')
  return Number.isFinite(raw) && raw > 0 ? raw : 30_000
}

export function groqMaxRetries(): number {
  const raw = Number(process.env.CUSTOMER_AI_GROQ_MAX_RETRIES ?? '2')
  return Number.isFinite(raw) && raw >= 0 ? Math.min(raw, 5) : 2
}