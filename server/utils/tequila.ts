import { createHash } from 'node:crypto'

export interface TequilaFlight {
  flyTo: string
  cityTo: string
  price: number
}

export interface TequilaSearchResponse {
  data: TequilaFlight[]
}

export type TequilaMultiCityLegRequest = {
  fly_from: string
  fly_to: string
  date_from: string
  date_to: string
}

export type TequilaMultiCityRequest = {
  requests: TequilaMultiCityLegRequest[]
}

export interface TequilaMultiCityTrip {
  deep_link: string
  duration: number
  price: number
}

type TequilaMultiCityUpstreamTrip = TequilaMultiCityTrip & Record<string, unknown>

export const fetchTequilaFlights = defineCachedFunction(
  async (origin: string, date: string): Promise<TequilaSearchResponse> => {
    const config = useRuntimeConfig()
    if (!config.tequilaApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'NUXT_TEQUILA_API_KEY is not configured',
      })
    }

    return await $fetch<TequilaSearchResponse>('https://api.tequila.kiwi.com/v2/search', {
      headers: {
        apikey: config.tequilaApiKey,
        accept: 'application/json',
      },
      query: {
        fly_from: origin,
        date_from: date,
        one_for_city: '1',
      },
    })
  },
  {
    maxAge: 60 * 60 * 24 * 7,
    name: 'tequila-flights',
    getKey: (origin: string, date: string) => `${origin.toUpperCase()}:${date}`,
  },
)

export const fetchTequilaTrips = defineCachedFunction(
  async (payload: TequilaMultiCityRequest): Promise<TequilaMultiCityTrip[]> => {
    const config = useRuntimeConfig()
    if (!config.tequilaMultiApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'NUXT_TEQUILA_MULTI_API_KEY is not configured',
      })
    }

    const trips = await $fetch<TequilaMultiCityUpstreamTrip[]>(
      'https://api.tequila.kiwi.com/v2/flights_multi',
      {
        method: 'POST',
        headers: {
          apikey: config.tequilaMultiApiKey,
          accept: 'application/json',
          'content-type': 'application/json',
        },
        body: payload,
      },
    )

    return trips.map(trip => ({
      deep_link: trip.deep_link,
      duration: trip.duration,
      price: trip.price,
    }))
  },
  {
    maxAge: 60 * 60 * 24 * 7,
    name: 'tequila-trips',
    getKey: (payload: TequilaMultiCityRequest) =>
      createHash('sha256').update(JSON.stringify(payload)).digest('hex'),
  },
)

