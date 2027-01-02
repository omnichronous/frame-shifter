export interface FlightDestination {
  code: string
  name: string
  price: number
  lat: number
  long: number
}

export default defineEventHandler(async (event): Promise<FlightDestination[]> => {
  const query = getQuery(event)
  const origin = typeof query.origin === 'string' ? query.origin.trim() : ''
  const date = typeof query.date === 'string' ? query.date.trim() : ''

  if (!origin || !date) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing required query parameters: origin and date',
    })
  }

  const response = await fetchTequilaFlights(origin, date)
  const flights: FlightDestination[] = []

  for (const flight of response.data) {
    const airport = await getAirportByIata(flight.flyTo)
    if (!airport) continue

    flights.push({
      code: flight.flyTo,
      name: flight.cityTo,
      price: flight.price,
      lat: airport.lat,
      long: airport.lng,
    })
  }

  return flights
})
