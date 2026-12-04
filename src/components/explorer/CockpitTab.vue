<script setup lang="ts">
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import VitalGauge from '@/components/VitalGauge.vue'

defineEmits<{
  triggerCritical: []
}>()

const weatherMetrics = [
  ['Air', '42.5 °C'],
  ['Sol', '64.0 °C'],
  ['Vent', '18 km/h SO'],
  ['Humidité', '11 %'],
] as const
</script>

<template>
  <div class="space-y-3 p-3 pb-36">
    <div class="flex items-end justify-between px-1">
      <div>
        <span class="tech-label">Jour 06 · Secteur Kuiseb</span>
        <h1 class="text-xl font-bold">Cockpit explorateur</h1>
      </div>
      <span class="font-mono text-xs font-semibold">14:38:22</span>
    </div>

    <AppPanel class="border-emerald-300 p-4">
      <div class="flex justify-between">
        <span class="tech-label text-emerald-700">Aide à la décision</span>
        <span class="rounded-md bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
          FAIBLE
        </span>
      </div>
      <div class="mt-3 flex items-end gap-2">
        <strong class="font-mono text-3xl">24</strong>
        <span class="mb-1 font-mono text-sm text-slate-500">/ 100</span>
      </div>
      <div class="my-3 h-2 rounded-full bg-slate-200">
        <div class="h-full w-[24%] rounded-full bg-emerald-600" />
      </div>
      <p class="text-sm font-semibold leading-5">
        Conditions stables. Maintenez une hydratation de 250 ml toutes les 30 min.
      </p>
    </AppPanel>

    <AppPanel class="p-4">
      <div class="mb-3 flex items-center justify-between">
        <div>
          <span class="tech-label">Open-Meteo · Direct</span>
          <h2 class="font-bold">Météo Namib</h2>
        </div>
        <AppIcon name="sun" class="h-7 w-7 text-amber-600" />
      </div>

      <div class="grid grid-cols-2 gap-2">
        <div v-for="[k, v] in weatherMetrics" :key="k" class="rounded-lg bg-amber-50 p-2.5">
          <span class="tech-label text-amber-800">{{ k }}</span>
          <strong class="mt-1 block font-mono text-sm">{{ v }}</strong>
        </div>
      </div>

      <div class="mt-3 flex items-center justify-between">
        <span class="text-xs text-slate-600">Risque orage <b>Faible (5%)</b></span>
        <button type="button" class="min-h-12 rounded-lg border border-slate-300 px-3 text-xs font-bold">
          Simuler orage
        </button>
      </div>
    </AppPanel>

    <AppPanel class="space-y-5 p-4">
      <div>
        <span class="tech-label">Autonomie mission</span>
        <h2 class="font-bold">Ressources vitales</h2>
      </div>
      <VitalGauge label="Eau restante" value="4.2 L / 6.0 L" :pct="70" tone="sky" icon="droplet" />
      <VitalGauge label="Rations nourriture" value="3 / 4" :pct="75" icon="food" />
      <VitalGauge label="Batterie globale" value="84 %" :pct="84" icon="battery" />
    </AppPanel>

    <button
      type="button"
      class="fixed bottom-[74px] left-1/2 z-20 flex min-h-14 w-[calc(100%-24px)] max-w-[366px] -translate-x-1/2 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-extrabold tracking-wide text-white shadow-lg"
      @click="$emit('triggerCritical')"
    >
      <AppIcon name="alert" />
      SOS / RAPPEL ROBOT QrX16
    </button>
  </div>
</template>
