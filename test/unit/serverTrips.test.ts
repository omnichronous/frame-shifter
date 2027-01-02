import { describe, it, expect, vi, beforeEach } from 'vitest'

describe('server Tequila multi-city trips BFF', () => {
  let mockFetch: ReturnType<typeof vi.fn>
  let mockReadBody: ReturnType<typeof vi.fn>
  let capturedCacheOptions: Map<string, {
    maxAge?: number
    name?: string
    getKey?: (...args: unknown[]) => string
  }>

  beforeEach(() => {
    vi.resetModules()
    capturedCacheOptions = new Map()

    mockFetch = vi.fn()
    mockReadBody = vi.fn()

    vi.stubGlobal('createError', (opts: { statusCode: number, statusMessage: string }) => {
      const err = new Error(opts.statusMessage) as Error & { statusCode: number, statusMessage: string }
      err.statusCode = opts.statusCode
      err.statusMessage = opts.statusMessage
      return err
    })
    vi.stubGlobal('defineEventHandler', <T>(handler: T) => handler)
    vi.stubGlobal('readBody', mockReadBody)
    vi.stubGlobal('useRuntimeConfig', () => ({
      tequilaApiKey: 'test-flights-key',
      tequilaMultiApiKey: 'test-multi-key',
    }))
    vi.stubGlobal('$fetch', mockFetch)
    vi.stubGlobal('defineCachedFunction', <T extends (...args: never[]) => unknown>(
      fn: T,
      opts: { maxAge?: number, name?: string, getKey?: (...args: unknown[]) => string },
    ) => {
      if (opts.name) {
        capturedCacheOptions.set(opts.name, opts)
      }
      return fn
    })
  })

  it('configures fetchTequilaTrips cache with deterministic SHA-256 keys, maps fields, and propagates errors', async () => {
    const { fetchTequilaTrips } = await import('../../server/utils/tequila')
    const cacheOpts = capturedCacheOptions.get('tequila-trips')

    expect(cacheOpts?.maxAge).toBe(60 * 60 * 24 * 7)
    expect(cacheOpts?.name).toBe('tequila-trips')

    const keyA = cacheOpts?.getKey?.({
      requests: [{ fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '01/05/2026' }],
    })
    const keyB = cacheOpts?.getKey?.({
      requests: [{ fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '01/05/2026' }],
    })
    const keyC = cacheOpts?.getKey?.({
      requests: [{ fly_from: 'AMS', fly_to: 'LIS', date_from: '01/05/2026', date_to: '01/05/2026' }],
    })
    expect(keyA).toMatch(/^[a-f0-9]{64}$/)
    expect(keyA).toBe(keyB)
    expect(keyA).not.toBe(keyC)

    const payload = {
      requests: [
        { fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '01/05/2026' },
        { fly_from: 'BCN', fly_to: 'LIS', date_from: '05/05/2026', date_to: '05/05/2026' },
      ],
    }

    mockFetch.mockResolvedValueOnce([
      {
        deep_link: 'https://kiwi.com/trip/1',
        duration: 14400,
        price: 199,
        route: [{ id: 'extra-field-should-be-stripped' }],
      },
    ])

    const trips = await fetchTequilaTrips(payload)
    expect(trips).toEqual([
      {
        deep_link: 'https://kiwi.com/trip/1',
        duration: 14400,
        price: 199,
      },
    ])

    expect(mockFetch).toHaveBeenCalledWith('https://api.tequila.kiwi.com/v2/flights_multi', {
      method: 'POST',
      headers: {
        apikey: 'test-multi-key',
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: payload,
    })

    mockFetch.mockRejectedValueOnce(new Error('Tequila multi 502'))
    await expect(fetchTequilaTrips(payload)).rejects.toThrow('Tequila multi 502')
  })

  it('validates body in trips.post.ts and returns { data: trips }', async () => {
    const { fetchTequilaTrips } = await import('../../server/utils/tequila')
    vi.stubGlobal('fetchTequilaTrips', fetchTequilaTrips)

    const handler = (await import('../../server/api/trips.post')).default as (e: unknown) => Promise<unknown>

    for (const invalidBody of [
      undefined,
      null,
      'not-an-object',
      [],
      {},
      { requests: [] },
      { requests: [{ fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '' }] },
      {
        curr: 'USD',
        requests: [{ fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '01/05/2026' }],
      },
      {
        requests: [{ fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '01/05/2026', extra: 'rejected' }],
      },
    ]) {
      mockReadBody.mockResolvedValueOnce(invalidBody)
      await expect(handler({})).rejects.toMatchObject({ statusCode: 400 })
    }

    const validBody = {
      requests: [
        { fly_from: ' ams ', fly_to: 'bcn', date_from: '01/05/2026', date_to: '01/05/2026' },
      ],
    }
    mockReadBody.mockResolvedValueOnce(validBody)
    mockFetch.mockResolvedValueOnce([
      {
        deep_link: 'https://kiwi.com/trip/2',
        duration: 7200,
        price: 120,
        airlines: ['VY'],
      },
    ])

    const response = await handler({})
    expect(mockFetch).toHaveBeenLastCalledWith('https://api.tequila.kiwi.com/v2/flights_multi', {
      method: 'POST',
      headers: {
        apikey: 'test-multi-key',
        accept: 'application/json',
        'content-type': 'application/json',
      },
      body: {
        requests: [
          { fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '01/05/2026' },
        ],
      },
    })
    expect(response).toEqual({
      data: [
        {
          deep_link: 'https://kiwi.com/trip/2',
          duration: 7200,
          price: 120,
        },
      ],
    })
  })

  it('throws 500 when NUXT_TEQUILA_MULTI_API_KEY is missing', async () => {
    vi.stubGlobal('useRuntimeConfig', () => ({
      tequilaApiKey: 'test-flights-key',
      tequilaMultiApiKey: '',
    }))

    const { fetchTequilaTrips } = await import('../../server/utils/tequila')
    await expect(
      fetchTequilaTrips({
        requests: [{ fly_from: 'AMS', fly_to: 'BCN', date_from: '01/05/2026', date_to: '01/05/2026' }],
      }),
    ).rejects.toMatchObject({
      statusCode: 500,
      statusMessage: 'NUXT_TEQUILA_MULTI_API_KEY is not configured',
    })
  })
})
