<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import TelemetrySparkline from '@/components/TelemetrySparkline.vue'
import { useAlertStore } from '@/stores/alerts'

const alertStore = useAlertStore()

const metrics = computed(
  () =>
    [
      ['Pouls', String(alertStore.heartRateBpm), 'bpm', 'Seuil > 155', alertStore.heartRateBpm > 155],
      ['Vigilance', String(alertStore.vigilancePct), '%', 'Seuil < 40', alertStore.vigilancePct < 40],
      ['Vitesse', String(alertStore.speedKmh), 'km/h', '0 > 10 min', false],
      [
        'Batterie',
        String(alertStore.visorBatteryPct),
        '%',
        'Seuil < 15',
        alertStore.visorBatteryPct < 15,
      ],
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
              alertStore.hasVitalAnomaly
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700',
            ]"
          >
            {{ alertStore.hasVitalAnomaly ? 'ALERTE · SEUIL DÉPASSÉ' : 'ACTIF · 1 HZ' }}
          </span>
        </div>
        <p class="text-xs text-slate-500">Capteurs temporaux &amp; oculométrie</p>
      </div>
    </AppPanel>

    <div class="grid grid-cols-2 gap-3">
      <AppPanel
        v-for="([label, value, unit, threshold, critical], i) in metrics"
        :key="label"
        :class="`p-3 ${critical ? 'border-rose-400 bg-rose-50/40' : ''}`"
      >
        <span class="tech-label">{{ label }}</span>
        <div class="mt-1">
          <strong :class="['font-mono text-2xl', critical ? 'text-rose-700' : '']">
            {{ value }}
          </strong>
          <span class="ml-1 text-[10px] text-slate-500">{{ unit }}</span>
        </div>
        <TelemetrySparkline :cyan="i === 1 && !critical" :critical="critical" />
        <span class="text-[9px] font-semibold text-rose-600">{{ threshold }}</span>
      </AppPanel>
    </div>

    <AppPanel class="p-4">
      <div class="mb-2 flex justify-between">
        <div>
          <span class="tech-label">60 dernières secondes</span>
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
        <TelemetrySparkline :critical="alertStore.hasVitalAnomaly" />
        <div class="-mt-8">
          <TelemetrySparkline cyan />
        </div>
      </div>
    </AppPanel>
  </div>
</template>
