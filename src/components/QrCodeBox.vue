<script setup lang="ts">
const filledCells = new Set([
  0, 1, 2, 4, 6, 8, 10, 11, 12, 14, 16, 18, 20, 21, 22, 24, 26, 28, 30, 31, 32, 34, 36, 38, 40, 41,
  42, 43, 44, 46, 48,
])
</script>

<template>
  <div class="grid h-24 w-24 grid-cols-7 gap-0.5 rounded-lg bg-white p-2">
    <i
      v-for="i in 49"
      :key="i"
      :class="filledCells.has(i - 1) ? 'bg-slate-950' : 'bg-white'"
    />
  </div>
</template>
