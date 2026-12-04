<script setup lang="ts">
import { computed } from 'vue'
import TacticalMap from '@/components/TacticalMap.vue'
import { useMissionStore } from '@/stores/missionStore'
import { useNavigationStore } from '@/stores/navigation'

const missionStore = useMissionStore()
const navigationStore = useNavigationStore()

const stats = computed(
  () =>
    [
      ['Parcourue', navigationStore.traveledLabel],
      ['Restante', navigationStore.remainingLabel],
      ['Cap', navigationStore.bearingLabel],
      ['ETA', navigationStore.etaLabel],
    ] as const,
)

const destinationOriginLabel = computed(() => {
  const dest = navigationStore.destination
  if (!dest) return ''
  if (dest.setBy === 'hq' || dest.source === 'hq') return 'Assignée par le QG'
  return dest.source === 'search' ? 'Recherche' : 'Appui long'
})

function formatCoord(value: number, pos: string, neg: string): string {
  return `${Math.abs(value).toFixed(4)}° ${value >= 0 ? pos : neg}`
}

function clearDestination() {
  navigationStore.clearDestination()
  void missionStore.clearSharedDestination()
}
</script>

<template>
  <div class="pb-24">
    <TacticalMap role="explorer" />

    <div class="grid grid-cols-4 border-b border-slate-300 bg-white p-3 text-center">
      <div v-for="[k, v] in stats" :key="k" class="border-r border-slate-200 last:border-0">
        <span class="tech-label">{{ k }}</span>
        <strong class="mt-1 block font-mono text-xs text-slate-950">{{ v }}</strong>
      </div>
    </div>

    <div
      v-if="navigationStore.destination"
      class="m-3 rounded-xl border border-slate-300 bg-white p-3 shadow-sm"
    >
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <span class="tech-label text-sky-700">
            Destination active · {{ destinationOriginLabel }}
          </span>
          <h2 class="truncate text-sm font-bold text-slate-950">
            {{ navigationStore.destination.label }}
          </h2>
          <p class="mt-0.5 font-mono text-[10px] text-slate-500">
            Position : {{ formatCoord(navigationStore.userCoords[0], 'N', 'S') }} ·
            {{ formatCoord(navigationStore.userCoords[1], 'E', 'O') }}
          </p>
        </div>

        <button
          type="button"
          class="shrink-0 rounded-lg border border-slate-300 px-2.5 py-1.5 text-[10px] font-bold text-slate-700 hover:border-rose-400 hover:text-rose-700"
          @click="clearDestination"
        >
          Effacer
        </button>
      </div>

      <div class="mt-2.5 flex items-center justify-between text-[11px]">
        <span class="text-slate-600">
          Parcourue : <b class="font-mono text-slate-900">{{ navigationStore.traveledLabel }}</b>
        </span>
        <span class="text-slate-600">
          Restante : <b class="font-mono text-sky-700">{{ navigationStore.remainingLabel }}</b>
        </span>
      </div>

      <div class="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-200">
        <div
          class="h-full rounded-full bg-sky-600 transition-all"
          :style="{ width: `${navigationStore.progressPct}%` }"
        />
      </div>
    </div>
  </div>
</template>
