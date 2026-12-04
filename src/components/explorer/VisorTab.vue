<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import TelemetrySparkline from '@/components/TelemetrySparkline.vue'

defineEmits<{
  triggerCritical: []
}>()

const metrics = [
  ['Pouls', '118', 'bpm', 'Seuil > 155'],
  ['Vigilance', '82', '%', 'Seuil < 40'],
  ['Vitesse', '3.8', 'km/h', '0 > 10 min'],
  ['Batterie', '76', '%', 'Seuil < 15'],
] as const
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
            ACTIF · 1 HZ
          </span>
        </div>
        <p class="text-xs text-slate-500">Capteurs temporaux &amp; oculométrie</p>
      </div>
    </AppPanel>

    <div class="grid grid-cols-2 gap-3">
      <AppPanel v-for="([label, value, unit, threshold], i) in metrics" :key="label" class="p-3">
        <span class="tech-label">{{ label }}</span>
        <div class="mt-1">
          <strong class="font-mono text-2xl">{{ value }}</strong>
          <span class="ml-1 text-[10px] text-slate-500">{{ unit }}</span>
        </div>
        <TelemetrySparkline :cyan="i === 1" />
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
        <TelemetrySparkline />
        <div class="-mt-8">
          <TelemetrySparkline cyan />
        </div>
      </div>
    </AppPanel>
  </div>
</template>
