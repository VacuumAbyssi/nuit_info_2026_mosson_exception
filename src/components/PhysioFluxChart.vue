<script setup lang="ts">
import { computed, useId } from 'vue'
import { useAlertStore } from '@/stores/alerts'
import { useMissionStore } from '@/stores/missionStore'

const alertStore = useAlertStore()
const missionStore = useMissionStore()
const pulseGradId = useId()
const vigGradId = useId()

const currentHeartRate = computed(
  () => missionStore.telemetry?.heartRate ?? alertStore.heartRateBpm,
)
const currentVigilance = computed(
  () => missionStore.telemetry?.vigilance ?? alertStore.vigilancePct,
)

const pulseSeries = computed(() => {
  if (missionStore.telemetryHistory.length >= 2) {
    return missionStore.telemetryHistory.slice(-24).map((pt) => pt.heartRate)
  }
  const cur = currentHeartRate.value
  const base = [108, 112, 110, 115, 117, 114, 119, 116, 121, 118]
  if (cur > 155) {
    return [116, 121, 128, 134, 142, 148, 155, 160, cur - 2, cur]
  }
  return [...base.slice(0, 9), cur]
})

const vigilanceSeries = computed(() => {
  if (missionStore.telemetryHistory.length >= 2) {
    return missionStore.telemetryHistory.slice(-24).map((pt) => pt.vigilance)
  }
  const cur = currentVigilance.value
  const base = [88, 86, 87, 85, 84, 86, 83, 84, 83, 82]
  if (cur < 40) {
    return [82, 76, 68, 61, 54, 48, 41, 36, cur + 3, cur]
  }
  return [...base.slice(0, 9), cur]
})

function buildCurve(values: number[], min: number, max: number) {
  const w = 300
  const h = 100
  const padTop = 10
  const padBottom = 10
  const span = Math.max(1, max - min)
  const stepX = w / Math.max(1, values.length - 1)

  const pts = values.map((v, idx) => {
    const norm = Math.min(1, Math.max(0, (v - min) / span))
    return {
      x: Number((idx * stepX).toFixed(2)),
      y: Number((h - padBottom - norm * (h - padTop - padBottom)).toFixed(2)),
    }
  })

  const first = pts[0]
  const last = pts[pts.length - 1]
  if (!first || !last) return { line: '', area: '', last: { x: 300, y: 50 } }

  let line = `M ${first.x} ${first.y}`
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1]
    const curr = pts[i]
    if (!prev || !curr) continue
    const midX = Number(((prev.x + curr.x) / 2).toFixed(2))
    line += ` C ${midX} ${prev.y}, ${midX} ${curr.y}, ${curr.x} ${curr.y}`
  }

  return {
    line,
    area: `${line} L ${last.x} ${h} L ${first.x} ${h} Z`,
    last,
  }
}

const pulseCurve = computed(() => buildCurve(pulseSeries.value, 70, 180))
const vigilanceCurve = computed(() => buildCurve(vigilanceSeries.value, 0, 100))

// Threshold line at 155 bpm on [70..180] scale => y = 100 - 10 - ((155-70)/110)*80 = 28.18
const thresholdY = 28.2
const isPulseCritical = computed(() => currentHeartRate.value > 155)
const pulseStroke = computed(() => (isPulseCritical.value ? '#e11d48' : '#059669'))
</script>

<template>
  <div>
    <div class="mb-2 flex items-center justify-between text-[10px] font-semibold">
      <div class="flex items-center gap-3">
        <span
          :class="[
            'flex items-center gap-1',
            isPulseCritical ? 'text-rose-700' : 'text-emerald-700',
          ]"
        >
          <span
            :class="[
              'inline-block h-2 w-2 rounded-full',
              isPulseCritical ? 'bg-rose-600' : 'bg-emerald-600',
            ]"
          />
          Pouls <b class="font-mono">{{ currentHeartRate }} bpm</b>
        </span>
        <span class="flex items-center gap-1 text-sky-700">
          <span class="inline-block h-2 w-2 rounded-full bg-sky-600" />
          Vigilance <b class="font-mono">{{ currentVigilance }}%</b>
        </span>
      </div>
      <span class="font-mono text-[9px] text-rose-600">Seuil 155 bpm</span>
    </div>

    <div class="relative rounded-xl border border-slate-100 bg-slate-50/70 p-2">
      <svg viewBox="0 0 300 100" preserveAspectRatio="none" class="h-28 w-full overflow-visible">
        <defs>
          <linearGradient :id="pulseGradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="pulseStroke" stop-opacity="0.22" />
            <stop offset="100%" :stop-color="pulseStroke" stop-opacity="0.01" />
          </linearGradient>
          <linearGradient :id="vigGradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0284c7" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#0284c7" stop-opacity="0.01" />
          </linearGradient>
        </defs>

        <rect x="0" y="0" width="300" :height="thresholdY" fill="rgba(225,29,72,0.05)" />

        <line
          x1="0"
          y1="50"
          x2="300"
          y2="50"
          stroke="#e2e8f0"
          stroke-dasharray="3 3"
          stroke-width="1"
        />
        <line
          x1="0"
          y1="75"
          x2="300"
          y2="75"
          stroke="#e2e8f0"
          stroke-dasharray="3 3"
          stroke-width="1"
        />
        <line
          x1="0"
          :y1="thresholdY"
          x2="300"
          :y2="thresholdY"
          stroke="#fb7185"
          stroke-dasharray="4 4"
          stroke-width="1.3"
        />

        <path :d="vigilanceCurve.area" :fill="`url(#${vigGradId})`" />
        <path
          :d="vigilanceCurve.line"
          fill="none"
          stroke="#0284c7"
          stroke-width="2"
          stroke-linecap="round"
        />

        <path :d="pulseCurve.area" :fill="`url(#${pulseGradId})`" />
        <path
          :d="pulseCurve.line"
          fill="none"
          :stroke="pulseStroke"
          stroke-width="2.4"
          stroke-linecap="round"
        />

        <circle
          :cx="vigilanceCurve.last.x"
          :cy="vigilanceCurve.last.y"
          r="3"
          fill="#0284c7"
          stroke="#fff"
          stroke-width="1"
        />
        <circle
          :cx="pulseCurve.last.x"
          :cy="pulseCurve.last.y"
          r="6"
          :fill="isPulseCritical ? 'rgba(225,29,72,0.22)' : 'rgba(5,150,105,0.22)'"
        />
        <circle
          :cx="pulseCurve.last.x"
          :cy="pulseCurve.last.y"
          r="3.2"
          :fill="pulseStroke"
          stroke="#fff"
          stroke-width="1.2"
        />
      </svg>

      <div class="mt-1 flex justify-between font-mono text-[9px] text-slate-400">
        <span>-60s</span>
        <span>-40s</span>
        <span>-20s</span>
        <span class="font-bold text-slate-600">Maintenant</span>
      </div>
    </div>
  </div>
</template>
