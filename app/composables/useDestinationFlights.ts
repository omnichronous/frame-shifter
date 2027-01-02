import type { AirportWithPrices } from '~/composables/useAPI'

export function useDestinationFlights(
  currentOrigin: ComputedRef<string | null>,
  currentOriginDate: ComputedRef<string | null>,
  dateForApi: ComputedRef<string>,
  isFinished: Readonly<Ref<boolean>>,
) {
  const {
    data: destinations,
    status: destinationStatus,
    error: destinationError,
    execute: fetchDestinations,
  } = useFetch<AirportWithPrices[]>('/api/flights', {
    server: false,
    query: computed(() => ({
      origin: currentOrigin.value,
      date: dateForApi.value,
    })),
    immediate: !!currentOrigin.value,
    watch: false,
  })

  watch([currentOrigin, currentOriginDate], ([newOrigin, newDate]) => {
    if (newOrigin && newDate && !isFinished.value) {
      destinations.value = undefined
      fetchDestinations()
    }
  })

  const dismissError = ref(false)
  watch(destinationError, () => {
    dismissError.value = false
  })

  const retryFetch = () => {
    destinations.value = undefined
    fetchDestinations()
  }

  return {
    destinations,
    destinationStatus,
    destinationError,
    dismissError,
    retryFetch,
  }
}
