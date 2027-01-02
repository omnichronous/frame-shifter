export interface AirportOption {
  code: string
  name: string
  lat: number
  lng: number
  municipality: string
  country: string
}

export function formatAirportOption(airport: AirportOption): string {
  return `${airport.code} - ${airport.name}${airport.municipality ? `, ${airport.municipality}` : ''} (${airport.country})`
}

export function useAirportSearch() {
  const searchQuery = ref('')
  const showAirportDropdown = ref(false)

  const { data: airportOptions } = useFetch<AirportOption[]>('/api/airports', {
    query: computed(() => ({ q: searchQuery.value })),
    server: false,
  })

  const handleSearchBlur = () => {
    // Delay hiding dropdown to allow click/mousedown events to fire
    window.setTimeout(() => {
      showAirportDropdown.value = false
    }, 200)
  }

  const resetSearch = () => {
    searchQuery.value = ''
    showAirportDropdown.value = false
  }

  return {
    searchQuery,
    showAirportDropdown,
    airportOptions,
    formatAirportOption,
    handleSearchBlur,
    resetSearch,
  }
}
