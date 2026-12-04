<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

type ExplorerTabId = 'cockpit' | 'carte' | 'lunettes' | 'checklist-qg'

const tabs: { id: ExplorerTabId; label: string }[] = [
  { id: 'cockpit', label: 'Cockpit' },
  { id: 'carte', label: 'Carte' },
  { id: 'lunettes', label: 'Lunettes' },
  { id: 'checklist-qg', label: 'Check-list & QG' },
]

const route = useRoute()
const router = useRouter()

const activeTab = computed<ExplorerTabId>(() => {
  const param = route.params.tab
  if (typeof param === 'string' && tabs.some((t) => t.id === param)) {
    return param as ExplorerTabId
  }
  return 'cockpit'
})

function selectTab(tabId: ExplorerTabId) {
  router.push({ name: 'explorer', params: { tab: tabId } })
}
</script>

<template>
  <main>
    <nav aria-label="Navigation">
      <button type="button" @click="router.push('/')">Accueil / Portail</button>
      <button type="button" @click="router.push('/qg')">QG Star Command</button>
    </nav>

    <h1>Explorateur</h1>

    <div role="tablist" aria-label="Onglets Explorateur">
      <button
        v-for="tab in tabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        @click="selectTab(tab.id)"
      >
        {{ tab.label }}
      </button>
    </div>

    <section role="tabpanel">
      <div v-if="activeTab === 'cockpit'">
        <h2>Cockpit</h2>
      </div>
      <div v-else-if="activeTab === 'carte'">
        <h2>Carte</h2>
      </div>
      <div v-else-if="activeTab === 'lunettes'">
        <h2>Lunettes</h2>
      </div>
      <div v-else-if="activeTab === 'checklist-qg'">
        <h2>Check-list &amp; QG</h2>
      </div>
    </section>
  </main>
</template>

<style scoped></style>
