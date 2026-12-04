<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppBrand from '@/components/AppBrand.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import ChatComposer from '@/components/ChatComposer.vue'
import ChatMessage from '@/components/ChatMessage.vue'
import InventoryManager from '@/components/InventoryManager.vue'
import PriorityCommand from '@/components/PriorityCommand.vue'
import TacticalMap from '@/components/TacticalMap.vue'
import TelemetrySparkline from '@/components/TelemetrySparkline.vue'
import WeatherForecastSection from '@/components/WeatherForecastSection.vue'
import { useAlertStore } from '@/stores/alerts'
import { useChatStore } from '@/stores/chat'
import { useNavigationStore } from '@/stores/navigation'
import { useWeatherStore } from '@/stores/weather'

const router = useRouter()
const alertStore = useAlertStore()
const chatStore = useChatStore()
const navigationStore = useNavigationStore()
const weatherStore = useWeatherStore()

onMounted(() => {
  weatherStore.initWeather()
})

const envMetrics = computed(() => {
  const w = weatherStore.activeWeather
  return [
    ['Air', `${w.airTempC}°C`],
    ['Sol', `${w.soilTempC}°C`],
    ['Vent', `${w.windSpeedKmh} km/h`],
    ['Orage', `${w.stormRiskPct}%`],
    ['Restante', navigationStore.remainingLabel],
    ['Parcourue', navigationStore.traveledLabel],
    ['Cap', navigationStore.bearingLabel],
  ] as const
})

