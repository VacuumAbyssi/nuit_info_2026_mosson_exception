<script setup lang="ts">
import { computed, useId } from 'vue'

const props = withDefaults(
  defineProps<{
    values?: number[]
    min?: number
    max?: number
    cyan?: boolean
    critical?: boolean
    tone?: 'emerald' | 'sky' | 'amber' | 'rose'
  }>(),
  {
    values: undefined,
    min: 0,
    max: 100,
    cyan: false,
    critical: false,
    tone: undefined,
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

const resolvedTone = computed(() => {
  if (props.critical) return 'rose'
  if (props.tone) return props.tone
  if (props.cyan) return 'sky'
  return 'emerald'
})

const palette = computed(() => {
  switch (resolvedTone.value) {
    case 'rose':
      return { stroke: '#e11d48', fill: '#e11d48', halo: 'rgba(225,29,72,0.22)' }
    case 'sky':
      return { stroke: '#0284c7', fill: '#0284c7', halo: 'rgba(2,132,199,0.22)' }
    case 'amber':
      return { stroke: '#d97706', fill: '#d97706', halo: 'rgba(217,119,6,0.22)' }
    default:
      return { stroke: '#059669', fill: '#059669', halo: 'rgba(5,150,105,0.22)' }
  }
})

const series = computed(() => {
  if (props.values && props.values.length >= 2) return props.values
  return props.critical
    ? [32, 38, 35, 52, 49, 68, 61, 79, 73, 91, 86]
    : [38, 44, 41, 52, 48, 60, 55, 64, 59, 69, 66]
})

const coords = computed(() => {
  const w = 140
  const h = 44
  const padY = 6
  const low = props.min
  const span = Math.max(1, props.max - low)
  const pts = series.value
  const stepX = w / Math.max(1, pts.length - 1)

  return pts.map((val, idx) => {
    const norm = Math.min(1, Math.max(0, (val - low) / span))
    return {
      x: Number((idx * stepX).toFixed(2)),
      y: Number((h - padY - norm * (h - padY * 2)).toFixed(2)),
    }
  })
})

const linePath = computed(() => {
  const pts = coords.value
  const first = pts[0]
  if (!first) return ''
  let d = `M ${first.x} ${first.y}`
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1]
    const curr = pts[i]
    if (!prev || !curr) continue
    const midX = Number(((prev.x + curr.x) / 2).toFixed(2))
    d += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`
  }
  return d
})

const areaPath = computed(() => {
  const pts = coords.value
  const first = pts[0]
  const last = pts[pts.length - 1]
  if (!first || !last) return ''
  return `${linePath.value} L ${last.x} 44 L ${first.x} 44 Z`
})

const lastPoint = computed(() => coords.value[coords.value.length - 1] ?? { x: 140, y: 22 })
</script>

<template>
  <svg viewBox="0 0 140 44" preserveAspectRatio="none" class="my-1.5 h-12 w-full overflow-visible">
    <defs>
      <linearGradient :id="gradientId" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" :stop-color="palette.fill" stop-opacity="0.26" />
        <stop offset="100%" :stop-color="palette.fill" stop-opacity="0.01" />
      </linearGradient>
    </defs>

    <line x1="0" y1="14" x2="140" y2="14" stroke="#e2e8f0" stroke-dasharray="2 3" stroke-width="0.8" />
    <line x1="0" y1="29" x2="140" y2="29" stroke="#e2e8f0" stroke-dasharray="2 3" stroke-width="0.8" />

    <path :d="areaPath" :fill="`url(#${gradientId})`" />
    <path
      :d="linePath"
      fill="none"
      :stroke="palette.stroke"
      stroke-width="2.2"
      stroke-linecap="round"
      vector-effect="non-scaling-stroke"
    />

    <circle :cx="lastPoint.x" :cy="lastPoint.y" r="5" :fill="palette.halo" />
    <circle
      :cx="lastPoint.x"
      :cy="lastPoint.y"
      r="2.4"
      :fill="palette.stroke"
      stroke="#ffffff"
      stroke-width="1"
    />
  </svg>
</template>
