export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const searchTerm = (query.q as string || '').toLowerCase().trim()

  const airports = await getAllAirports()

  if (!searchTerm) {
    return airports.slice(0, 20)
  }

  const results = airports.filter(airport =>
    airport.code.toLowerCase().includes(searchTerm) ||
    airport.name.toLowerCase().includes(searchTerm) ||
    airport.municipality.toLowerCase().includes(searchTerm),
  )

  return results.slice(0, 20)
})
