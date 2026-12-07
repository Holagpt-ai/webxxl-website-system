export type GbpHttpTransport = {
  getJson(input: {
    url: string
    accessTokenRef?: string | null
  }): Promise<{ status: number; json: unknown; errorMessage?: string }>
}

/** Provider daily metric fetched by this adapter (Business Profile Performance API). */
export const GBP_PERFORMANCE_DAILY_METRIC = 'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH' as const

/** Map stored GBP propertyRef to Performance API location resource name (`locations/{id}`). */
export function toGbpLocationResource(propertyRef: string): string | null {
  const trimmed = propertyRef.trim()
  if (/^locations\/\d+$/.test(trimmed)) return trimmed
  const accountLocation = trimmed.match(/^accounts\/\d+\/locations\/(\d+)$/)
  if (accountLocation) return `locations/${accountLocation[1]}`
  if (/^\d+$/.test(trimmed)) return `locations/${trimmed}`
  return null
}

export function buildGbpDailyMetricsUrl(locationResource: string, startDate: string, endDate: string): string {
  const params = new URLSearchParams({
    dailyMetric: GBP_PERFORMANCE_DAILY_METRIC,
    'dailyRange.startDate.year': startDate.slice(0, 4),
    'dailyRange.startDate.month': startDate.slice(5, 7),
    'dailyRange.startDate.day': startDate.slice(8, 10),
    'dailyRange.endDate.year': endDate.slice(0, 4),
    'dailyRange.endDate.month': endDate.slice(5, 7),
    'dailyRange.endDate.day': endDate.slice(8, 10),
  })
  return `https://businessprofileperformance.googleapis.com/v1/${locationResource}:getDailyMetricsTimeSeries?${params}`
}

export type GbpDailyMetricRow = { date: string; value: number | null }

export function parseGbpDailyMetricSeries(json: unknown): GbpDailyMetricRow[] {
  if (!json || typeof json !== 'object') return []
  const timeSeries = (json as { timeSeries?: { datedValues?: Array<{ date?: { year?: number; month?: number; day?: number }; value?: string }> } }).timeSeries
  const dated = timeSeries?.datedValues ?? []
  const rows: GbpDailyMetricRow[] = []
  for (const point of dated) {
    const y = point.date?.year
    const m = point.date?.month
    const d = point.date?.day
    if (!y || !m || !d) continue
    const date = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const value = point.value == null || point.value === '' ? null : Number(point.value)
    rows.push({ date, value: Number.isFinite(value) ? value : null })
  }
  return rows
}

export async function queryGbpDailyMetrics(input: {
  transport: GbpHttpTransport
  propertyRef: string
  startDate: string
  endDate: string
  accessTokenRef?: string | null
}): Promise<
  | { ok: true; rows: GbpDailyMetricRow[] }
  | { ok: false; code: 'NOT_CONFIGURED' | 'UNAVAILABLE'; message: string }
> {
  if (!input.accessTokenRef) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'GBP OAuth not connected' }
  }
  const location = toGbpLocationResource(input.propertyRef)
  if (!location) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'GBP propertyRef is not a valid Performance API location resource' }
  }
  const url = buildGbpDailyMetricsUrl(location, input.startDate, input.endDate)
  const result = await input.transport.getJson({ url, accessTokenRef: input.accessTokenRef })
  if (result.status === 401 || result.status === 403) {
    return { ok: false, code: 'UNAVAILABLE', message: result.errorMessage ?? 'GBP authorization failed' }
  }
  if (result.status === 429) {
    return { ok: false, code: 'UNAVAILABLE', message: 'GBP quota exceeded' }
  }
  if (result.status >= 400) {
    return { ok: false, code: 'UNAVAILABLE', message: result.errorMessage ?? `GBP HTTP ${result.status}` }
  }
  return { ok: true, rows: parseGbpDailyMetricSeries(result.json) }
}