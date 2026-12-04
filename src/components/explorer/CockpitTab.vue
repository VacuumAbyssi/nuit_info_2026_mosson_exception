<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import InventoryManager from '@/components/InventoryManager.vue'
import WeatherForecastSection from '@/components/WeatherForecastSection.vue'
import { useMissionStore } from '@/stores/missionStore'
import { useNavigationStore } from '@/stores/navigation'
import { useWeatherStore } from '@/stores/weather'

defineEmits<{
  triggerCritical: []
}>()

const missionStore = useMissionStore()
const navigationStore = useNavigationStore()
const weatherStore = useWeatherStore()

const clockLabel = ref(formatClock())
let clockTimer: ReturnType<typeof setInterval> | null = null

function formatClock(): string {
  return new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

onMounted(() => {
  weatherStore.initWeather()
  clockTimer = setInterval(() => {
    clockLabel.value = formatClock()
  }, 1000)
})

onBeforeUnmount(() => {
  if (clockTimer !== null) {
    clearInterval(clockTimer)
    clockTimer = null
  }
})

const weatherMetrics = computed(() => {
  const w = weatherStore.activeWeather
  return [
    ['Air', `${w.airTempC} °C`],
    ['Sol', `${w.soilTempC} °C`],
    ['Vent', `${w.windSpeedKmh} km/h ${w.windDirection}`],
    ['Humidité', `${w.humidityPct} %`],
  ] as const
})

const panelBorderClass = computed(() => {
  const tone = weatherStore.riskAssessment.tone
  if (tone === 'rose') return 'border-rose-400 p-4'
  if (tone === 'amber') return 'border-amber-400 p-4'
  return 'border-emerald-300 p-4'
})

const badgeClass = computed(() => {
  const tone = weatherStore.riskAssessment.tone
  if (tone === 'rose') return 'bg-rose-50 text-rose-700'
  if (tone === 'amber') return 'bg-amber-50 text-amber-700'
  return 'bg-emerald-50 text-emerald-700'
})

const barClass = computed(() => {
  const tone = weatherStore.riskAssessment.tone
  if (tone === 'rose') return 'bg-rose-600'
  if (tone === 'amber') return 'bg-amber-600'
  return 'bg-emerald-600'
})

const stormRiskLabel = computed(() => {
  const pct = weatherStore.activeWeather.stormRiskPct
  if (pct >= 60) return `Élevé (${pct}%)`
  if (pct >= 25) return `Modéré (${pct}%)`
  return `Faible (${pct}%)`
})

const waterPct = computed(() => missionStore.telemetry?.waterLevel ?? 70)
const waterLiters = computed(() => ((waterPct.value / 100) * 6).toFixed(1))
const foodPct = computed(() => missionStore.telemetry?.foodLevel ?? 75)
const foodPacks = computed(() => Math.round((foodPct.value / 100) * 4))
const globalBatteryPct = computed(() => missionStore.telemetry?.globalBattery ?? 84)

function handleToggleStorm() {
  weatherStore.toggleStormSimulation()
  if (weatherStore.stormSimulated) {
    const [lat, lng] = navigationStore.userCoords
    void missionStore.sendAlert({
      type: 'storm',
      severity: 'warning',
      message: 'Orage de sable imminent détecté sur le secteur explorateur.',
      lat,
      lng,
    })
  }
}
</script>

<template>
  <div class="space-y-3 p-3 pb-36">
    <div class="flex items-end justify-between px-1">
      <div>
        <span class="tech-label">
          Jour 06 · {{ weatherStore.gpsMode === 'live' ? 'Position GPS réelle' : 'Secteur Kuiseb' }}
        </span>
        <h1 class="text-xl font-bold">Cockpit explorateur</h1>
      </div>
      <span class="font-mono text-xs font-semibold">{{ clockLabel }}</span>
    </div>

    <AppPanel :class="panelBorderClass">
      <div class="flex justify-between">
        <span
          :class="[
            'tech-label',
            weatherStore.riskAssessment.tone === 'rose'
              ? 'text-rose-700'
              : weatherStore.riskAssessment.tone === 'amber'
                ? 'text-amber-700'
                : 'text-emerald-700',
          ]"
        >
          Aide à la décision
        </span>
        <span :class="['rounded-md px-2 py-1 text-[10px] font-bold', badgeClass]">
          {{ weatherStore.riskAssessment.label }}
        </span>
      </div>
      <div class="mt-3 flex items-end gap-2">
        <strong class="font-mono text-3xl">{{ weatherStore.riskScore }}</strong>
        <span class="mb-1 font-mono text-sm text-slate-500">/ 100</span>
      </div>
      <div class="my-3 h-2 rounded-full bg-slate-200">
        <div
          :class="['h-full rounded-full transition-all', barClass]"
          :style="{ width: `${weatherStore.riskScore}%` }"
        />
      </div>
      <p class="text-sm font-semibold leading-5">
        {{ weatherStore.riskAssessment.advice }}
      </p>
    </AppPanel>

    <AppPanel class="p-4">
      <div class="mb-3 flex items-start justify-between gap-2">
        <div>
          <span class="tech-label">
            Open-Meteo API ·
            {{
              weatherStore.stormSimulated
                ? 'Simulation'
                : weatherStore.status === 'live'
                  ? `Direct (${weatherStore.lastUpdated})`
                  : weatherStore.status === 'loading'
                    ? 'Synchronisation…'
                    : 'Mode repli'
            }}
          </span>
          <h2 class="font-bold">
            Météo {{ weatherStore.gpsMode === 'live' ? 'Locale' : 'Namib' }} ·
            <span class="text-xs font-semibold text-slate-600">
              {{ weatherStore.activeWeather.conditionLabel }}
            </span>
          </h2>
        </div>

        <div class="flex items-center gap-1.5">
          <button
            type="button"
            class="grid h-9 w-9 place-items-center rounded-lg border border-slate-300 bg-slate-50 text-slate-700 hover:border-sky-600 hover:text-sky-700"
            aria-label="Actualiser la météo Open-Meteo"
            @click="weatherStore.fetchWeather()"
          >
            <AppIcon name="refresh" class="h-4 w-4" />
          </button>
          <AppIcon name="sun" class="h-7 w-7 text-amber-600" />
        </div>
      </div>

      <div class="grid grid-cols-2 gap-2">
        <div v-for="[k, v] in weatherMetrics" :key="k" class="rounded-lg bg-amber-50 p-2.5">
          <span class="tech-label text-amber-800">{{ k }}</span>
          <strong class="mt-1 block font-mono text-sm">{{ v }}</strong>
        </div>
      </div>

      <div class="mt-3 flex items-center justify-between gap-2">
        <span class="text-xs text-slate-600">
          Risque orage <b>{{ stormRiskLabel }}</b>
        </span>
        <button
          type="button"
          :class="[
            'min-h-12 rounded-lg border px-3 text-xs font-bold transition',
            weatherStore.stormSimulated
              ? 'border-rose-400 bg-rose-50 text-rose-700'
              : 'border-slate-300 bg-white text-slate-900',
          ]"
          @click="handleToggleStorm"
        >
          {{ weatherStore.stormSimulated ? 'Revenir météo réelle' : 'Simuler orage' }}
        </button>
      </div>
    </AppPanel>

    <WeatherForecastSection />

    <AppPanel class="space-y-5 p-4">
      <div>
        <span class="tech-label">Autonomie mission</span>
        <h2 class="font-bold">Ressources vitales</h2>
      </div>
      <VitalGauge
        label="Eau restante"
        :value="`${waterLiters} L / 6.0 L`"
        :pct="waterPct"
        tone="sky"
        icon="droplet"
      />
      <VitalGauge
        label="Rations nourriture"
        :value="`${foodPacks} / 4`"
        :pct="foodPct"
        icon="food"
      />
      <VitalGauge
        label="Batterie globale"
        :value="`${globalBatteryPct} %`"
        :pct="globalBatteryPct"
        icon="battery"
      />
    </AppPanel>

    <button
      type="button"
      class="fixed bottom-[74px] left-1/2 z-20 flex h-13 w-[calc(100%-24px)] max-w-[366px] -translate-x-1/2 items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 text-xs font-extrabold tracking-wide text-white shadow-md transition hover:bg-rose-700"
      @click="$emit('triggerCritical')"
    >
      <AppIcon name="alert" class="h-4 w-4" />
      SOS / RAPPEL ROBOT QrX16
    </button>
  </div>
</template>
