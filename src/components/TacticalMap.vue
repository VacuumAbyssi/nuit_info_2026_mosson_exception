<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import MapMarker from './MapMarker.vue'

withDefaults(
  defineProps<{
    desktop?: boolean
  }>(),
  {
    desktop: false,
  },
)
</script>

<template>
  <div
    :class="[
      'map-grid relative overflow-hidden border border-slate-300 bg-[#f1eadc]',
      desktop ? 'h-full min-h-[390px] rounded-xl' : 'h-[500px]',
    ]"
  >
    <svg class="absolute inset-0 h-full w-full" viewBox="0 0 400 500" preserveAspectRatio="none">
      <path
        d="M-20 390C60 310 85 410 160 300s130-65 260-180M-30 420C50 340 105 450 185 330s125-55 240-160M20 510c45-130 140-80 190-190s120-100 210-150"
        fill="none"
        stroke="#d7c7a8"
        stroke-width="18"
        opacity=".5"
      />
      <path
        d="M75 440 120 365 178 322 230 230 305 160"
        fill="none"
        stroke="#0284c7"
        stroke-width="3"
        stroke-dasharray="7 6"
      />
      <circle
        cx="334"
        cy="292"
        r="58"
        fill="#e11d48"
        opacity=".13"
        stroke="#e11d48"
        stroke-width="2"
        stroke-dasharray="5 4"
      />
    </svg>

    <div
      class="absolute left-3 top-3 rounded-md bg-white/95 px-2 py-1 font-mono text-[9px] font-semibold shadow"
    >
      -24.7521° S · 15.2914° E
    </div>

    <MapMarker x="25%" y="76%" label="Camp de Base" tone="emerald" />
    <MapMarker x="56%" y="49%" label="Explorateur (Vous)" tone="sky" pulse />
    <MapMarker x="64%" y="59%" label="QrX16 · 120m" tone="sky" />
    <MapMarker x="79%" y="29%" label="CH2019" tone="sky" />
    <MapMarker x="19%" y="33%" label="Hélisurface" tone="slate" />

    <div
      class="absolute right-[4%] top-[53%] max-w-[138px] rounded-lg border border-rose-300 bg-rose-50 p-2 text-[9px] font-bold text-rose-700 shadow"
    >
      <AppIcon name="alert" class="mb-1 h-4 w-4" />
      VIPÈRE DÉTECTÉE
      <br />
      <span class="font-normal">Secteur B4 · CH2019</span>
    </div>

    <div class="absolute bottom-3 left-3 rounded bg-white/90 px-2 py-1 font-mono text-[9px]">
      0 ├────┤ 250 m
    </div>
  </div>
</template>
