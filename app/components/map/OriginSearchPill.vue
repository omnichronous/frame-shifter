<script setup lang="ts">
import type { AirportOption } from '~/composables/useAirportSearch'
import { formatAirportOption } from '~/composables/useAirportSearch'

defineProps<{
  searchQuery: string
  date: string
  showDropdown: boolean
  airportOptions: AirportOption[] | null | undefined
}>()

const emit = defineEmits<{
  'update:searchQuery': [value: string]
  'update:date': [value: string]
  'focus': []
  'blur': []
  'select': [airport: AirportOption]
}>()
</script>

<template>
  <div class="fixed top-4 left-1/2 -translate-x-1/2 z-30 w-[calc(100%-2rem)] max-w-xl">
    <div class="bg-white/95 backdrop-blur rounded-2xl shadow-lg border border-gray-100 p-2 sm:p-2.5">
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div class="relative flex-1">
          <div class="relative flex items-center">
            <svg
              class="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
            >
              <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
            </svg>
            <input
              :value="searchQuery"
              type="text"
              placeholder="Where are you flying from?"
              aria-label="Where are you flying from?"
              class="w-full h-11 pl-9 pr-3 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
              @input="emit('update:searchQuery', ($event.target as HTMLInputElement).value)"
              @focus="emit('focus')"
              @blur="emit('blur')"
            >
          </div>

          <div
            v-if="showDropdown && airportOptions?.length"
            class="absolute top-full left-0 right-0 mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto z-50"
          >
            <button
              v-for="airport in airportOptions"
              :key="airport.code"
              type="button"
              class="w-full px-3.5 py-2.5 text-left text-sm text-gray-800 hover:bg-gray-100 active:bg-gray-200 transition-colors"
              @mousedown.prevent="emit('select', airport)"
            >
              {{ formatAirportOption(airport) }}
            </button>
          </div>
        </div>

        <div class="sm:w-44">
          <input
            :value="date"
            type="date"
            aria-label="Departure date"
            class="w-full h-11 px-3 rounded-xl border border-gray-200 bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
            @input="emit('update:date', ($event.target as HTMLInputElement).value)"
          >
        </div>
      </div>
    </div>
  </div>
</template>
