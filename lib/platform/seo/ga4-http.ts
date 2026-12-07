export type Ga4RunReportRequest = {
  dateRanges: Array<{ startDate: string; endDate: string }>
  metrics: Array<{ name: string }>
  dimensions?: Array<{ name: string }>
  limit?: number
}

export type Ga4RunReportResponse = {
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>
    metricValues?: Array<{ value?: string }>
  }>
}

export type Ga4HttpTransport = {
  postJson(input: {
    url: string
    body: Ga4RunReportRequest
    accessTokenRef?: string | null
  }): Promise<{ status: number; json: Ga4RunReportResponse; errorMessage?: string }>
}

export function buildGa4RunReportUrl(propertyRef: string): string {
  const normalized = propertyRef.startsWith('properties/') ? propertyRef : `properties/${propertyRef}`
  return `https://analyticsdata.googleapis.com/v1beta/${normalized}:runReport`
}

export type Ga4DailySessionRow = { date: string; sessions: number | null }

export function parseGa4SessionRows(response: Ga4RunReportResponse): Ga4DailySessionRow[] {
  const rows: Ga4DailySessionRow[] = []
  for (const row of response.rows ?? []) {
    const date = row.dimensionValues?.[0]?.value
    if (!date) continue
    const raw = row.metricValues?.[0]?.value
    const sessions = raw == null || raw === '' ? null : Number(raw)
    rows.push({
      date,
      sessions: Number.isFinite(sessions) ? sessions : null,
    })
  }
  return rows
}

export async function queryGa4DailySessions(input: {
  transport: Ga4HttpTransport
  propertyRef: string
  startDate: string
  endDate: string
  accessTokenRef?: string | null
}): Promise<
  | { ok: true; rows: Ga4DailySessionRow[] }
  | { ok: false; code: 'NOT_CONFIGURED' | 'UNAVAILABLE'; message: string }
> {
  if (!input.accessTokenRef) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'GA4 OAuth not connected' }
  }
  const url = buildGa4RunReportUrl(input.propertyRef)
  const result = await input.transport.postJson({
    url,
    body: {
      dateRanges: [{ startDate: input.startDate, endDate: input.endDate }],
      metrics: [{ name: 'sessions' }],
      dimensions: [{ name: 'date' }],
      limit: 366,
    },
    accessTokenRef: input.accessTokenRef,
  })
  if (result.status === 401 || result.status === 403) {
    return { ok: false, code: 'UNAVAILABLE', message: result.errorMessage ?? 'GA4 authorization failed' }
  }
  if (result.status === 429) {
    return { ok: false, code: 'UNAVAILABLE', message: 'GA4 quota exceeded' }
  }
  if (result.status >= 400) {
    return { ok: false, code: 'UNAVAILABLE', message: result.errorMessage ?? `GA4 HTTP ${result.status}` }
  }
  return { ok: true, rows: parseGa4SessionRows(result.json) }
}