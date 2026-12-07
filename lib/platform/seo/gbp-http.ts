export type GbpHttpTransport = {
  getJson(input: {
    url: string
    accessTokenRef?: string | null
  }): Promise<{ status: number; json: unknown; errorMessage?: string }>
}

/** Map stored GBP propertyRef to performance API location resource name. */
export function toGbpLocationResource(propertyRef: string): string {
  if (propertyRef.startsWith('locations/')) return propertyRef
  if (propertyRef.startsWith('accounts/')) return propertyRef.replace('/locations/', '/locations/')
  return `locations/${propertyRef}`
}

export function buildGbpDailyMetricsUrl(locationResource: string, startDate: string, endDate: string): string {
  const params = new URLSearchParams({
    'dailyMetric': 'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH',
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