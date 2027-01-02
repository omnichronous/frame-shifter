<script setup lang="ts">
import type { Leg } from '~/composables/useItinerary'
import { DEFAULT_STAY_NIGHTS, formatLegDate } from '~/composables/useMapDate'

const props = defineProps<{
  legs: readonly Leg[]
  isLoopClosed: boolean
  isFinished: boolean
}>()

const getDotClass = (index: number) => {
  if (index === 0) return 'bg-green-600 ring-4 ring-green-100'
  if (index === props.legs.length - 1 && props.isLoopClosed) return 'bg-green-600'
  return 'bg-orange-600'
}

const getLegLabel = (index: number) => {
  if (index === 0) return 'Origin'
  if (index === props.legs.length - 1 && props.isLoopClosed) return 'Return'
  return `Stop ${index}`
}
</script>

<template>
  <div class="flex flex-col">
    <template v-for="(leg, index) in legs" :key="`${leg.code}-${index}`">
      <!-- Stay connector between legs -->
      <div v-if="index > 0" class="flex items-center gap-3 pl-2 py-1">
        <div class="w-0.5 h-5 bg-gray-200 ml-[3px]" />
        <span class="text-[11px] font-medium text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full">
          {{ DEFAULT_STAY_NIGHTS }} nights
        </span>
      </div>

      <!-- Leg node -->
      <div class="flex items-center gap-3 py-1">
        <span
          class="w-2.5 h-2.5 rounded-full shrink-0 ml-[1px]"
          :class="getDotClass(index)"
        />
        <div class="flex-1 min-w-0 flex items-baseline justify-between gap-2">
          <div class="flex items-baseline gap-1.5 min-w-0">
            <span class="text-sm font-semibold text-gray-900">{{ leg.code }}</span>
            <span class="text-xs text-gray-400">{{ getLegLabel(index) }}</span>
          </div>
          <span class="text-xs text-gray-500 shrink-0">{{ formatLegDate(leg.date) }}</span>
        </div>
      </div>
    </template>

    <!-- Dotted "Next stop?" slot -->
    <template v-if="!isFinished && !isLoopClosed">
      <div class="flex items-center gap-3 pl-2 py-1">
        <div class="w-0.5 h-5 border-l-2 border-dashed border-gray-300 ml-[3px]" />
      </div>
      <div class="flex items-center gap-3 py-1">
        <span class="w-2.5 h-2.5 rounded-full border-2 border-dashed border-gray-300 shrink-0 ml-[1px]" />
        <div class="flex-1 border border-dashed border-gray-300 rounded-lg px-3 py-1.5 text-xs text-gray-500">
          Next stop?
        </div>
      </div>
    </template>
  </div>
</template>
