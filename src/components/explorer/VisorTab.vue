<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import TelemetrySparkline from '@/components/TelemetrySparkline.vue'
import { useMissionStore } from '@/stores/missionStore'

defineEmits<{
  triggerCritical: []
}>()

const missionStore = useMissionStore()

const heartRateHistory = computed(() =>
  missionStore.telemetryHistory.map((point) => point.heartRate),
)
const vigilanceHistory = computed(() =>
  missionStore.telemetryHistory.map((point) => point.vigilance),
)
const speedHistory = computed(() => missionStore.telemetryHistory.map((point) => point.speed))
const visorBatteryHistory = computed(() =>
  missionStore.telemetryHistory.map((point) => point.visorBattery),
)

const isCriticalTelemetry = computed(() => {
  const t = missionStore.telemetry
  if (!t) return false
  return t.heartRate > 155 || t.vigilance < 40
})

const metrics = computed(() => {
  const t = missionStore.telemetry
  return [
    {
      label: 'Pouls',
      value: String(t?.heartRate ?? 118),
      unit: 'bpm',
      threshold: 'Seuil > 155',
      values: heartRateHistory.value,
      min: 60,
      max: 180,
      cyan: false,
      critical: (t?.heartRate ?? 118) > 155,
    },
    {
      label: 'Vigilance',
      value: String(t?.vigilance ?? 82),
      unit: '%',
      threshold: 'Seuil < 40',
      values: vigilanceHistory.value,
      min: 0,
      max: 100,
      cyan: true,
      critical: (t?.vigilance ?? 82) < 40,
    },
    {
      label: 'Vitesse',
      value: (t?.speed ?? 3.8).toFixed(1),
      unit: 'km/h',
      threshold: '0 > 10 min',
      values: speedHistory.value,
      min: 0,
      max: 8,
      cyan: false,
      critical: false,
    },
    {
      label: 'Batterie',
      value: String(t?.visorBattery ?? 76),
      unit: '%',
      threshold: 'Seuil < 15',
      values: visorBatteryHistory.value,
      min: 0,
      max: 100,
      cyan: false,
      critical: (t?.visorBattery ?? 76) < 15,
    },
  ]
})
</script>

<template>
  <div class="space-y-3 p-3 pb-24">
    <button
      type="button"
      class="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border-2 border-rose-400 bg-rose-50 text-xs font-extrabold text-rose-700"
      @click="$emit('triggerCritical')"
    >
      <AppIcon name="activity" />
      SIMULER UN DÉPASSEMENT DE SEUIL
    </button>

    <AppPanel class="flex items-center gap-4 p-4">
      <span class="grid h-14 w-14 place-items-center rounded-xl bg-slate-100">
        <AppIcon name="glasses" class="h-8 w-8" />
      </span>
      <div>
        <div class="mb-1 flex items-center gap-2">
          <h1 class="font-bold">Namib-Visor Gen-2</h1>
          <span class="rounded bg-emerald-50 px-1.5 py-1 text-[8px] font-bold text-emerald-700">
            ACTIF · {{ missionStore.telemetryHistory.length }}/60 PTS
          </span>
        </div>
        <p class="text-xs text-slate-500">Capteurs temporaux &amp; oculométrie (flux P2P)</p>
      </div>
    </AppPanel>

    <div class="grid grid-cols-2 gap-3">
      <AppPanel v-for="metric in metrics" :key="metric.label" class="p-3">
        <span class="tech-label">{{ metric.label }}</span>
        <div class="mt-1">
          <strong class="font-mono text-2xl">{{ metric.value }}</strong>
          <span class="ml-1 text-[10px] text-slate-500">{{ metric.unit }}</span>
        </div>
        <TelemetrySparkline
          :cyan="metric.cyan"
          :critical="metric.critical"
          :values="metric.values"
          :min="metric.min"
          :max="metric.max"
        />
        <span class="text-[9px] font-semibold text-rose-600">{{ metric.threshold }}</span>
      </AppPanel>
    </div>

    <AppPanel class="p-4">
      <div class="mb-2 flex justify-between">
        <div>
          <span class="tech-label">60 derniers points P2P</span>
          <h2 class="font-bold">Flux physiologique</h2>
        </div>
        <div class="text-[9px]">
          <span class="text-emerald-700">● Pouls</span>
          <br />
          <span class="text-sky-700">● Vigilance</span>
        </div>
      </div>

      <div class="relative h-32 border-b border-l border-slate-200">
        <div class="absolute top-4 w-full border-t-2 border-dashed border-rose-400">
          <span class="bg-white text-[8px] font-bold text-rose-600">SEUIL CRITIQUE</span>
        </div>
        <TelemetrySparkline
          :critical="isCriticalTelemetry"
          :values="heartRateHistory"
          :min="60"
          :max="180"
        />
        <div class="-mt-8">
          <TelemetrySparkline cyan :values="vigilanceHistory" :min="0" :max="100" />
        </div>
      </div>
    </AppPanel>
  </div>
</template>
