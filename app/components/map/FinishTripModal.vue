<script setup lang="ts">
defineProps<{
  show: boolean
  lastLegCode: string
  originCode: string | undefined
}>()

const emit = defineEmits<{
  close: []
  endInLastCity: []
  returnToOrigin: []
}>()
</script>

<template>
  <Transition name="fade">
    <div
      v-if="show"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/30"
      @click.self="emit('close')"
    >
      <div class="bg-white rounded-xl shadow-lg px-6 py-5 mx-4 max-w-sm w-full">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-base font-semibold text-gray-900">How should your trip end?</h2>
          <button
            type="button"
            class="text-gray-400 hover:text-gray-600 transition-colors"
            @click="emit('close')"
          >
            ✕
          </button>
        </div>
        <div class="flex flex-col gap-3">
          <button
            type="button"
            class="w-full h-11 rounded-lg bg-gray-100 text-gray-700 font-medium text-sm active:bg-gray-200 transition-colors"
            @click="emit('endInLastCity')"
          >
            End in {{ lastLegCode }}
          </button>
          <button
            type="button"
            class="w-full h-11 rounded-lg bg-orange-600 text-white font-medium text-sm active:bg-orange-700 transition-colors"
            @click="emit('returnToOrigin')"
          >
            Return to {{ originCode }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>