const eventToneColors = {
  rose: 'border-rose-400',
  amber: 'border-amber-400',
  sky: 'border-sky-400',
  emerald: 'border-emerald-400',
} as const
</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <header
      class="flex min-h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur-md"
    >
      <button type="button" aria-label="Retour au portail" @click="router.push('/')">
        <AppBrand compact />
      </button>
      <h1 class="text-sm font-bold tracking-[.08em] text-slate-900">
        STAR COMMAND · NAMIB-42
      </h1>
      <div class="flex items-center gap-3 text-[11px] font-bold">
        <span class="rounded-full bg-sky-50 px-2.5 py-1 font-mono text-[10px] text-sky-700">
          WebRTC · 28 ms
        </span>
        <span
          :class="[
            'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px]',
            alertStore.hasVitalAnomaly || alertStore.activeAlert
              ? 'bg-rose-50 text-rose-700'
              : 'bg-emerald-50 text-emerald-700',
          ]"
        >
          <span class="status-dot" />
          {{ alertStore.activeAlert ? 'ALERTE ACTIVE' : 'NOMINAL' }}
        </span>
      </div>
    </header>

    <main class="grid h-[calc(100vh-64px)] min-h-[760px] grid-cols-[28%_44%_28%] gap-4 p-4">
      <div class="space-y-3 overflow-y-auto">
        <AppPanel class="p-4">
          <div class="flex items-center gap-3">
            <span class="grid h-12 w-12 place-items-center rounded-lg bg-slate-100">
              <AppIcon name="user" />
            </span>
            <div>
              <span class="tech-label">Explorateur · Terrain</span>
              <h2 class="font-bold">Alex Mercer</h2>
              <span class="text-[10px] font-bold text-emerald-700">● NAMIB-VISOR CONNECTÉ</span>
            </div>
          </div>
        </AppPanel>

        <AppPanel class="p-4">
          <div class="flex justify-between">
            <div>
              <span class="tech-label">Flux 1 Hz</span>
              <h2 class="font-bold">Télémétrie physiologique</h2>
            </div>
            <span
              :class="[
                'rounded-md px-2 py-1 text-[10px] font-extrabold',
                alertStore.hasVitalAnomaly
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-emerald-50 text-emerald-700',
              ]"
            >
              {{ alertStore.hasVitalAnomaly ? 'CRITIQUE' : 'NOMINAL' }}
            </span>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2">
            <div
              :class="[
                'rounded-lg p-3',
                alertStore.heartRateBpm > 155 ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50',
              ]"
            >
              <span class="tech-label">Pouls</span>
              <strong class="block font-mono text-2xl">
                {{ alertStore.heartRateBpm }} <small class="text-xs">bpm</small>
              </strong>
            </div>
            <div
              :class="[
                'rounded-lg p-3',
                alertStore.vigilancePct < 40 ? 'bg-rose-50 text-rose-700' : 'bg-sky-50',
              ]"
            >
              <span class="tech-label">Vigilance</span>
              <strong class="block font-mono text-2xl">{{ alertStore.vigilancePct }}%</strong>
            </div>
          </div>

          <div class="mt-3 h-32">
            <TelemetrySparkline :critical="alertStore.hasVitalAnomaly" />
            <div class="-mt-8">
              <TelemetrySparkline cyan />
            </div>
          </div>
        </AppPanel>

        <InventoryManager show-visor-battery />
      </div>

      <div class="flex min-h-0 flex-col gap-3">
        <AppPanel class="min-h-0 flex-1 overflow-hidden p-2">
          <TacticalMap desktop />
        </AppPanel>

        <AppPanel class="grid grid-cols-7 divide-x divide-slate-100 p-3">
          <div v-for="[k, v] in envMetrics" :key="k" class="px-2">
            <span class="tech-label">{{ k }}</span>
            <strong class="mt-1 block truncate font-mono text-xs">{{ v }}</strong>
          </div>
        </AppPanel>

        <WeatherForecastSection compact />

        <AppPanel class="flex items-center justify-between p-4">
          <div>
            <span class="tech-label">Check-list en direct</span>
            <b class="ml-3 text-sm">5 / 6 validés</b>
          </div>
          <div class="h-2 w-1/2 rounded bg-slate-200">
            <div class="h-full w-5/6 rounded bg-amber-600" />
          </div>
        </AppPanel>
      </div>

      <div class="space-y-3 overflow-y-auto">
        <AppPanel class="p-4">
          <span class="tech-label">Journal mission</span>
          <h2 class="mb-3 font-bold">Événements &amp; alertes</h2>
          <div class="max-h-44 space-y-1 overflow-y-auto">
            <div
              v-for="ev in alertStore.eventLog"
              :key="ev.id"
              :class="['flex gap-3 border-l-2 py-1.5 pl-3', eventToneColors[ev.tone]]"
            >
              <span class="font-mono text-[10px]">{{ ev.time }}</span>
              <div>
                <b class="block text-[10px]">{{ ev.title }}</b>
                <span class="text-[10px] text-slate-500">{{ ev.desc }}</span>
              </div>
            </div>
          </div>
        </AppPanel>

        <AppPanel class="p-4">
          <span class="tech-label">Actions immédiates</span>
          <h2 class="mb-3 font-bold">Ordres &amp; déclencheurs</h2>
          <div class="space-y-2">
            <PriorityCommand
              tone="amber"
              icon="droplet"
              text="ALERTE ORAGE / PAUSE ABRI"
              @click="weatherStore.toggleStormSimulation()"
            />
            <PriorityCommand
              tone="sky"
              icon="activity"
              text="ALERTE SIGNES VITAUX CRITIQUES"
              @click="alertStore.triggerVitalsAlert(166, 30)"
            />
            <PriorityCommand
              tone="rose"
              icon="alert"
              text="DÉCLENCHER ÉVACUATION / CATASTROPHE"
              @click="alertStore.triggerDisasterAlert()"
            />
          </div>
        </AppPanel>

        <AppPanel class="p-4">
          <span class="tech-label">Canal P2P chiffré</span>
          <h2 class="mb-3 font-bold">Communication casque</h2>
          <div class="max-h-48 space-y-2 overflow-y-auto">
            <ChatMessage
              v-for="msg in chatStore.messages"
              :key="msg.id"
              :who="`${msg.sender} · ${msg.time}`"
              :text="msg.text"
              :own="msg.sender === 'QG'"
            />
          </div>
          <div class="mt-3 border-t border-slate-200 pt-3">
            <ChatComposer
              placeholder="Message prioritaire…"
              @send="(text) => chatStore.sendMessage(text, 'QG')"
            />
          </div>
        </AppPanel>
      </div>
    </main>
  </div>
</template>
