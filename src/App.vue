<script setup lang="ts">
import { watch } from 'vue'
import { RouterView } from 'vue-router'
import CriticalAlertModal from '@/components/CriticalAlertModal.vue'
import QgChatWidget from '@/components/QgChatWidget.vue'
import ResourceEmptyPopup from '@/components/ResourceEmptyPopup.vue'
import { useAlertStore } from '@/stores/alerts'
import { useWeatherStore } from '@/stores/weather'

const alertStore = useAlertStore()
const weatherStore = useWeatherStore()

watch(
  () => [
    weatherStore.stormSimulated,
    weatherStore.activeWeather.stormRiskPct,
    weatherStore.activeWeather.windSpeedKmh,
  ],
  ([simulated, stormRisk, wind], prev) => {
    const wasSimulated = prev?.[0] === true
    if (simulated && !wasSimulated) {
      alertStore.triggerStormAlert(Number(wind), Number(stormRisk))
      return
    }
    if (!simulated && Number(stormRisk) >= 80 && Number(prev?.[1] ?? 0) < 80) {
      alertStore.triggerStormAlert(Number(wind), Number(stormRisk))
    }
  },
)
</script>

<template>
  <RouterView />
  <QgChatWidget />
  <ResourceEmptyPopup />
  <CriticalAlertModal />
</template>
