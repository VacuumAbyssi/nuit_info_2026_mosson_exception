<script setup lang="ts">
import AppIcon from './AppIcon.vue'

withDefaults(
  defineProps<{
    compact?: boolean
  }>(),
  {
    compact: false,
  },
)
</script>

<template>
  <div class="flex items-center gap-3">
    <span class="grid h-10 w-10 place-items-center rounded-lg bg-slate-900 text-white">
      <AppIcon name="radio" />
    </span>
    <div>
      <strong class="block tracking-[.14em] text-slate-950">NAMIB-LINK</strong>
      <span v-if="!compact" class="tech-label">P2P Telemetry System</span>
    </div>
  </div>
</template>
