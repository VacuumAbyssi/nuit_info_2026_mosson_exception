<script setup lang="ts">
import { computed } from 'vue'
import { DEFAULT_ROOM_ID, useMissionStore } from '@/stores/missionStore'
import AppBrand from './AppBrand.vue'

defineEmits<{
  home: []
  openAlert: []
}>()

const missionStore = useMissionStore()

const statusMeta = computed(() => {
  if (missionStore.status === 'connected') {
    return {
      text: `P2P DIRECT · QG CONNECTÉ (${missionStore.peerCount})`,
      className: 'text-emerald-700',
    }
  }
  if (missionStore.status === 'connecting') {
    return {
      text: 'P2P EN ATTENTE QG…',
      className: 'text-amber-700',
    }
  }
  return {
    text: 'MODE LOCAL HORS-LIGNE',
    className: 'text-slate-500',
  }
})

const hasCriticalAlert = computed(() =>
  missionStore.unacknowledgedAlerts.some((alert) => alert.severity === 'critical'),
)

const bannerMeta = computed(() => {
  if (missionStore.activeOrder) {
    return {
      text: `ORDRE QG : ${missionStore.activeOrder.message}`,
      className: 'border-rose-300 bg-rose-600 text-white cursor-pointer',
      clickable: true,
    }
  }
  if (hasCriticalAlert.value) {
    return {
      text: 'ALERTE CRITIQUE ACTIVE — CONSIGNES DE SÉCURITÉ',
      className: 'border-rose-300 bg-rose-50 text-rose-800 cursor-pointer',
      clickable: true,
    }
  }
  return {
    text: 'MISSION NOMINALE — TOUS SYSTÈMES OPÉRATIONNELS',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    clickable: false,
  }
})
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md"
  >
    <div class="flex items-center justify-between gap-2">
      <button type="button" aria-label="Retour au portail" @click="$emit('home')">
        <AppBrand compact />
      </button>
      <div class="text-right">
        <div
          :class="[
            'flex items-center justify-end gap-1.5 text-[11px] font-bold',
            statusMeta.className,
          ]"
        >
          <span class="status-dot" />
          {{ statusMeta.text }}
        </div>
        <span class="font-mono text-[10px] text-slate-500">
          {{ missionStore.roomId || DEFAULT_ROOM_ID }}
        </span>
      </div>
    </div>
  </header>
  <button
    v-if="bannerMeta.clickable"
    type="button"
    :class="[
      'block w-full border-b px-4 py-2.5 text-center text-[10px] font-extrabold tracking-[.08em]',
      bannerMeta.className,
    ]"
    @click="$emit('openAlert')"
  >
    {{ bannerMeta.text }}
  </button>
  <div
    v-else
    :class="[
      'border-b px-4 py-2.5 text-center text-[10px] font-extrabold tracking-[.08em]',
      bannerMeta.className,
    ]"
  >
    {{ bannerMeta.text }}
  </div>
</template>
