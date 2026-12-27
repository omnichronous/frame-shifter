import Papa from 'papaparse'

interface AirportRow {
  iata_code: string
  name: string
  latitude_deg: string
  longitude_deg: string
  municipality: string
  iso_country: string
}

export interface Airport {
  code: string
  name: string
  lat: number
  lng: number
  municipality: string
  country: string
}

interface AirportsIndex {
  airports: Airport[]
  byIata: Map<string, Airport>
}

let airportsCache: AirportsIndex | null = null
let loadingPromise: Promise<AirportsIndex> | null = null

async function loadAirports(): Promise<AirportsIndex> {
  if (airportsCache) {
    return airportsCache
  }

  if (loadingPromise) {
    return loadingPromise
  }

  loadingPromise = (async () => {
    const csvContent = await useStorage('assets:server').getItem<string>('airports.csv')

    if (!csvContent) {
      throw createError({ statusCode: 500, statusMessage: 'Failed to load airports data' })
    }

    const parsed = Papa.parse<AirportRow>(csvContent, {
      header: true,
      skipEmptyLines: true,
    })

    const airports: Airport[] = []
    const byIata = new Map<string, Airport>()

    for (const row of parsed.data) {
      const code = row.iata_code?.trim()
      if (!code) continue

      const airport: Airport = {
        code,
        name: row.name || '',
        lat: parseFloat(row.latitude_deg) || 0,
        lng: parseFloat(row.longitude_deg) || 0,
        municipality: row.municipality || '',
        country: row.iso_country || '',
      }

      airports.push(airport)
      const normalized = code.toUpperCase()
      if (!byIata.has(normalized)) {
        byIata.set(normalized, airport)
      }
    }

    airportsCache = { airports, byIata }
    return airportsCache
  })()

  try {
    return await loadingPromise
  }
  finally {
    loadingPromise = null
  }
}

export async function getAllAirports(): Promise<Airport[]> {
  const { airports } = await loadAirports()
  return airports
}

export async function getAirportByIata(iata: string): Promise<Airport | undefined> {
  const { byIata } = await loadAirports()
  return byIata.get(iata.trim().toUpperCase())
}
