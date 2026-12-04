<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from './AppIcon.vue'
import type { IconName } from '@/types/ui'

const props = defineProps<{
  tone: 'amber' | 'sky' | 'rose'
  icon: IconName
  text: string
}>()

const toneClass = computed(() => {
  if (props.tone === 'rose') return 'border-rose-300 bg-rose-50 text-rose-700'
  if (props.tone === 'sky') return 'border-sky-300 bg-sky-50 text-sky-700'
  return 'border-amber-300 bg-amber-50 text-amber-700'
})
</script>

<template>
  <button
    type="button"
    :class="[
      'flex min-h-12 w-full items-center gap-2 rounded-lg border px-3 text-left text-[10px] font-extrabold',
      toneClass,
    ]"
  >
    <AppIcon :name="icon" class="h-4 w-4 shrink-0" />
    {{ text }}
  </button>
</template>
