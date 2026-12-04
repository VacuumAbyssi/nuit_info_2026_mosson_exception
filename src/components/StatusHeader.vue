<script setup lang="ts">
import AppBrand from './AppBrand.vue'

defineEmits<{
  home: []
}>()
</script>

<template>
  <header
    class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md"
  >
    <div class="flex items-center justify-between gap-2">
      <button type="button" aria-label="Retour au portail" @click="$emit('home')">
        <AppBrand compact />
      </button>
      <div class="flex items-center gap-2">
        <span
          class="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700"
        >
          <span class="status-dot" />
          P2P · QG
        </span>
        <span class="font-mono text-[10px] font-semibold text-slate-400">NAMIB-42</span>
      </div>
    </div>
  </header>
</template>
