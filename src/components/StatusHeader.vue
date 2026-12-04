<script setup lang="ts">
import AppBrand from './AppBrand.vue'

defineEmits<{
  home: []
}>()
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-slate-300 bg-white px-4 py-3">
    <div class="flex items-center justify-between">
      <button type="button" aria-label="Retour au portail" @click="$emit('home')">
        <AppBrand compact />
      </button>
      <div class="text-right">
        <div class="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700">
          <span class="status-dot" />
          P2P DIRECT · QG CONNECTÉ
        </div>
        <span class="font-mono text-[10px] text-slate-500">NAMIB-42</span>
      </div>
    </div>
  </header>
  <div
    class="border-b border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-[10px] font-extrabold tracking-[.08em] text-emerald-800"
  >
    MISSION NOMINALE — TOUS SYSTÈMES OPÉRATIONNELS
  </div>
</template>
