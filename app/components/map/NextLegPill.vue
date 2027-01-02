<script setup lang="ts">
defineProps<{
  currentOrigin: string
  date: string
  canUndo: boolean
}>()

const emit = defineEmits<{
  'update:date': [value: string]
  'undo': []
}>()
</script>

<template>
  <div class="fixed top-4 left-4 right-4 md:right-auto md:left-[22rem] z-30 flex items-center gap-2 pointer-events-none">
    <div class="pointer-events-auto inline-flex items-center gap-2.5 bg-white/95 backdrop-blur rounded-2xl shadow-lg border border-gray-100 px-3 py-2 max-w-full">
      <div class="flex items-center gap-1.5 min-w-0">
        <span class="w-2 h-2 rounded-full bg-orange-600 shrink-0" />
        <span class="text-xs text-gray-500 hidden sm:inline">Next from</span>
        <span class="text-sm font-semibold text-gray-900" data-testid="current-origin">{{ currentOrigin }}</span>
        <button
          v-if="canUndo"
          type="button"
          aria-label="Remove last stop"
          title="Remove last stop"
          class="ml-0.5 text-gray-400 hover:text-gray-600 transition-colors p-0.5 rounded"
          @click="emit('undo')"
        >
          ✕
        </button>
      </div>

      <span class="h-5 w-px bg-gray-200 shrink-0" />

      <input
        :value="date"
        type="date"
        aria-label="Next leg departure date"
        class="h-8 px-2 rounded-lg border border-gray-200 bg-white text-gray-900 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
        @input="emit('update:date', ($event.target as HTMLInputElement).value)"
      >
    </div>
  </div>
</template>
