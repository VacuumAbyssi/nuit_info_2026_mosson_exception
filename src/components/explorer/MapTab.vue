<script setup lang="ts">
import TacticalMap from '@/components/TacticalMap.vue'

const stats = [
  ['Parcourue', '4.8 km'],
  ['Restante', '2.1 km'],
  ['Cap', '142° SE'],
  ['ETA', '38 min'],
] as const
</script>

<template>
  <div class="pb-20">
    <TacticalMap />
    <div class="grid grid-cols-4 border-b border-slate-300 bg-white p-3 text-center">
      <div v-for="[k, v] in stats" :key="k" class="border-r border-slate-200 last:border-0">
        <span class="tech-label">{{ k }}</span>
        <strong class="mt-1 block font-mono text-xs">{{ v }}</strong>
      </div>
    </div>
  </div>
</template>
