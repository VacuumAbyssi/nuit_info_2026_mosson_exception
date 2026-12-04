<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import PhysioFluxChart from '@/components/PhysioFluxChart.vue'
import TelemetrySparkline from '@/components/TelemetrySparkline.vue'
import { useAlertStore } from '@/stores/alerts'
import { useMissionStore } from '@/stores/missionStore'

const alertStore = useAlertStore()
const missionStore = useMissionStore()

const currentHeartRate = computed(
  () => missionStore.telemetry?.heartRate ?? alertStore.heartRateBpm,
)
const currentVigilance = computed(
  () => missionStore.telemetry?.vigilance ?? alertStore.vigilancePct,
)
const currentSpeed = computed(() => missionStore.telemetry?.speed ?? alertStore.speedKmh)
const currentVisorBattery = computed(
  () => missionStore.telemetry?.visorBattery ?? alertStore.visorBatteryPct,
)

const isAnomaly = computed(
  () =>
    alertStore.hasVitalAnomaly ||
    currentHeartRate.value > 155 ||
    currentVigilance.value < 40 ||
    currentVisorBattery.value < 15,
)

const pulseHistory = computed(() => {
  if (missionStore.telemetryHistory.length >= 2) {
    return missionStore.telemetryHistory.map((pt) => pt.heartRate)
  }
  return currentHeartRate.value > 155
    ? [116, 122, 130, 138, 146, 155, 161, currentHeartRate.value]
    : [110, 114, 112, 117, 115, 119, 117, currentHeartRate.value]
})

const vigilanceHistory = computed(() => {
  if (missionStore.telemetryHistory.length >= 2) {
    return missionStore.telemetryHistory.map((pt) => pt.vigilance)
  }
  return currentVigilance.value < 40
    ? [82, 74, 66, 55, 47, 39, 34, currentVigilance.value]
    : [86, 85, 84, 85, 83, 84, 83, currentVigilance.value]
})

const speedHistory = computed(() => {
  if (missionStore.telemetryHistory.length >= 2) {
    return missionStore.telemetryHistory.map((pt) => pt.speed)
  }
  return [3.4, 3.6, 3.9, 4.1, 3.8, 3.7, 3.9, currentSpeed.value]
})

const batteryHistory = computed(() => {
  if (missionStore.telemetryHistory.length >= 2) {
    return missionStore.telemetryHistory.map((pt) => pt.visorBattery)
  }
  return [82, 81, 80, 79, 78, 77, 77, currentVisorBattery.value]
})

const metrics = computed(
  () =>
    [
      {
        label: 'Pouls',
        value: String(currentHeartRate.value),
        unit: 'bpm',
        threshold: 'Seuil > 155',
        critical: currentHeartRate.value > 155,
        values: pulseHistory.value,
        min: 80,
        max: 180,
        tone: 'emerald' as const,
      },
      {
        label: 'Vigilance',
        value: String(currentVigilance.value),
        unit: '%',
        threshold: 'Seuil < 40',
        critical: currentVigilance.value < 40,
        values: vigilanceHistory.value,
        min: 0,
        max: 100,
        tone: 'sky' as const,
      },
      {
        label: 'Vitesse',
        value: currentSpeed.value.toFixed(1),
        unit: 'km/h',
        threshold: '0 > 10 min',
        critical: false,
        values: speedHistory.value,
        min: 0,
        max: 6,
        tone: 'amber' as const,
      },
      {
        label: 'Batterie',
        value: String(currentVisorBattery.value),
        unit: '%',
        threshold: 'Seuil < 15',
        critical: currentVisorBattery.value < 15,
        values: batteryHistory.value,
        min: 0,
        max: 100,
        tone: 'emerald' as const,
      },
    ] as const,
)
</script>

<template>
  <div class="space-y-3 p-3 pb-24">
    <div class="space-y-2">
      <button
        type="button"
        class="flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border-2 border-rose-400 bg-rose-50 text-xs font-extrabold text-rose-700 transition hover:bg-rose-100"
        @click="alertStore.triggerVitalsAlert(164, 32)"
      >
        <AppIcon name="activity" />
        SIMULER UN DÉPASSEMENT DE SEUIL VITAUX
      </button>

      <div class="grid grid-cols-2 gap-2">
        <button
          type="button"
          class="min-h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          @click="alertStore.updateVitals({ heartRateBpm: 168 })"
        >
          Pouls critique (168 bpm)
        </button>
        <button
          type="button"
          class="min-h-10 rounded-xl border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
          @click="alertStore.updateVitals({ vigilancePct: 28 })"
        >
          Vigilance critique (28%)
        </button>
      </div>
    </div>

    <AppPanel class="flex items-center gap-4 p-4">
      <span class="grid h-14 w-14 place-items-center rounded-xl bg-slate-100">
        <AppIcon name="glasses" class="h-8 w-8" />
      </span>
      <div>
        <div class="mb-1 flex items-center gap-2">
          <h1 class="font-bold">Namib-Visor Gen-2</h1>
          <span
            :class="[
              'rounded px-1.5 py-1 text-[8px] font-bold',
              isAnomaly ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700',
            ]"
          >
            {{
              isAnomaly
                ? 'ALERTE · SEUIL DÉPASSÉ'
                : `ACTIF · ${missionStore.telemetryHistory.length}/60 PTS`
            }}
          </span>
        </div>
        <p class="text-xs text-slate-500">Capteurs temporaux &amp; oculométrie (flux P2P)</p>
      </div>
    </AppPanel>

    <div class="grid grid-cols-2 gap-3">
      <AppPanel
        v-for="m in metrics"
        :key="m.label"
        :class="`p-3 ${m.critical ? 'border-rose-400 bg-rose-50/40' : ''}`"
      >
        <span class="tech-label">{{ m.label }}</span>
        <div class="mt-1">
          <strong :class="['font-mono text-2xl', m.critical ? 'text-rose-700' : '']">
            {{ m.value }}
          </strong>
          <span class="ml-1 text-[10px] text-slate-500">{{ m.unit }}</span>
        </div>
        <TelemetrySparkline
          :values="[...m.values]"
          :min="m.min"
          :max="m.max"
          :tone="m.tone"
          :critical="m.critical"
        />
        <span class="text-[9px] font-semibold text-rose-600">{{ m.threshold }}</span>
      </AppPanel>
    </div>

    <AppPanel class="p-4">
      <div class="mb-2">
        <span class="tech-label">60 derniers points P2P</span>
        <h2 class="font-bold">Flux physiologique</h2>
      </div>
      <PhysioFluxChart />
    </AppPanel>
  </div>
</template>
