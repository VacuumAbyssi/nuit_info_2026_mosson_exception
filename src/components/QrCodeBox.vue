<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    value?: string
  }>(),
  {
    value: 'NAMIB-42',
  },
)

// Empreinte visuelle 9x9 déterministe dérivée du lien de salle P2P (avec repères d'angles)
const GRID_SIZE = 9
const FINDER_CELLS = new Set([
  0,
  1,
  2,
  9,
  11,
  18,
  19,
  20, // haut-gauche
  6,
  7,
  8,
  15,
  17,
  24,
  25,
  26, // haut-droite
  54,
  55,
  56,
  63,
  65,
  72,
  73,
  74, // bas-gauche
])
const FINDER_CENTERS = new Set([10, 16, 64])

const filledCells = computed(() => {
  let hash = 2166136261
  for (let i = 0; i < props.value.length; i++) {
    hash ^= props.value.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  const cells = new Set<number>(FINDER_CELLS)
  for (let idx = 0; idx < GRID_SIZE * GRID_SIZE; idx++) {
    if (FINDER_CELLS.has(idx) || FINDER_CENTERS.has(idx)) continue
    hash ^= idx + 0x9e3779b9
    hash = Math.imul(hash, 16777619)
    if ((hash >>> 0) % 2 === 0) {
      cells.add(idx)
    }
  }
  return cells
})
</script>

<template>
  <div
    class="grid h-24 w-24 grid-cols-9 gap-0.5 rounded-lg bg-white p-2"
    role="img"
    :aria-label="`Aperçu visuel du code de salle ${value}`"
  >
    <i v-for="i in 81" :key="i" :class="filledCells.has(i - 1) ? 'bg-slate-950' : 'bg-white'" />
  </div>
</template>
