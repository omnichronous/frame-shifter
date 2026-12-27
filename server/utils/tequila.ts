export interface TequilaFlight {
  flyTo: string
  cityTo: string
  price: number
}

export interface TequilaSearchResponse {
  data: TequilaFlight[]
}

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
