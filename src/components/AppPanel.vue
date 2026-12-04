<script setup lang="ts">
defineProps<{
  class?: string
}>()
</script>

<template>
  <section
    :class="[
      'rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.04)]',
      $props.class,
    ]"
  >
    <slot />
  </section>
</template>
