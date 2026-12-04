<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BottomNav from '@/components/BottomNav.vue'
import StatusHeader from '@/components/StatusHeader.vue'
import ChecklistTab from '@/components/explorer/ChecklistTab.vue'
import CockpitTab from '@/components/explorer/CockpitTab.vue'
import MapTab from '@/components/explorer/MapTab.vue'
import VisorTab from '@/components/explorer/VisorTab.vue'
import { useAlertStore } from '@/stores/alerts'
import { useInventoryStore } from '@/stores/inventory'
import { useMissionStore } from '@/stores/missionStore'
import { useNavigationStore } from '@/stores/navigation'
import type { ExplorerTabId } from '@/types/ui'

const validTabs: ExplorerTabId[] = ['cockpit', 'carte', 'lunettes', 'checklist-qg']

const route = useRoute()
const router = useRouter()
const alertStore = useAlertStore()
const inventoryStore = useInventoryStore()
const missionStore = useMissionStore()
const navigationStore = useNavigationStore()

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

function emitTelemetrySample() {
  const prev = missionStore.telemetry
  const [lat, lng] = navigationStore.userCoords
  const hasAnomaly = alertStore.hasVitalAnomaly || alertStore.activeAlert?.category === 'vitals'

  const heartRate = hasAnomaly
    ? alertStore.heartRateBpm
    : jitter(prev?.heartRate ?? 118, 3, 98, 134, 0)
  const vigilance = hasAnomaly
    ? alertStore.vigilancePct
    : jitter(prev?.vigilance ?? 82, 2, 68, 94, 0)
  const speed = hasAnomaly ? 0.2 : jitter(prev?.speed ?? 3.8, 0.3, 1.5, 5.2, 1)
  const visorBattery = hasAnomaly
    ? alertStore.visorBatteryPct
    : prev
      ? Math.max(12, prev.visorBattery)
      : 76

  const sample = {
    lat,
    lng,
    heartRate,
    vigilance,
    speed,
    visorBattery,
    waterLevel: inventoryStore.waterPct,
    foodLevel: inventoryStore.foodPct,
    globalBattery: prev ? Math.max(15, prev.globalBattery) : 84,
  }

  void missionStore.publishTelemetry(sample).then((published) => {
    if (!hasAnomaly) {
      alertStore.syncFromTelemetry(published)
    }
  })
}

function openActiveAlertModal() {
  if (missionStore.activeOrder) {
    alertStore.triggerHqOrderAlert(missionStore.activeOrder)
    return
  }
  alertStore.triggerVitalsAlert(undefined, undefined, false)
}

watch(
  () => [inventoryStore.waterPct, inventoryStore.foodPct],
  () => {
    emitTelemetrySample()
  },
)

watch(
  () => [alertStore.heartRateBpm, alertStore.vigilancePct, alertStore.visorBatteryPct],
  () => {
    if (alertStore.hasVitalAnomaly) {
      emitTelemetrySample()
    }
  },
)

watch(
  () => missionStore.activeOrder?.id,
  (orderId, prevId) => {
    if (orderId && orderId !== prevId && missionStore.activeOrder) {
      alertStore.triggerHqOrderAlert(missionStore.activeOrder)
    }
  },
)

onMounted(async () => {
  const queryRoom = typeof route.query.room === 'string' ? route.query.room : undefined
  await missionStore.ensureConnected('explorer', queryRoom)

  emitTelemetrySample()
  telemetryTimer = setInterval(() => {
    emitTelemetrySample()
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
      <StatusHeader @home="router.push('/')" @open-alert="openActiveAlertModal" />

      <CockpitTab v-if="activeTab === 'cockpit'" />
      <MapTab v-else-if="activeTab === 'carte'" />
      <VisorTab v-else-if="activeTab === 'lunettes'" />
      <ChecklistTab v-else-if="activeTab === 'checklist-qg'" />

      <BottomNav :tab="activeTab" @select="selectTab" />
    </div>
  </div>
</template>
