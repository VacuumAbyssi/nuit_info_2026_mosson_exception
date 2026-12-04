<script setup lang="ts">
import { useWeatherStore } from '@/stores/weather'
import type { IconName } from '@/types/ui'
import AppIcon from './AppIcon.vue'
import AppPanel from './AppPanel.vue'

withDefaults(
  defineProps<{
    compact?: boolean
  }>(),
  {
    compact: false,
  },
)

const weatherStore = useWeatherStore()

function dayIcon(code: number, windMax: number, stormRisk: number): IconName {
  if (code >= 95 || stormRisk >= 60) return 'alert'
  if (windMax >= 35) return 'wind'
  return 'sun'
}

function dayIconClass(code: number, windMax: number, stormRisk: number): string {
  if (code >= 95 || stormRisk >= 60) return 'h-4 w-4 text-rose-600'
  if (windMax >= 35) return 'h-4 w-4 text-sky-600'
  return 'h-4 w-4 text-amber-600'
}
</script>

<template>
  <AppPanel class="p-4">
    <div class="mb-3 flex items-center justify-between gap-2">
      <div>
        <span class="tech-label">Open-Meteo · J+1 à J+3</span>
        <h2 class="font-bold">Prévisions 3 jours</h2>
      </div>
      <span
        :class="[
          'rounded px-2 py-1 font-mono text-[9px] font-extrabold',
          weatherStore.status === 'live'
            ? 'bg-emerald-50 text-emerald-700'
            : weatherStore.status === 'loading'
              ? 'bg-sky-50 text-sky-700'
              : 'bg-amber-50 text-amber-800',
        ]"
      >
        {{
          weatherStore.status === 'live'
            ? 'API LIVE'
            : weatherStore.status === 'loading'
              ? 'SYNC…'
              : 'ESTIMATION'
        }}
      </span>
    </div>

    <div :class="compact ? 'grid grid-cols-3 gap-2' : 'space-y-2'">
      <div
        v-for="day in weatherStore.forecast3Days"
        :key="day.date"
        :class="[
          'rounded-lg border border-slate-200 bg-slate-50 p-2.5',
          compact
            ? 'flex flex-col justify-between gap-1.5'
            : 'flex items-center justify-between gap-2',
        ]"
      >
        <div class="min-w-0">
          <div class="flex items-center gap-1.5">
            <AppIcon
              :name="dayIcon(day.weatherCode, day.windMaxKmh, day.stormRiskPct)"
              :class="dayIconClass(day.weatherCode, day.windMaxKmh, day.stormRiskPct)"
            />
            <strong class="truncate text-xs capitalize text-slate-950">{{ day.dayLabel }}</strong>
          </div>
          <span class="mt-0.5 block truncate text-[10px] text-slate-500">
            {{ day.conditionLabel }}
          </span>
        </div>

        <div :class="compact ? 'mt-1' : 'text-right'">
          <strong class="block font-mono text-xs tabular-nums text-slate-950">
            {{ day.tempMinC }}° / {{ day.tempMaxC }}°C
          </strong>
          <div
            class="mt-0.5 flex items-center gap-2 font-mono text-[10px] text-slate-600"
            :class="compact ? 'justify-between' : 'justify-end'"
          >
            <span>{{ day.windMaxKmh }} km/h</span>
            <span
              :class="[
                'rounded px-1.5 py-0.5 font-bold',
                day.stormRiskPct >= 50
                  ? 'bg-rose-100 text-rose-700'
                  : day.stormRiskPct >= 25
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-sky-100 text-sky-700',
              ]"
            >
              {{ day.stormRiskPct }}%
            </span>
          </div>
        </div>
      </div>
    </div>
  </AppPanel>
</template>
