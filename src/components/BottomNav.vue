<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import type { ExplorerTabId, IconName } from '@/types/ui'

defineProps<{
  tab: ExplorerTabId
}>()

defineEmits<{
  select: [tab: ExplorerTabId]
}>()

const navItems: { id: ExplorerTabId; label: string; icon: IconName }[] = [
  { id: 'cockpit', label: 'Cockpit', icon: 'grid' },
  { id: 'carte', label: 'Carte', icon: 'map' },
  { id: 'lunettes', label: 'Lunettes IoT', icon: 'glasses' },
  { id: 'checklist-qg', label: 'Check-list & QG', icon: 'clipboard' },
]
</script>

<template>
  <nav
    aria-label="Onglets Explorateur"
    class="fixed inset-x-0 bottom-0 z-30 mx-auto flex max-w-[390px] border-t border-slate-200 bg-white/95 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-md shadow-[0_-4px_16px_rgba(15,23,42,.05)]"
  >
    <button
      v-for="item in navItems"
      :key="item.id"
      type="button"
      :aria-current="tab === item.id ? 'page' : undefined"
      :class="[
        'flex min-h-13 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-semibold transition',
        tab === item.id ? 'bg-sky-50 text-sky-700' : 'text-slate-500 hover:text-slate-800',
      ]"
      @click="$emit('select', item.id)"
    >
      <AppIcon :name="item.icon" class="h-5 w-5" />
      {{ item.label }}
    </button>
  </nav>
</template>
