import { describe, it, expect, vi, beforeEach } from 'vitest'

const sampleCsv = [
  'iata_code,name,latitude_deg,longitude_deg,municipality,iso_country',
  'JFK,John F Kennedy International Airport,40.639801,-73.7789,New York,US',
  'LHR,London Heathrow Airport,51.4706,-0.461941,London,GB',
  ',No IATA Airport,0,0,Nowhere,XX',
].join('\n')

describe('server airport lookup and flights BFF', () => {
  let mockGetItem: ReturnType<typeof vi.fn>
  let mockFetch: ReturnType<typeof vi.fn>
  let capturedCacheOptions: { maxAge?: number, name?: string, getKey?: (...args: string[]) => string } | undefined

  beforeEach(() => {
    vi.resetModules()
    capturedCacheOptions = undefined

    mockGetItem = vi.fn().mockResolvedValue(sampleCsv)
    mockFetch = vi.fn()

    vi.stubGlobal('useStorage', () => ({ getItem: mockGetItem }))
    vi.stubGlobal('createError', (opts: { statusCode: number, statusMessage: string }) => {
      const err = new Error(opts.statusMessage) as Error & { statusCode: number, statusMessage: string }
      err.statusCode = opts.statusCode
      err.statusMessage = opts.statusMessage
      return err
    })
    vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
    vi.stubGlobal('getQuery', (event: { query?: Record<string, unknown> }) => event.query ?? {})
    vi.stubGlobal('useRuntimeConfig', () => ({ tequilaApiKey: 'test-key' }))
    vi.stubGlobal('$fetch', mockFetch)
    vi.stubGlobal('defineCachedFunction', <T extends (...args: never[]) => unknown>(
      fn: T,
      opts: { maxAge?: number, name?: string, getKey?: (...args: string[]) => string },
    ) => {
      if (opts.name === 'tequila-flights') {
        capturedCacheOptions = opts
      }
      return fn
    })
  })

  it('parses airports.csv once and supports O(1) case-insensitive IATA lookup', async () => {
    const { getAllAirports, getAirportByIata } = await import('../../server/utils/airports')

    const all = await getAllAirports()
    expect(all).toEqual([
      {
        code: 'JFK',
        name: 'John F Kennedy International Airport',
        lat: 40.639801,
        lng: -73.7789,
        municipality: 'New York',
        country: 'US',
      },
      {
        code: 'LHR',
        name: 'London Heathrow Airport',
        lat: 51.4706,
        lng: -0.461941,
        municipality: 'London',
        country: 'GB',
      },
    ])

    const lhr = await getAirportByIata('lhr')
    expect(lhr?.code).toBe('LHR')
    expect(lhr?.lat).toBe(51.4706)
    expect(lhr?.lng).toBe(-0.461941)
    expect(await getAirportByIata('ZZZ')).toBeUndefined()
    expect(mockGetItem).toHaveBeenCalledTimes(1)
  })

  it('keeps airports.get.ts response shape and filtering intact', async () => {
    const { getAllAirports } = await import('../../server/utils/airports')
    vi.stubGlobal('getAllAirports', getAllAirports)

    const handler = (await import('../../server/api/airports.get')).default as (e: unknown) => Promise<unknown[]>
    const results = await handler({ query: { q: 'london' } })

    expect(results).toEqual([
      {
        code: 'LHR',
        name: 'London Heathrow Airport',
        lat: 51.4706,
        lng: -0.461941,
        municipality: 'London',
        country: 'GB',
      },
    ])
  })

  it('configures fetchTequilaFlights cache and propagates upstream errors', async () => {
    const { fetchTequilaFlights } = await import('../../server/utils/tequila')

    expect(capturedCacheOptions?.maxAge).toBe(60 * 60 * 24 * 7)
    expect(capturedCacheOptions?.name).toBe('tequila-flights')
    expect(capturedCacheOptions?.getKey?.('ams', '01/05/2026')).toBe('AMS:01/05/2026')

    mockFetch.mockResolvedValueOnce({
      data: [{ flyTo: 'JFK', cityTo: 'New York', price: 420 }],
    })

    const res = await fetchTequilaFlights('AMS', '01/05/2026')
    expect(res.data).toHaveLength(1)
    expect(mockFetch).toHaveBeenCalledWith('https://api.tequila.kiwi.com/v2/search', {
      headers: {
        apikey: 'test-key',
        accept: 'application/json',
      },
      query: {
        fly_from: 'AMS',
        date_from: '01/05/2026',
        one_for_city: '1',
      },
    })

    mockFetch.mockRejectedValueOnce(new Error('Tequila 502'))
    await expect(fetchTequilaFlights('AMS', '01/05/2026')).rejects.toThrow('Tequila 502')
  })

  it('validates query params in flights.get.ts and maps known airports while omitting unknown ones', async () => {
    const { getAirportByIata } = await import('../../server/utils/airports')
    const { fetchTequilaFlights } = await import('../../server/utils/tequila')
    vi.stubGlobal('getAirportByIata', getAirportByIata)
    vi.stubGlobal('fetchTequilaFlights', fetchTequilaFlights)

    const handler = (await import('../../server/api/flights.get')).default as (e: unknown) => Promise<unknown[]>

    await expect(handler({ query: { origin: 'AMS' } })).rejects.toMatchObject({ statusCode: 400 })
    await expect(handler({ query: { origin: '   ', date: '01/05/2026' } })).rejects.toMatchObject({ statusCode: 400 })

    mockFetch.mockResolvedValueOnce({
      data: [
        { flyTo: 'JFK', cityTo: 'New York', price: 420 },
        { flyTo: 'ZZZ', cityTo: 'Unknown', price: 999 },
      ],
    })

    const flights = await handler({ query: { origin: 'AMS', date: '01/05/2026' } })
    expect(flights).toEqual([
      {
        code: 'JFK',
        name: 'New York',
        price: 420,
        lat: 40.639801,
        long: -73.7789,
      },
    ])
  })
})
