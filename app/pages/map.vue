<script setup lang="ts">
import type { Map } from 'maplibre-gl'
import type { AirportWithPrices } from '~/composables/useAPI'
import type { AirportOption } from '~/composables/useAirportSearch'
import type { Leg } from '~/composables/useItinerary'
import { addStayDaysToApiDate } from '~/composables/useMapDate'

definePageMeta({
  alias: '/',
})

type LngLat = [number, number]

const {
  legs,
  origin,
  isLoopClosed,
  isFinished,
  currentOrigin,
  currentOriginDate,
  setOrigin,
  addDestination,
  updateCurrentOriginDate,
  markAsFinished,
  undoLast,
} = useItinerary()

const { currentDate, dateForApi } = useMapDate(currentOriginDate, updateCurrentOriginDate)
const { searchQuery, showAirportDropdown, airportOptions, handleSearchBlur, resetSearch } = useAirportSearch()
const { destinations, destinationStatus, destinationError, dismissError, retryFetch } = useDestinationFlights(
  currentOrigin,
  currentOriginDate,
  dateForApi,
  isFinished,
)

// Map instance reference
const mapInstance = ref<Map | null>(null)

// Initial map center - must be a constant to maintain reference stability.
const INITIAL_MAP_CENTER: [number, number] = [1.5, 51]

const onMapLoad = (event: { map: Map }) => {
  mapInstance.value = event.map

  if (process.dev || import.meta.env.MODE === 'test') {
    ;(window as any).__mapInstance = event.map
  }

  const lastLeg = legs.value[legs.value.length - 1]
  if (lastLeg) {
    event.map.flyTo({ center: [lastLeg.lng, lastLeg.lat], duration: 800 })
  }
}

const onAirportSelect = (airport: AirportOption) => {
  setOrigin(airport.code, dateForApi.value, airport.lat, airport.lng)
  resetSearch()
}

const createAirportFromLeg = (leg: Leg): AirportWithPrices => ({
  code: leg.code,
  name: leg.code,
  price: 0,
  lat: leg.lat,
  long: leg.lng,
})

// Combine destinations from API with airports from the current path
const availableAirports = computed(() => {
  const destinationsFromApi = destinations.value ?? []
  const destinationCodes = new Set(destinationsFromApi.map(a => a.code))

  const additionalPathAirports = legs.value
    .filter(leg => !destinationCodes.has(leg.code))
    .map(createAirportFromLeg)

  return [...destinationsFromApi, ...additionalPathAirports]
})

const pathAirportCodes = computed(() => new Set(legs.value.map(leg => leg.code)))

const isSelected = (airport: AirportWithPrices) => {
  return origin.value?.code === airport.code || pathAirportCodes.value.has(airport.code)
}

const unselectedAirports = computed(() =>
  isFinished.value ? [] : availableAirports.value.filter(a => !isSelected(a)),
)

const selectedAirports = computed(() =>
  availableAirports.value.filter(a => isSelected(a)),
)

const onMarkerClick = (airport: AirportWithPrices) => {
  if (!origin.value) {
    setOrigin(airport.code, dateForApi.value, airport.lat, airport.long)
    return
  }
  const newDateApi = addStayDaysToApiDate(currentDate.value)
  addDestination(airport.code, newDateApi, airport.lat, airport.long)
}

// GeoJSON LineString from legs
const pathGeoJson = computed(() => {
  const coordinates: LngLat[] = legs.value.map((leg: Leg) => [leg.lng, leg.lat])

  return {
    type: 'FeatureCollection' as const,
    features: coordinates.length < 2
      ? []
      : [{
          type: 'Feature' as const,
          geometry: {
            type: 'LineString' as const,
            coordinates,
          },
          properties: {},
        }],
  }
})

// Finish modal & return preview state
const showFinishModal = ref(false)
const isHoveringReturn = ref(false)

const returnPreviewGeoJson = computed(() => {
  if ((!showFinishModal.value && !isHoveringReturn.value) || !origin.value || legs.value.length < 2) {
    return { type: 'FeatureCollection' as const, features: [] }
  }
  const lastLeg = legs.value[legs.value.length - 1]
  if (!lastLeg) return { type: 'FeatureCollection' as const, features: [] }
  return {
    type: 'FeatureCollection' as const,
    features: [{
      type: 'Feature' as const,
      geometry: {
        type: 'LineString' as const,
        coordinates: [
          [lastLeg.lng, lastLeg.lat],
          [origin.value.lng, origin.value.lat],
        ] as LngLat[],
      },
      properties: {},
    }],
  }
})

const canUndo = computed(() => legs.value.length > 0)
const canFinish = computed(() => legs.value.length >= 2)
const canCloseLoop = computed(() => canFinish.value && !isLoopClosed.value && !isFinished.value)
const lastLegCode = computed(() => legs.value[legs.value.length - 1]?.code ?? '')

const handleFinish = () => {
  if (isFinished.value) {
    navigateTo('/bookings')
    return
  }
  if (isLoopClosed.value) {
    markAsFinished()
    return
  }
  showFinishModal.value = true
}

const handleEndInLastCity = () => {
  showFinishModal.value = false
  markAsFinished()
}

const handleReturnToOrigin = () => {
  if (!origin.value) return
  const newDateApi = addStayDaysToApiDate(currentDate.value)
  addDestination(origin.value.code, newDateApi, origin.value.lat, origin.value.lng)
  showFinishModal.value = false
  isHoveringReturn.value = false
  markAsFinished()
}

const handleUndo = () => {
  if (!canUndo.value) return
  undoLast()
}

