<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BottomNav from '@/components/BottomNav.vue'
import CriticalAlertModal from '@/components/CriticalAlertModal.vue'
import StatusHeader from '@/components/StatusHeader.vue'
import ChecklistTab from '@/components/explorer/ChecklistTab.vue'
import CockpitTab from '@/components/explorer/CockpitTab.vue'
import MapTab from '@/components/explorer/MapTab.vue'
import VisorTab from '@/components/explorer/VisorTab.vue'
import type { ExplorerTabId } from '@/types/ui'

const validTabs: ExplorerTabId[] = ['cockpit', 'carte', 'lunettes', 'checklist-qg']

const route = useRoute()
const router = useRouter()
const critical = ref(false)

const activeTab = computed<ExplorerTabId>(() => {
  const param = route.params.tab
  if (typeof param === 'string' && validTabs.includes(param as ExplorerTabId)) {
    return param as ExplorerTabId
  }
  return 'cockpit'
})

function selectTab(tabId: ExplorerTabId) {
  router.push({ name: 'explorer', params: { tab: tabId } })
}
</script>

<template>
  <div class="min-h-screen bg-slate-200">
    <div class="mx-auto min-h-screen max-w-[390px] bg-slate-50 shadow-xl">
      <StatusHeader @home="router.push('/')" />

      <CockpitTab v-if="activeTab === 'cockpit'" @trigger-critical="critical = true" />
      <MapTab v-else-if="activeTab === 'carte'" />
      <VisorTab v-else-if="activeTab === 'lunettes'" @trigger-critical="critical = true" />
      <ChecklistTab v-else-if="activeTab === 'checklist-qg'" />

      <BottomNav :tab="activeTab" @select="selectTab" />

      <CriticalAlertModal v-if="critical" @close="critical = false" />
    </div>
  </div>
</template>
