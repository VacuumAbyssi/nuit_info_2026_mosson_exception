<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BottomNav from '@/components/BottomNav.vue'
import CriticalAlertModal from '@/components/CriticalAlertModal.vue'
import StatusHeader from '@/components/StatusHeader.vue'
import ChecklistTab from '@/components/explorer/ChecklistTab.vue'
import CockpitTab from '@/components/explorer/CockpitTab.vue'
import MapTab from '@/components/explorer/MapTab.vue'
import VisorTab from '@/components/explorer/VisorTab.vue'
import { useInventoryStore } from '@/stores/inventory'
import { useMissionStore } from '@/stores/missionStore'
import { useNavigationStore } from '@/stores/navigation'
import type { AlertType } from '@/types/mission'
import type { ExplorerTabId } from '@/types/ui'

const validTabs: ExplorerTabId[] = ['cockpit', 'carte', 'lunettes', 'checklist-qg']

const route = useRoute()
const router = useRouter()
const inventoryStore = useInventoryStore()
const missionStore = useMissionStore()
const navigationStore = useNavigationStore()

const critical = ref(false)
let telemetryTimer: ReturnType<typeof setInterval> | null = null

const activeTab = computed<ExplorerTabId>(() => {
  const param = route.params.tab
  if (typeof param === 'string' && validTabs.includes(param as ExplorerTabId)) {
    return param as ExplorerTabId
  }
  return 'cockpit'
})

function selectTab(tabId: ExplorerTabId) {
  router.push({ name: 'explorer', params: { tab: tabId }, query: route.query })
}

function jitter(base: number, delta: number, min: number, max: number, decimals = 0): number {
  const value = Math.max(min, Math.min(max, base + (Math.random() * 2 - 1) * delta))
  const factor = 10 ** decimals
  return Math.round(value * factor) / factor
}

function emitTelemetrySample(forceCritical = false) {
  const prev = missionStore.telemetry
  const [lat, lng] = navigationStore.userCoords

  void missionStore.publishTelemetry({
    lat,
    lng,
    heartRate: forceCritical ? 164 : jitter(prev?.heartRate ?? 118, 3, 98, 134, 0),
    vigilance: forceCritical ? 32 : jitter(prev?.vigilance ?? 82, 2, 68, 94, 0),
    speed: forceCritical ? 0.2 : jitter(prev?.speed ?? 3.8, 0.3, 1.5, 5.2, 1),
    visorBattery: prev ? Math.max(12, prev.visorBattery) : 76,
    waterLevel: inventoryStore.waterPct,
    foodLevel: inventoryStore.foodPct,
    globalBattery: prev ? Math.max(15, prev.globalBattery) : 84,
  })
}

async function handleTriggerCritical(type: AlertType = 'heatstroke') {
  critical.value = true
  emitTelemetrySample(true)

  const [lat, lng] = navigationStore.userCoords
  const message =
    type === 'sos'
      ? 'SOS déclenché par l’Explorateur — rappel urgent du robot mule QrX16.'
      : 'Dépassement de seuil physiologique détecté (Pouls 164 bpm · Vigilance 32%).'

  await missionStore.sendAlert({
    type,
    severity: 'critical',
    message,
    lat,
    lng,
  })
}

watch(
  () => [inventoryStore.waterPct, inventoryStore.foodPct],
  () => {
    emitTelemetrySample(critical.value)
  },
)

watch(
  () => missionStore.activeOrder?.id,
  (orderId, prevId) => {
    if (orderId && orderId !== prevId) {
      critical.value = true
    }
  },
)

onMounted(async () => {
  const queryRoom = typeof route.query.room === 'string' ? route.query.room : undefined
  await missionStore.ensureConnected('explorer', queryRoom)

  emitTelemetrySample(false)
  telemetryTimer = setInterval(() => {
    emitTelemetrySample(critical.value)
  }, 2500)
})

onBeforeUnmount(() => {
  if (telemetryTimer !== null) {
    clearInterval(telemetryTimer)
    telemetryTimer = null
  }
})
</script>

<template>
  <div class="min-h-screen bg-slate-200">
    <div class="mx-auto min-h-screen max-w-[390px] bg-slate-50 shadow-xl">
      <StatusHeader @home="router.push('/')" @open-alert="critical = true" />

      <CockpitTab v-if="activeTab === 'cockpit'" @trigger-critical="handleTriggerCritical('sos')" />
      <MapTab v-else-if="activeTab === 'carte'" />
      <VisorTab
        v-else-if="activeTab === 'lunettes'"
        @trigger-critical="handleTriggerCritical('heatstroke')"
      />
      <ChecklistTab v-else-if="activeTab === 'checklist-qg'" />

      <BottomNav :tab="activeTab" @select="selectTab" />

      <CriticalAlertModal v-if="critical" @close="critical = false" />
    </div>
  </div>
</template>
