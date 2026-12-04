<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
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
import { useChatStore } from '@/stores/chat'
import { DEFAULT_ROOM_ID, useMissionStore } from '@/stores/missionStore'
import { useNavigationStore } from '@/stores/navigation'
import { useWeatherStore } from '@/stores/weather'
import type { HqOrderAction, MissionAlert } from '@/types/mission'

const route = useRoute()
const router = useRouter()
const chatStore = useChatStore()
const missionStore = useMissionStore()
const navigationStore = useNavigationStore()
const weatherStore = useWeatherStore()

const tacticalMapRef = ref<InstanceType<typeof TacticalMap> | null>(null)
const lastOrderFeedback = ref('')
const clockLabel = ref(formatClock())
let clockTimer: ReturnType<typeof setInterval> | null = null

function formatClock(): string {
  return new Date().toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function formatEventTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function resolveRouteRoomId(): string | undefined {
  const param = route.params.roomId
  if (typeof param === 'string' && param.trim().length > 0) {
    return param.trim().toUpperCase()
  }
  const query = route.query.room
  if (typeof query === 'string' && query.trim().length > 0) {
    return query.trim().toUpperCase()
  }
  return undefined
}

onMounted(async () => {
  weatherStore.initWeather()
  await missionStore.ensureConnected('hq', resolveRouteRoomId())
  clockTimer = setInterval(() => {
    clockLabel.value = formatClock()
  }, 1000)
})

watch(
  () => route.params.roomId,
  async () => {
    const targetRoom = resolveRouteRoomId()
    if (targetRoom) {
      await missionStore.ensureConnected('hq', targetRoom)
    }
  },
)

onBeforeUnmount(() => {
  if (clockTimer !== null) {
    clearInterval(clockTimer)
    clockTimer = null
  }
})

const activeRoomId = computed(() => missionStore.roomId || resolveRouteRoomId() || DEFAULT_ROOM_ID)

const hasCriticalAlert = computed(() =>
  missionStore.unacknowledgedAlerts.some((alert) => alert.severity === 'critical'),
)

const heartRate = computed(() => missionStore.telemetry?.heartRate ?? 118)
const vigilance = computed(() => missionStore.telemetry?.vigilance ?? 82)
const isCriticalVitals = computed(() => heartRate.value > 155 || vigilance.value < 40)

const heartRateHistory = computed(() =>
  missionStore.telemetryHistory.map((point) => point.heartRate),
)
const vigilanceHistory = computed(() =>
  missionStore.telemetryHistory.map((point) => point.vigilance),
)

const waterPct = computed(() => missionStore.telemetry?.waterLevel ?? 70)
const waterLiters = computed(() => ((waterPct.value / 100) * 6).toFixed(1))
const foodPct = computed(() => missionStore.telemetry?.foodLevel ?? 75)
const foodPacks = computed(() => Math.round((foodPct.value / 100) * 4))
const globalBatteryPct = computed(() => missionStore.telemetry?.globalBattery ?? 84)
const visorBatteryPct = computed(() => missionStore.telemetry?.visorBattery ?? 76)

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

const sortedAlerts = computed(() => [...missionStore.alerts].reverse())

function focusAlertOnMap(alert: MissionAlert) {
  if (alert.lat !== undefined && alert.lng !== undefined) {
    tacticalMapRef.value?.focusCoords([alert.lat, alert.lng], 16)
  }
}

async function triggerOrder(action: HqOrderAction, message: string) {
  await missionStore.sendHqOrder(action, message)
  lastOrderFeedback.value = `Ordre « ${action} » transmis à ${formatEventTime(Date.now())}`
}
</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <header
      class="flex min-h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-6 backdrop-blur-md"
    >
      <button type="button" aria-label="Retour au portail" @click="router.push('/')">
        <AppBrand compact />
      </button>
      <h1 class="text-sm font-extrabold tracking-[.08em]">
        STAR COMMAND // SUPERVISION MISSION {{ activeRoomId }}
      </h1>
      <div class="flex items-center gap-5 text-[10px] font-bold">
        <span
          :class="
            hasCriticalAlert || isCriticalVitals
              ? 'text-rose-700'
              : missionStore.status === 'connected'
                ? 'text-emerald-700'
                : 'text-amber-700'
          "
        >
          <span class="status-dot" />
          {{
            hasCriticalAlert || isCriticalVitals
              ? 'ALERTE CRITIQUE'
              : missionStore.status === 'connected'
                ? 'MISSION NOMINALE'
                : 'EN ATTENTE EXPLORATEUR'
          }}
        </span>
        <span class="font-mono">{{ clockLabel }}</span>
      </div>
    </header>

    <div
      :class="[
        'border-b px-5 py-2 text-center text-[10px] font-bold',
        missionStore.status === 'connected'
          ? 'border-sky-200 bg-sky-50 text-sky-800'
          : 'border-amber-200 bg-amber-50 text-amber-800',
      ]"
    >
      <template v-if="missionStore.status === 'connected'">
        TUNNEL WEBRTC DIRECT ACTIF · {{ missionStore.peerCount }} PAIR(S) · ROOM {{ activeRoomId }}
        · CARTE SYNCHRONISÉE
      </template>
      <template v-else>
        EN ATTENTE DE CONNEXION DE L’EXPLORATEUR SUR LA ROOM {{ activeRoomId }} (MODE LOCAL-FIRST
        ACTIF)
      </template>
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
              <span
                :class="[
                  'text-[10px] font-bold',
                  missionStore.status === 'connected' ? 'text-emerald-700' : 'text-amber-700',
                ]"
              >
                ●
                {{
                  missionStore.status === 'connected'
                    ? 'NAMIB-VISOR CONNECTÉ'
                    : 'EN ATTENTE SIGNAL P2P'
                }}
              </span>
            </div>
          </div>
        </AppPanel>

        <AppPanel class="p-4">
          <div class="flex justify-between">
            <div>
              <span class="tech-label">Flux P2P · {{ missionStore.telemetryHistory.length }}/60</span>
              <h2 class="font-bold">Télémétrie physiologique</h2>
            </div>
            <span
              :class="[
                'rounded px-2 py-1 text-[10px] font-bold',
                isCriticalVitals
                  ? 'bg-rose-50 text-rose-700'
                  : 'status-pill',
              ]"
            >
              {{ isCriticalVitals ? 'CRITIQUE' : 'NOMINAL' }}
            </span>
          </div>

          <div class="mt-4 grid grid-cols-2 gap-2">
            <div :class="['rounded-lg p-3', heartRate > 155 ? 'bg-rose-50' : 'bg-emerald-50']">
              <span class="tech-label">Pouls</span>
              <strong class="block font-mono text-2xl">
                {{ heartRate }} <small class="text-xs">bpm</small>
              </strong>
            </div>
            <div :class="['rounded-lg p-3', vigilance < 40 ? 'bg-rose-50' : 'bg-sky-50']">
              <span class="tech-label">Vigilance</span>
              <strong class="block font-mono text-2xl">{{ vigilance }}%</strong>
            </div>
          </div>

          <div class="mt-3 h-32">
            <TelemetrySparkline
              :critical="isCriticalVitals"
              :values="heartRateHistory"
              :min="60"
              :max="180"
            />
            <div class="-mt-8">
              <TelemetrySparkline cyan :values="vigilanceHistory" :min="0" :max="100" />
            </div>
          </div>
        </AppPanel>

        <AppPanel class="space-y-5 p-4">
          <span class="tech-label">Ressources explorateur</span>
          <VitalGauge
            label="Eau"
            :value="`${waterLiters} L / 6 L`"
            :pct="waterPct"
            tone="sky"
            icon="droplet"
          />
          <VitalGauge label="Nourriture" :value="`${foodPacks} / 4`" :pct="foodPct" icon="food" />
          <VitalGauge
            label="Batterie"
            :value="`${globalBatteryPct} %`"
            :pct="globalBatteryPct"
            icon="battery"
          />
          <VitalGauge
            label="Batterie Visor"
            :value="`${visorBatteryPct} %`"
            :pct="visorBatteryPct"
            icon="glasses"
          />
        </AppPanel>
      </div>

      <div class="flex min-h-0 flex-col gap-3">
        <AppPanel class="min-h-0 flex-1 overflow-hidden p-2">
          <TacticalMap ref="tacticalMapRef" desktop role="hq" />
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
            <b class="ml-3 text-sm">
              {{ missionStore.checklistProgress.done }} / {{ missionStore.checklistProgress.total }}
              validés
            </b>
          </div>
          <div class="h-2 w-1/2 overflow-hidden rounded bg-slate-200">
            <div
              :class="[
                'h-full rounded transition-all',
                missionStore.checklistProgress.percent === 100
                  ? 'bg-emerald-600'
                  : 'bg-amber-600',
              ]"
              :style="{ width: `${missionStore.checklistProgress.percent}%` }"
            />
          </div>
        </AppPanel>
      </div>

      <div class="space-y-3 overflow-y-auto">
        <AppPanel class="p-4">
          <div class="mb-3 flex items-center justify-between">
            <div>
              <span class="tech-label">Journal mission (P2P)</span>
              <h2 class="font-bold">Événements &amp; alertes ({{ missionStore.alerts.length }})</h2>
            </div>
          </div>

          <p v-if="sortedAlerts.length === 0" class="text-xs text-slate-500">
            Aucune alerte reçue sur la room {{ activeRoomId }}.
          </p>

          <div
            v-for="alert in sortedAlerts"
            :key="alert.id"
            :class="[
              'mb-2 flex items-start justify-between gap-2 border-l-2 py-2 pl-3 last:mb-0',
              alert.severity === 'critical'
                ? 'border-rose-500 bg-rose-50/40'
                : 'border-amber-500 bg-amber-50/30',
            ]"
          >
            <button
              type="button"
              class="flex min-w-0 flex-1 gap-3 text-left"
              @click="focusAlertOnMap(alert)"
            >
              <span class="shrink-0 font-mono text-[10px]">
                {{ formatEventTime(alert.timestamp) }}
              </span>
              <div class="min-w-0">
                <b class="block text-[10px] uppercase">
                  {{ alert.type }} · {{ alert.severity }}
                </b>
                <span class="block text-[10px] text-slate-600">{{ alert.message }}</span>
              </div>
            </button>

            <button
              v-if="!alert.acknowledged"
              type="button"
              class="shrink-0 rounded border border-slate-300 bg-white px-2 py-1 text-[9px] font-bold text-slate-700 hover:border-emerald-600 hover:text-emerald-700"
              @click="missionStore.acknowledgeAlert(alert.id)"
            >
              Acquitter
            </button>
            <span v-else class="shrink-0 text-[9px] font-bold text-emerald-700">OK</span>
          </div>
        </AppPanel>

        <AppPanel class="p-4">
          <span class="tech-label">Actions immédiates</span>
          <h2 class="mb-3 font-bold">Ordres prioritaires</h2>
          <div class="space-y-2">
            <PriorityCommand
              tone="amber"
              icon="droplet"
              text="ORDONNER PAUSE HYDRATATION"
              @click="
                triggerOrder('pause', 'ARRÊT IMMÉDIAT À L’OMBRE — PRISE D’EAU OBLIGATOIRE.')
              "
            />
            <PriorityCommand
              tone="sky"
              icon="robot"
              text="ENVOYER ROBOT MULE QrX16"
              @click="
                triggerOrder(
                  'recall_qrx16',
                  'ROBOT QrX16 EN ROUTE VERS VOTRE POSITION AVEC EAU FRAÎCHE.',
                )
              "
            />
            <PriorityCommand
              tone="rose"
              icon="alert"
              text="DÉCLENCHER ÉVACUATION / RETOUR CAMP"
              @click="
                triggerOrder('return_base', 'ORDRE PRIORITAIRE : RETOUR IMMÉDIAT AU CAMP DE BASE.')
              "
            />
          </div>
          <p v-if="lastOrderFeedback" class="mt-2 font-mono text-[10px] font-bold text-sky-700">
            {{ lastOrderFeedback }}
          </p>
        </AppPanel>

        <AppPanel class="p-4">
          <span class="tech-label">Canal P2P chiffré</span>
          <h2 class="mb-3 font-bold">Communication casque</h2>
          <div class="max-h-48 space-y-2 overflow-y-auto">
            <p v-if="chatStore.messages.length === 0" class="text-xs text-slate-500">
              Aucun message échangé avec l’explorateur.
            </p>
            <ChatMessage
              v-for="msg in chatStore.messages"
              :key="msg.id"
              :who="`${msg.sender} · ${msg.time}`"
              :text="msg.text"
              :own="msg.isOwn"
            />
          </div>
          <div class="mt-3 border-t border-slate-200 pt-3">
            <ChatComposer
              placeholder="Message prioritaire…"
              @send="(text) => chatStore.sendMessage(text)"
            />
          </div>
        </AppPanel>
      </div>
    </main>
  </div>
</template>
