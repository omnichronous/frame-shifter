<script setup lang="ts">
import type { Leg } from '~/composables/useItinerary'

defineProps<{
  legs: readonly Leg[]
  originCode: string | null
  isLoopClosed: boolean
  isFinished: boolean
  canUndo: boolean
  canFinish: boolean
  canCloseLoop: boolean
}>()

const emit = defineEmits<{
  undo: []
  finish: []
  returnToOrigin: []
  'hover-return': [hovering: boolean]
}>()
</script>

<template>
  <aside
    aria-label="Itinerary"
    class="hidden md:flex fixed top-4 left-4 z-30 w-80 max-h-[calc(100vh-2rem)] flex-col bg-white/95 backdrop-blur rounded-2xl shadow-lg border border-gray-100 overflow-hidden"
  >
    <div class="flex items-center justify-between px-4 py-3 border-b border-gray-100">
      <div>
        <h2 class="text-sm font-semibold text-gray-900">Your Itinerary</h2>
        <p class="text-xs text-gray-500">
          {{ legs.length }} {{ legs.length === 1 ? 'stop' : 'stops' }}
        </p>
      </div>
      <button
        type="button"
        class="px-2.5 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-medium hover:bg-gray-200 active:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="!canUndo"
        @click="emit('undo')"
      >
        Undo
      </button>
    </div>

    <div class="flex-1 overflow-y-auto px-4 py-3">
      <MapItineraryTimeline
        :legs="legs"
        :is-loop-closed="isLoopClosed"
        :is-finished="isFinished"
      />
    </div>

    <div class="p-3 border-t border-gray-100 flex flex-col gap-2 bg-white">
      <button
        v-if="canCloseLoop && originCode"
        type="button"
        class="w-full h-10 rounded-xl border border-orange-200 bg-orange-50 text-orange-700 font-medium text-sm hover:bg-orange-100 active:bg-orange-200 transition-colors"
        @click="emit('returnToOrigin')"
        @mouseenter="emit('hover-return', true)"
        @mouseleave="emit('hover-return', false)"
      >
        + Return to {{ originCode }}
      </button>

      <button
        type="button"
        class="w-full h-11 rounded-xl bg-orange-600 text-white font-semibold text-sm hover:bg-orange-700 active:bg-orange-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="!canFinish"
        @click="emit('finish')"
      >
        {{ isFinished ? 'View Bookings' : 'Finish' }}
      </button>
    </div>
  </aside>
</template>
