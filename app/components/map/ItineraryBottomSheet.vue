<script setup lang="ts">
import type { Leg } from '~/composables/useItinerary'

const props = defineProps<{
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
}>()

const isExpanded = ref(false)

const breadcrumb = computed(() => {
  const codes = props.legs.map(leg => leg.code)
  if (!props.isFinished && !props.isLoopClosed) {
    codes.push('?')
  }
  return codes.join(' → ')
})
</script>

<template>
  <section
    aria-label="Itinerary"
    class="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white rounded-t-2xl shadow-[0_-4px_20px_rgba(0,0,0,0.12)] border-t border-gray-100"
  >
    <!-- Drag handle / expand toggle -->
    <button
      type="button"
      class="w-full pt-2.5 pb-1 flex flex-col items-center justify-center focus:outline-none"
      :aria-expanded="isExpanded"
      aria-label="Toggle itinerary details"
      @click="isExpanded = !isExpanded"
    >
      <span class="w-10 h-1 bg-gray-300 rounded-full" />
    </button>

    <!-- Peek bar -->
    <div class="flex items-center justify-between gap-3 px-4 pb-3 pt-1">
      <button
        type="button"
        class="flex-1 min-w-0 text-left flex items-center gap-2"
        @click="isExpanded = !isExpanded"
      >
        <span class="text-sm font-semibold text-gray-900 truncate">{{ breadcrumb }}</span>
        <svg
          class="w-4 h-4 text-gray-400 shrink-0 transition-transform"
          :class="{ 'rotate-180': isExpanded }"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7" />
        </svg>
      </button>

      <button
        type="button"
        class="shrink-0 h-10 px-4 rounded-xl bg-orange-600 text-white font-semibold text-sm active:bg-orange-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        :disabled="!canFinish"
        @click="emit('finish')"
      >
        {{ isFinished ? 'View Bookings' : 'Finish' }}
      </button>
    </div>

    <!-- Expanded content -->
    <div
      v-if="isExpanded"
      class="border-t border-gray-100 px-4 py-3 max-h-[55vh] overflow-y-auto flex flex-col gap-3"
    >
      <MapItineraryTimeline
        :legs="legs"
        :is-loop-closed="isLoopClosed"
        :is-finished="isFinished"
      />

      <div class="flex items-center gap-2 pt-2 border-t border-gray-100">
        <button
          type="button"
          class="flex-1 h-10 rounded-xl bg-gray-100 text-gray-700 font-medium text-sm active:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          :disabled="!canUndo"
          @click="emit('undo')"
        >
          Undo
        </button>

        <button
          v-if="canCloseLoop && originCode"
          type="button"
          class="flex-1 h-10 rounded-xl border border-orange-200 bg-orange-50 text-orange-700 font-medium text-sm active:bg-orange-100 transition-colors"
          @click="emit('returnToOrigin')"
        >
          + Return to {{ originCode }}
        </button>
      </div>
    </div>
  </section>
</template>
