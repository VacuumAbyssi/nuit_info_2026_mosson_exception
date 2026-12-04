<script setup lang="ts">
defineProps<{
  class?: string
}>()
</script>

<template>
  <section :class="['rounded-xl border border-slate-300 bg-white shadow-sm', $props.class]">
    <slot />
  </section>
</template>
