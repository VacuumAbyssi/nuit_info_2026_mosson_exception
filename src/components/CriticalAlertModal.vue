<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { useAlertStore } from '@/stores/alerts'
import { stopAlertSiren } from '@/utils/alertAudio'
import AppIcon from './AppIcon.vue'

const alertStore = useAlertStore()

const isStorm = computed(() => alertStore.activeAlert?.category === 'storm')

onBeforeUnmount(() => {
  stopAlertSiren()
})
</script>

<template>
  <div
    v-if="alertStore.activeAlert"
    role="alertdialog"
    aria-modal="true"
    :class="[
      'fixed inset-0 z-50 overflow-y-auto',
      isStorm ? 'bg-amber-50' : 'bg-rose-50',
    ]"
  >
    <div :class="['mx-auto min-h-screen max-w-[430px]', isStorm ? 'bg-amber-50' : 'bg-rose-50']">
      <div
        :class="[
          'px-4 py-4 text-center text-sm font-extrabold tracking-wide text-white',
          isStorm ? 'bg-amber-600' : 'bg-rose-600',
        ]"
      >
        {{ alertStore.activeAlert.badge }}
        <br />
        <span class="text-[10px]">{{ alertStore.activeAlert.subtitle }}</span>
      </div>

      <div class="grid grid-cols-2 gap-3 p-3">
        <button
          type="button"
          :class="[
            'flex min-h-14 items-center gap-2 rounded-xl border bg-white p-3 text-left text-xs font-bold transition',
            isStorm ? 'border-amber-300 text-amber-800' : 'border-rose-300 text-rose-700',
          ]"
          @click="alertStore.toggleSound()"
        >
          <AppIcon name="volume" />
          <span>
            {{ alertStore.soundEnabled ? 'Sirène WebAudio' : 'Son coupé' }}
            <br />
            <span class="font-mono text-[10px]">
              {{ alertStore.soundEnabled ? '880 Hz actif' : 'Cliquer pour activer' }}
            </span>
          </span>
        </button>

        <div
          :class="[
            'flex min-h-14 items-center gap-2 rounded-xl border bg-white p-3 text-xs font-bold',
            isStorm ? 'border-amber-300 text-amber-800' : 'border-rose-300 text-rose-700',
          ]"
        >
          <AppIcon name="vibrate" />
          <span>
            Vibreur
            <br />
            <span class="font-mono text-[10px]">actif</span>
          </span>
        </div>
      </div>

      <div
        :class="[
          'm-3 rounded-2xl border-[3px] bg-white p-5 shadow-lg',
          isStorm ? 'border-amber-600' : 'border-rose-600',
        ]"
      >
        <div
          :class="[
            'mb-5 flex items-center gap-3',
            isStorm ? 'text-amber-700' : 'text-rose-700',
          ]"
        >
          <AppIcon name="alert" class="h-9 w-9 shrink-0" />
          <div>
            <span :class="['tech-label', isStorm ? 'text-amber-700' : 'text-rose-700']">
              {{ alertStore.activeAlert.badge }}
            </span>
            <h1 class="text-xl font-extrabold">{{ alertStore.activeAlert.title }}</h1>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div
            v-for="[label, value, statusText] in alertStore.activeAlert.metrics"
            :key="label"
            :class="['rounded-xl p-3', isStorm ? 'bg-amber-50' : 'bg-rose-50']"
          >
            <span :class="['tech-label', isStorm ? 'text-amber-800' : 'text-rose-700']">
              {{ label }}
            </span>
            <strong
              :class="[
                'block font-mono text-xl',
                isStorm ? 'text-amber-900' : 'text-rose-700',
              ]"
            >
              {{ value }}
            </strong>
            <span
              :class="[
                'text-[9px] font-bold',
                isStorm ? 'text-amber-800' : 'text-rose-700',
              ]"
            >
              {{ statusText }}
            </span>
          </div>
        </div>

        <div
          :class="[
            'my-5 border-l-4 bg-slate-50 p-4',
            isStorm ? 'border-amber-600' : 'border-rose-600',
          ]"
        >
          <span class="tech-label">Consigne prioritaire</span>
          <p class="mt-2 text-sm font-extrabold leading-6 text-slate-950">
            {{ alertStore.activeAlert.orderText }}
          </p>
          <span class="mt-2 block font-mono text-xs font-bold text-sky-700">
            {{ alertStore.activeAlert.etaText }}
          </span>
        </div>

        <button
          type="button"
          class="min-h-14 w-full rounded-xl bg-emerald-600 px-4 text-xs font-extrabold text-white transition hover:bg-emerald-700"
          @click="alertStore.acknowledgeAlert()"
        >
          <AppIcon name="check" class="mr-2 inline h-5 w-5" />
          {{ alertStore.activeAlert.confirmLabel }}
        </button>
      </div>
    </div>
  </div>
</template>
