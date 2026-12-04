<script setup lang="ts">
withDefaults(
  defineProps<{
    who: string
    text: string
    own?: boolean
  }>(),
  {
    own: false,
  },
)
</script>

<template>
  <div
    :class="['max-w-[88%] rounded-xl p-3', own ? 'ml-auto bg-sky-600 text-white' : 'bg-slate-100']"
  >
    <span
      :class="[
        'mb-1 block text-[8px] font-bold tracking-wider',
        own ? 'text-sky-100' : 'text-slate-500',
      ]"
    >
      {{ who }}
    </span>
    <p class="text-xs leading-5">{{ text }}</p>
  </div>
</template>
