import type { TequilaMultiCityLegRequest, TequilaMultiCityRequest, TequilaMultiCityTrip } from '../utils/tequila'

export interface TripsResponse {
  data: TequilaMultiCityTrip[]
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const ALLOWED_LEG_KEYS = new Set(['fly_from', 'fly_to', 'date_from', 'date_to'])

function normalizeTripsPayload(body: unknown): TequilaMultiCityRequest | null {
  if (!isPlainObject(body)) {
    return null
  }

  if (Object.keys(body).some(key => key !== 'requests')) {
    return null
  }

  const rawRequests = body.requests
  if (!Array.isArray(rawRequests) || rawRequests.length === 0) {
    return null
  }

  const requests: TequilaMultiCityLegRequest[] = []
  for (const item of rawRequests) {
    if (!isPlainObject(item)) {
      return null
    }

    if (Object.keys(item).some(key => !ALLOWED_LEG_KEYS.has(key))) {
      return null
    }

    const fly_from = typeof item.fly_from === 'string' ? item.fly_from.trim().toUpperCase() : ''
    const fly_to = typeof item.fly_to === 'string' ? item.fly_to.trim().toUpperCase() : ''
    const date_from = typeof item.date_from === 'string' ? item.date_from.trim() : ''
    const date_to = typeof item.date_to === 'string' ? item.date_to.trim() : ''

    if (!fly_from || !fly_to || !date_from || !date_to) {
      return null
    }

    requests.push({ fly_from, fly_to, date_from, date_to })
  }

  return { requests }
}

export default defineEventHandler(async (event): Promise<TripsResponse> => {
  const body = await readBody(event)
  const payload = normalizeTripsPayload(body)

  if (!payload) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid request body: expected a JSON object with a non-empty requests array',
    })
  }

  const trips = await fetchTequilaTrips(payload)
  return { data: trips }
})