onMounted(() => {
  const handleKeydown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return
    }
    if (e.key === 'Backspace' && canUndo.value) {
      handleUndo()
    }
  }
  window.addEventListener('keydown', handleKeydown)
  onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
})

watch(legs, (newLegs) => {
  const lastLeg = newLegs[newLegs.length - 1]
  if (lastLeg && mapInstance.value) {
    mapInstance.value.flyTo({
      center: [lastLeg.lng, lastLeg.lat],
      duration: 800,
    })
  }
})
</script>

<template>
  <div class="relative h-screen w-screen overflow-hidden">
    <!-- Map canvas (ClientOnly) -->
    <ClientOnly>
      <MglMap
        map-style="https://demotiles.maplibre.org/style.json"
        :center="INITIAL_MAP_CENTER"
        :zoom="4"
        @map:load="onMapLoad"
      >
        <MapMarkers
          :unselected-airports="unselectedAirports"
          :selected-airports="selectedAirports"
          :legs="legs"
          :origin="origin"
          :is-finished="isFinished"
          :can-close-loop="canCloseLoop"
          @select-marker="onMarkerClick"
          @return-to-origin="handleReturnToOrigin"
          @end-in-last-city="handleEndInLastCity"
        />

        <!-- Path between clicked markers -->
        <MglGeoJsonSource source-id="clicked-path" :data="pathGeoJson">
          <MglLineLayer
            layer-id="clicked-path"
            :layout="{ 'line-cap': 'round', 'line-join': 'round' }"
            :paint="{
              'line-color': '#ff6200',
              'line-width': 3,
            }"
          />
        </MglGeoJsonSource>

        <!-- Dashed return preview line -->
        <MglGeoJsonSource source-id="return-preview" :data="returnPreviewGeoJson">
          <MglLineLayer
            layer-id="return-preview"
            :layout="{ 'line-cap': 'round', 'line-join': 'round' }"
            :paint="{
              'line-color': '#ff6200',
              'line-width': 2,
              'line-dasharray': [4, 4],
            }"
          />
        </MglGeoJsonSource>
      </MglMap>
    </ClientOnly>

    <!-- Empty state: floating search pill -->
    <MapOriginSearchPill
      v-if="!currentOrigin"
      v-model:search-query="searchQuery"
      v-model:date="currentDate"
      :show-dropdown="showAirportDropdown"
      :airport-options="airportOptions"
      @focus="showAirportDropdown = true"
      @blur="handleSearchBlur"
      @select="onAirportSelect"
    />

    <!-- Building / Finished state floating shell -->
    <template v-else>
      <MapNextLegPill
        v-if="!isFinished"
        v-model:date="currentDate"
        :current-origin="currentOrigin"
        :can-undo="canUndo"
        @undo="handleUndo"
      />

      <MapItineraryRail
        :legs="legs"
        :origin-code="origin?.code ?? null"
        :is-loop-closed="isLoopClosed"
        :is-finished="isFinished"
        :can-undo="canUndo"
        :can-finish="canFinish"
        :can-close-loop="canCloseLoop"
        @undo="handleUndo"
        @finish="handleFinish"
        @return-to-origin="handleReturnToOrigin"
        @hover-return="isHoveringReturn = $event"
      />

      <MapItineraryBottomSheet
        :legs="legs"
        :origin-code="origin?.code ?? null"
        :is-loop-closed="isLoopClosed"
        :is-finished="isFinished"
        :can-undo="canUndo"
        :can-finish="canFinish"
        :can-close-loop="canCloseLoop"
        @undo="handleUndo"
        @finish="handleFinish"
        @return-to-origin="handleReturnToOrigin"
      />
    </template>

    <!-- Destination loading overlay -->
    <Transition name="fade">
      <div
        v-if="destinationStatus === 'pending' && !isFinished"
        class="fixed inset-0 z-40 flex items-center justify-center bg-black/10 pointer-events-none"
      >
        <div class="rounded-xl bg-white/90 px-4 py-3 shadow-lg flex items-center gap-2 text-sm font-medium text-gray-600">
          <svg width="32" height="32" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" class="text-gray-700" fill="currentColor">
            <path d="M12,1A11,11,0,1,0,23,12,11,11,0,0,0,12,1Zm0,20a9,9,0,1,1,9-9A9,9,0,0,1,12,21Z" opacity="0.25" />
            <rect class="origin-center animate-[spin_9s_linear_infinite]" x="11" y="6" rx="1" width="2" height="7" />
            <rect class="origin-center animate-[spin_0.75s_linear_infinite]" x="11" y="11" rx="1" width="2" height="9" />
          </svg>
          Loading destinations…
        </div>
      </div>
    </Transition>

    <!-- Destination error banner -->
    <div
      v-if="destinationError && !dismissError"
      class="fixed bottom-24 md:bottom-6 left-4 right-4 md:left-[22rem] md:right-auto md:max-w-md z-50 flex items-center gap-3 rounded-xl bg-red-50 border border-red-200 px-4 py-3 shadow-lg"
    >
      <span class="flex-1 text-sm text-red-700">Failed to load destinations</span>
      <button
        type="button"
        class="text-sm font-medium text-red-700 hover:text-red-900 transition-colors"
        @click="retryFetch"
      >
        Retry
      </button>
      <button
        type="button"
        class="text-red-400 hover:text-red-600 transition-colors"
        @click="dismissError = true"
      >
        ✕
      </button>
    </div>

    <!-- Finish modal -->
    <MapFinishTripModal
      :show="showFinishModal"
      :last-leg-code="lastLegCode"
      :origin-code="origin?.code"
      @close="showFinishModal = false"
      @end-in-last-city="handleEndInLastCity"
      @return-to-origin="handleReturnToOrigin"
    />
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>