<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from '@/types/ui'

const props = withDefaults(
  defineProps<{
    label: string
    value: string
    pct: number
    tone?: 'emerald' | 'sky' | 'amber' | 'rose'
    icon: IconName
  }>(),
  {
    tone: 'emerald',
  },
)

const toneClasses = computed(() => {
  if (props.tone === 'rose') return { bar: 'bg-rose-600', text: 'text-rose-700' }
  if (props.tone === 'sky') return { bar: 'bg-sky-600', text: 'text-sky-700' }
  if (props.tone === 'amber') return { bar: 'bg-amber-600', text: 'text-amber-700' }
  return { bar: 'bg-emerald-600', text: 'text-emerald-700' }
})
</script>

<template>
  <div>
    <div class="mb-2 flex items-end justify-between">
      <span class="flex items-center gap-2 text-xs font-semibold text-slate-600">
        <AppIcon :name="icon" :class="`h-4 w-4 ${toneClasses.text}`" />
        {{ label }}
      </span>
      <strong class="font-mono text-sm tabular-nums text-slate-950">{{ value }}</strong>
    </div>
    <div class="h-3 overflow-hidden rounded-full bg-slate-200">
      <div :class="['h-full rounded-full', toneClasses.bar]" :style="{ width: `${pct}%` }" />
    </div>
  </div>
</template>
