<script setup lang="ts">
import AppIcon from './AppIcon.vue'

defineEmits<{
  close: []
}>()
</script>

<template>
  <div class="fixed inset-0 z-50 overflow-y-auto bg-rose-50">
    <div class="mx-auto min-h-screen max-w-[390px] bg-rose-50">
      <div class="bg-rose-600 px-4 py-4 text-center text-sm font-extrabold tracking-wide text-white">
        ALERTE CRITIQUE
        <br />
        <span class="text-[10px]">COUP DE CHALEUR &amp; BAISSE VIGILANCE</span>
      </div>

      <div class="grid grid-cols-2 gap-3 p-3">
        <div
          class="flex min-h-16 items-center gap-2 rounded-xl border border-rose-300 bg-white p-3 text-xs font-bold text-rose-700"
        >
          <AppIcon name="volume" />
          WebAudio
          <br />
          880 Hz actif
        </div>
        <div
          class="flex min-h-16 items-center gap-2 rounded-xl border border-rose-300 bg-white p-3 text-xs font-bold text-rose-700"
        >
          <AppIcon name="vibrate" />
          Vibreur
          <br />
          actif
        </div>
      </div>

      <div class="m-3 rounded-xl border-[3px] border-rose-600 bg-white p-5 shadow-lg">
        <div class="mb-5 flex items-center gap-3 text-rose-700">
          <AppIcon name="alert" class="h-9 w-9" />
          <div>
            <span class="tech-label text-rose-700">Alerte physiologique</span>
            <h1 class="text-xl font-extrabold">ARRÊT IMMÉDIAT</h1>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-lg bg-rose-50 p-3">
            <span class="tech-label text-rose-700">Pouls</span>
            <strong class="block font-mono text-2xl text-rose-700">164</strong>
            <span class="text-[9px] font-bold text-rose-700">BPM · CRITIQUE</span>
          </div>
          <div class="rounded-lg bg-rose-50 p-3">
            <span class="tech-label text-rose-700">Vigilance</span>
            <strong class="block font-mono text-2xl text-rose-700">32%</strong>
            <span class="text-[9px] font-bold text-rose-700">CRITIQUE</span>
          </div>
        </div>

        <div class="my-5 border-l-4 border-rose-600 bg-slate-50 p-4">
          <span class="tech-label">Ordre reçu du QG</span>
          <p class="mt-2 text-base font-extrabold leading-6">
            ARRÊT IMMÉDIAT À L’OMBRE. ROBOT QrX16 EN ROUTE AVEC EAU FRAÎCHE.
          </p>
          <span class="mt-2 block font-mono text-sm font-bold text-sky-700">ETA : 04 MIN</span>
        </div>

        <button
          type="button"
          class="min-h-16 w-full rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white"
          @click="$emit('close')"
        >
          <AppIcon name="check" class="mr-2 inline h-5 w-5" />
          CONFIRMER ARRÊT &amp; PRISE D’EAU
        </button>
      </div>
    </div>
  </div>
</template>
