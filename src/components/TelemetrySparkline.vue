<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    cyan?: boolean
    critical?: boolean
    values?: number[]
    min?: number
    max?: number
  }>(),
  {
    cyan: false,
    critical: false,
  },
)

const points = computed(() => {
  if (props.values && props.values.length >= 2) {
    const slice = props.values.slice(-24)
    const minVal = props.min ?? Math.min(...slice)
    const maxVal = props.max ?? Math.max(...slice)
    const range = Math.max(1, maxVal - minVal)
    const stepX = 120 / (slice.length - 1)

    return slice
      .map((val, idx) => {
        const clamped = Math.max(minVal, Math.min(maxVal, val))
        const normalized = (clamped - minVal) / range
        const x = Number((idx * stepX).toFixed(1))
        const y = Number((35 - normalized * 30).toFixed(1))
        return `${x},${y}`
      })
      .join(' ')
  }

  return props.critical
    ? '0,34 12,31 24,35 36,22 48,25 60,11 72,18 84,6 96,14 108,3 120,8'
    : '0,27 12,24 24,26 36,20 48,22 60,14 72,18 84,12 96,16 108,9 120,12'
})

const strokeColor = computed(() => {
  if (props.critical) return '#e11d48'
  if (props.cyan) return '#0284c7'
  return '#059669'
})
</script>

<template>
  <svg viewBox="0 0 120 40" preserveAspectRatio="none" class="h-12 w-full">
    <path d="M0 34H120" stroke="#e2e8f0" />
    <polyline
      :points="points"
      fill="none"
      :stroke="strokeColor"
      stroke-width="2.5"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>
