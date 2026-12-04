<script setup lang="ts">
import type { IconName } from '@/types/ui'

withDefaults(
  defineProps<{
    name: IconName
    class?: string
  }>(),
  {
    class: 'h-5 w-5',
  },
)
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :class="$props.class"
  >
    <path v-if="name === 'activity'" d="M3 12h4l2-7 4 14 2-7h6" />
    <template v-else-if="name === 'alert'">
      <path
        d="M10.3 3.8 2.5 17.5A2 2 0 0 0 4.2 20h15.6a2 2 0 0 0 1.7-2.5L13.7 3.8a2 2 0 0 0-3.4 0Z"
      />
      <path d="M12 9v4M12 17h.01" />
    </template>
    <path v-else-if="name === 'arrow'" d="m9 18 6-6-6-6" />
    <template v-else-if="name === 'battery'">
      <rect x="3" y="6" width="17" height="12" rx="2" />
      <path d="M22 10v4M7 10v4M11 10v4M15 10v4" />
    </template>
    <path
      v-else-if="name === 'chat'"
      d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
    />
    <path v-else-if="name === 'check'" d="m5 12 4 4L19 6" />
    <template v-else-if="name === 'clipboard'">
      <rect x="5" y="4" width="14" height="17" rx="2" />
      <path d="M9 4V2h6v2M9 9h6M9 13h6M9 17h4" />
    </template>
    <template v-else-if="name === 'compass'">
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5Z" />
    </template>
    <template v-else-if="name === 'copy'">
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </template>
    <path v-else-if="name === 'droplet'" d="M12 2S6 9 6 14a6 6 0 0 0 12 0c0-5-6-12-6-12Z" />
    <path
      v-else-if="name === 'food'"
      d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M16 3v18M16 3c3 2 4 6 0 10"
    />
    <path v-else-if="name === 'glasses'" d="M3 12h3l2 4h3l2-4h3l2 4h3M4 12l1-5h14l1 5" />
    <template v-else-if="name === 'grid'">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </template>
    <template v-else-if="name === 'map'">
      <path d="m3 6 5-3 8 3 5-3v15l-5 3-8-3-5 3Z" />
      <path d="M8 3v15M16 6v15" />
    </template>
    <template v-else-if="name === 'monitor'">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4M6 12l3-3 3 2 4-4 2 2" />
    </template>
    <template v-else-if="name === 'radio'">
      <circle cx="12" cy="12" r="2" />
      <path
        d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9 9 0 0 0 0 13M18.5 5.5a9 9 0 0 1 0 13"
      />
    </template>
    <template v-else-if="name === 'refresh'">
      <path d="M20 7h-6V1" />
      <path d="M20 7a9 9 0 1 0 1 8" />
    </template>
    <template v-else-if="name === 'robot'">
      <rect x="5" y="6" width="14" height="11" rx="2" />
      <path d="M9 10h.01M15 10h.01M9 14h6M12 6V3M8 21v-4M16 21v-4" />
    </template>
    <path v-else-if="name === 'send'" d="m22 2-7 20-4-9-9-4Z M22 2 11 13" />
    <template v-else-if="name === 'shield'">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </template>
    <template v-else-if="name === 'signal'">
      <path d="M5 12.5a10 10 0 0 1 14 0M8 16a6 6 0 0 1 8 0" />
      <circle cx="12" cy="20" r="1" />
    </template>
    <template v-else-if="name === 'sun'">
      <circle cx="12" cy="12" r="4" />
      <path
        d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
      />
    </template>
    <template v-else-if="name === 'user'">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </template>
    <template v-else-if="name === 'vibrate'">
      <rect x="8" y="4" width="8" height="16" rx="2" />
      <path d="M4 8a6 6 0 0 0 0 8M20 8a6 6 0 0 1 0 8" />
    </template>
    <template v-else-if="name === 'volume'">
      <path d="M11 5 6 9H2v6h4l5 4Z" />
      <path d="M15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12" />
    </template>
    <path v-else-if="name === 'wind'" d="M3 8h11a2 2 0 1 0-2-2M3 12h16M3 16h10a2 2 0 1 1-2 2" />
    <path v-else-if="name === 'x'" d="M18 6 6 18M6 6l12 12" />
  </svg>
</template>
