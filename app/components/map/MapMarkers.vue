<script setup lang="ts">
import type { AirportWithPrices } from '~/composables/useAPI'
import type { Leg } from '~/composables/useItinerary'

const props = defineProps<{
  unselectedAirports: AirportWithPrices[]
  selectedAirports: AirportWithPrices[]
  legs: readonly Leg[]
  origin: Leg | null
  isFinished: boolean
  canCloseLoop: boolean
}>()

const emit = defineEmits<{
  selectMarker: [airport: AirportWithPrices]
  returnToOrigin: []
  endInLastCity: []
}>()

const MARKER_BASE_CLASS = 'rounded-full transition-transform hover:scale-110 cursor-pointer shadow-md border-2 border-white'
const MARKER_PRICE_CLASS = 'px-2 py-1 text-xs font-semibold whitespace-nowrap'
const MARKER_DOT_CLASS = 'w-4 h-4'
const MARKER_ORIGIN_CLASS = 'w-6 h-6 bg-green-600 ring-4 ring-green-200'
const MARKER_ACTIVE_CLASS = 'bg-orange-600'
const MARKER_DEFAULT_CLASS = 'bg-blue-500 text-white'

const pathAirportCodes = computed(() => new Set(props.legs.map(leg => leg.code)))

const legIndex = (airport: AirportWithPrices) => {
  return props.legs.findIndex(leg => leg.code === airport.code)
}

const isFirstLeg = (airport: AirportWithPrices) => {
  return props.legs[0]?.code === airport.code
}

const isLastLeg = (airport: AirportWithPrices) => {
  const lastLeg = props.legs[props.legs.length - 1]
  return lastLeg?.code === airport.code && airport.code !== props.origin?.code
}

const getMarkerClass = (airport: AirportWithPrices) => {
  if (props.origin?.code === airport.code) return MARKER_ORIGIN_CLASS
  if (pathAirportCodes.value.has(airport.code)) return MARKER_ACTIVE_CLASS
  return MARKER_DEFAULT_CLASS
}
</script>

<template>
  <!-- Unselected markers (with prices) -->
  <MglMarker
    v-for="airport in unselectedAirports"
    :key="airport.code"
    :coordinates="[airport.long, airport.lat]"
  >
    <template #marker>
      <button
        :class="[MARKER_BASE_CLASS, MARKER_PRICE_CLASS, MARKER_DEFAULT_CLASS]"
        class="!z-10"
        :aria-label="`Select ${airport.code} for ${formatPrice(airport.price)}`"
        @click.stop="emit('selectMarker', airport)"
      >
        {{ formatPrice(airport.price) }}
      </button>
    </template>
  </MglMarker>

  <!-- Selected markers (rendered on top) -->
  <MglMarker
    v-for="airport in selectedAirports"
    :key="`selected-${airport.code}`"
    :coordinates="[airport.long, airport.lat]"
  >
    <template #marker>
      <!-- === FINISHED STATE markers === -->
      <!-- Departure (first leg) -->
      <div
        v-if="isFinished && isFirstLeg(airport)"
        class="flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white shadow-md border-2 border-white pointer-events-none !z-20"
        :aria-label="`${airport.code} - departure`"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
        </svg>
      </div>
      <!-- Arrival (last leg) -->
      <div
        v-else-if="isFinished && isLastLeg(airport)"
        class="flex items-center justify-center w-8 h-8 rounded-full bg-orange-600 text-white shadow-md border-2 border-white pointer-events-none !z-20"
        :aria-label="`${airport.code} - arrival`"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5" />
        </svg>
      </div>
      <!-- Middle leg (numbered) -->
      <div
        v-else-if="isFinished"
        class="flex items-center justify-center w-8 h-8 rounded-full bg-orange-600 text-white text-xs font-bold shadow-md border-2 border-white pointer-events-none !z-20"
        :aria-label="`${airport.code} - leg ${legIndex(airport) + 1}`"
      >
        {{ legIndex(airport) + 1 }}
      </div>

      <!-- === BUILDING STATE markers === -->
      <!-- Origin marker with return hint -->
      <div
        v-else-if="origin?.code === airport.code && canCloseLoop"
        class="group relative flex flex-col items-center !z-20"
      >
        <div
          class="absolute bottom-full mb-2 px-2.5 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-medium whitespace-nowrap shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 pointer-events-none"
        >
          Return to {{ airport.code }}
          <span class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </div>
        <button
          type="button"
          class="relative flex items-center justify-center w-8 h-8 rounded-full bg-green-600 text-white shadow-md border-2 border-white cursor-pointer hover:scale-110 transition-transform"
          :aria-label="`Return to ${airport.code}`"
          @click.stop="emit('returnToOrigin')"
        >
          <svg class="relative w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 15L3 9m0 0l6-6M3 9h12a6 6 0 010 12h-3" />
          </svg>
        </button>
      </div>
      <!-- Last leg marker with end-here hint -->
      <div
        v-else-if="isLastLeg(airport) && canCloseLoop"
        class="group relative flex flex-col items-center !z-20"
      >
        <div
          class="absolute bottom-full mb-2 px-2.5 py-1.5 rounded-lg bg-gray-900 text-white text-xs font-medium whitespace-nowrap shadow-lg opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-150 pointer-events-none"
        >
          End in {{ airport.code }}
          <span class="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900" />
        </div>
        <button
          type="button"
          class="relative flex items-center justify-center w-8 h-8 rounded-full bg-orange-600 text-white shadow-md border-2 border-white cursor-pointer hover:scale-110 transition-transform"
          :aria-label="`End in ${airport.code}`"
          @click.stop="emit('endInLastCity')"
        >
          <svg class="relative w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
          </svg>
        </button>
      </div>
      <!-- Normal selected marker -->
      <button
        v-else
        :class="[MARKER_BASE_CLASS, MARKER_DOT_CLASS, getMarkerClass(airport)]"
        class="!z-20"
        :aria-label="`Selected airport ${airport.code}`"
        @click.stop="emit('selectMarker', airport)"
      />
    </template>
  </MglMarker>
</template>
