<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    x: string
    y: string
    label: string
    tone: 'emerald' | 'sky' | 'slate'
    pulse?: boolean
  }>(),
  {
    pulse: false,
  },
)

const dotToneClass = computed(() => {
  if (props.tone === 'emerald') return 'bg-emerald-600'
  if (props.tone === 'sky') return 'bg-sky-600'
  return 'bg-slate-700'
})
</script>

<template>
  <div class="absolute z-10 -translate-x-1/2 -translate-y-1/2" :style="{ left: x, top: y }">
    <div
      :class="[
        'mx-auto h-4 w-4 rounded-full border-2 border-white shadow',
        dotToneClass,
        pulse ? 'animate-pulse ring-4 ring-sky-300/50' : '',
      ]"
    />
    <span class="mt-1 block whitespace-nowrap rounded bg-white/95 px-1.5 py-1 text-[8px] font-bold shadow">
      {{ label }}
    </span>
  </div>
</template>
