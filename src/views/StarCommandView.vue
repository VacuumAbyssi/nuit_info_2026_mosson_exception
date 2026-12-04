<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import AppBrand from '@/components/AppBrand.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import ChatComposer from '@/components/ChatComposer.vue'
import ChatMessage from '@/components/ChatMessage.vue'
import PriorityCommand from '@/components/PriorityCommand.vue'
import TacticalMap from '@/components/TacticalMap.vue'
import TelemetrySparkline from '@/components/TelemetrySparkline.vue'
import VitalGauge from '@/components/VitalGauge.vue'
import WeatherForecastSection from '@/components/WeatherForecastSection.vue'
import { useChatStore } from '@/stores/chat'
import { useNavigationStore } from '@/stores/navigation'
import { useWeatherStore } from '@/stores/weather'

const router = useRouter()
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

const missionEvents = [
  ['14:15', 'CH2019', 'Vipère détectée secteur B4'],
  ['14:10', 'Navigation', 'Waypoint #2 atteint'],
  ['13:45', 'Mission', 'Départ du camp'],
] as const
</script>

<template>
  <div class="min-h-screen bg-slate-100">
    <header class="flex min-h-16 items-center justify-between border-b border-slate-300 bg-white px-5">
      <button type="button" aria-label="Retour au portail" @click="router.push('/')">
        <AppBrand compact />
      </button>
      <h1 class="text-sm font-extrabold tracking-[.08em]">
        STAR COMMAND // SUPERVISION MISSION NAMIB-42
      </h1>
      <div class="flex items-center gap-5 text-[10px] font-bold">
        <span class="text-emerald-700">
          <span class="status-dot" />
          MISSION NOMINALE
        </span>
        <span class="font-mono">14:38:22 · UTC+2</span>
      </div>
    </header>

    <div
      class="border-b border-sky-200 bg-sky-50 px-5 py-2 text-center text-[10px] font-bold text-sky-800"
    >
      TUNNEL WEBRTC DIRECT ACTIF · LATENCE 28 MS · PAQUETS 100%
    </div>

    <main class="grid h-[calc(100vh-101px)] min-h-[760px] grid-cols-[28%_44%_28%] gap-3 p-3">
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
            <span class="status-pill">NOMINAL</span>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2">
            <div class="rounded-lg bg-emerald-50 p-3">
              <span class="tech-label">Pouls</span>
              <strong class="block font-mono text-2xl">
                118 <small class="text-xs">bpm</small>
              </strong>
            </div>
            <div class="rounded-lg bg-sky-50 p-3">
              <span class="tech-label">Vigilance</span>
              <strong class="block font-mono text-2xl">82%</strong>
            </div>
          </div>

          <div class="mt-3 h-32">
            <TelemetrySparkline />
            <div class="-mt-8">
              <TelemetrySparkline cyan />
            </div>
          </div>
        </AppPanel>

        <AppPanel class="space-y-5 p-4">
          <span class="tech-label">Ressources explorateur</span>
          <VitalGauge label="Eau" value="4.2 L / 6 L" :pct="70" tone="sky" icon="droplet" />
          <VitalGauge label="Nourriture" value="3 / 4" :pct="75" icon="food" />
          <VitalGauge label="Batterie" value="84 %" :pct="84" icon="battery" />
          <VitalGauge label="Batterie Visor" value="76 %" :pct="76" icon="glasses" />
        </AppPanel>
      </div>

      <div class="flex min-h-0 flex-col gap-3">
        <AppPanel class="min-h-0 flex-1 overflow-hidden p-2">
          <TacticalMap desktop />
        </AppPanel>

        <AppPanel class="grid grid-cols-7 divide-x divide-slate-200 p-3">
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
          <div
            v-for="[time, title, desc] in missionEvents"
            :key="time"
            class="flex gap-3 border-l-2 border-slate-300 py-2 pl-3"
          >
            <span class="font-mono text-[10px]">{{ time }}</span>
            <div>
              <b class="block text-[10px]">{{ title }}</b>
              <span class="text-[10px] text-slate-500">{{ desc }}</span>
            </div>
          </div>
        </AppPanel>

        <AppPanel class="p-4">
          <span class="tech-label">Actions immédiates</span>
          <h2 class="mb-3 font-bold">Ordres prioritaires</h2>
          <div class="space-y-2">
            <PriorityCommand tone="amber" icon="droplet" text="ORDONNER PAUSE HYDRATATION" />
            <PriorityCommand tone="sky" icon="robot" text="ENVOYER ROBOT MULE QrX16" />
            <PriorityCommand
              tone="rose"
              icon="alert"
              text="DÉCLENCHER ÉVACUATION / RETOUR CAMP"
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
