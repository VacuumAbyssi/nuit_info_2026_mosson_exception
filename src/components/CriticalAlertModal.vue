<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useMissionStore } from '@/stores/missionStore'
import AppIcon from './AppIcon.vue'

const emit = defineEmits<{
  close: []
}>()

const missionStore = useMissionStore()
const audioActive = ref(false)
const vibrationActive = ref(false)

let audioCtx: AudioContext | null = null
let beepTimer: ReturnType<typeof setInterval> | null = null

function playAlertTone() {
  if (typeof window === 'undefined') return
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return

  try {
    if (!audioCtx) {
      audioCtx = new AudioCtx()
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume()
    }
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25)
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start()
    osc.stop(audioCtx.currentTime + 0.26)
    audioActive.value = true
  } catch {
    audioActive.value = false
  }
}

function stopAlertFeedback() {
  if (beepTimer !== null) {
    clearInterval(beepTimer)
    beepTimer = null
  }
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(0)
  }
  if (audioCtx) {
    void audioCtx.close().catch(() => {})
    audioCtx = null
  }
}

onMounted(() => {
  playAlertTone()
  beepTimer = setInterval(playAlertTone, 2000)

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      vibrationActive.value = navigator.vibrate([300, 150, 300])
    } catch {
      vibrationActive.value = false
    }
  }
})

onBeforeUnmount(() => {
  stopAlertFeedback()
})

const unacknowledgedCriticalAlerts = computed(() =>
  missionStore.unacknowledgedAlerts.filter((a) => a.severity === 'critical'),
)

const latestCriticalAlert = computed(() => {
  const unacked = unacknowledgedCriticalAlerts.value
  return unacked[unacked.length - 1] ?? null
})

const showRobotEta = computed(() => {
  const action = missionStore.activeOrder?.action
  if (action) return action === 'recall_qrx16'
  return true
})

const orderTitle = computed(() => {
  const action = missionStore.activeOrder?.action
  if (action === 'pause') return 'PAUSE HYDRATATION ORDONNÉE'
  if (action === 'recall_qrx16') return 'RAPPEL ROBOT MULE QrX16'
  if (action === 'return_base') return 'ÉVACUATION / RETOUR CAMP'
  return 'ARRÊT IMMÉDIAT'
})

const orderMessage = computed(
  () =>
    missionStore.activeOrder?.message ??
    latestCriticalAlert.value?.message ??
    'ARRÊT IMMÉDIAT À L’OMBRE. ROBOT QrX16 EN ROUTE AVEC EAU FRAÎCHE.',
)

const heartRateDisplay = computed(() => missionStore.telemetry?.heartRate ?? 164)
const vigilanceDisplay = computed(() => missionStore.telemetry?.vigilance ?? 32)

async function confirmAndClose() {
  stopAlertFeedback()
  for (const alert of unacknowledgedCriticalAlerts.value) {
    await missionStore.acknowledgeAlert(alert.id)
  }
  if (missionStore.activeOrder) {
    await missionStore.sendMessage(
      `Explorateur : ordre « ${missionStore.activeOrder.action} » confirmé.`,
    )
    missionStore.clearActiveOrder()
  }
  emit('close')
}
</script>

<template>
  <div class="fixed inset-0 z-50 overflow-y-auto bg-rose-50">
    <div class="mx-auto min-h-screen max-w-[390px] bg-rose-50">
      <div
        class="bg-rose-600 px-4 py-4 text-center text-sm font-extrabold tracking-wide text-white"
      >
        ALERTE CRITIQUE
        <br />
        <span class="text-[10px]">
          {{
            missionStore.activeOrder
              ? 'ORDRE PRIORITAIRE STAR COMMAND'
              : 'COUP DE CHALEUR & BAISSE VIGILANCE'
          }}
        </span>
      </div>

      <div class="grid grid-cols-2 gap-3 p-3">
        <div
          class="flex min-h-16 items-center gap-2 rounded-xl border border-rose-300 bg-white p-3 text-xs font-bold text-rose-700"
        >
          <AppIcon name="volume" />
          WebAudio
          <br />
          {{ audioActive ? '880 Hz actif' : '880 Hz prêt' }}
        </div>
        <div
          class="flex min-h-16 items-center gap-2 rounded-xl border border-rose-300 bg-white p-3 text-xs font-bold text-rose-700"
        >
          <AppIcon name="vibrate" />
          Vibreur
          <br />
          {{ vibrationActive ? 'actif' : 'non supporté' }}
        </div>
      </div>

      <div class="m-3 rounded-xl border-[3px] border-rose-600 bg-white p-5 shadow-lg">
        <div class="mb-5 flex items-center gap-3 text-rose-700">
          <AppIcon name="alert" class="h-9 w-9" />
          <div>
            <span class="tech-label text-rose-700">
              {{ missionStore.activeOrder ? 'Télé-assistance P2P' : 'Alerte physiologique' }}
            </span>
            <h1 class="text-xl font-extrabold">{{ orderTitle }}</h1>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-lg bg-rose-50 p-3">
            <span class="tech-label text-rose-700">Pouls</span>
            <strong class="block font-mono text-2xl text-rose-700">{{ heartRateDisplay }}</strong>
            <span class="text-[9px] font-bold text-rose-700">BPM · SURVEILLANCE</span>
          </div>
          <div class="rounded-lg bg-rose-50 p-3">
            <span class="tech-label text-rose-700">Vigilance</span>
            <strong class="block font-mono text-2xl text-rose-700">{{ vigilanceDisplay }}%</strong>
            <span class="text-[9px] font-bold text-rose-700">NIVEAU VISOR</span>
          </div>
        </div>

        <div class="my-5 border-l-4 border-rose-600 bg-slate-50 p-4">
          <span class="tech-label">
            {{ missionStore.activeOrder ? 'Ordre reçu du QG' : 'Consigne de sécurité' }}
          </span>
          <p class="mt-2 text-base font-extrabold leading-6">
            {{ orderMessage }}
          </p>
          <span v-if="showRobotEta" class="mt-2 block font-mono text-sm font-bold text-sky-700">
            ETA QrX16 : 04 MIN
          </span>
        </div>

        <button
          type="button"
          class="min-h-16 w-full rounded-xl bg-emerald-600 px-4 text-sm font-extrabold text-white"
          @click="confirmAndClose"
        >
          <AppIcon name="check" class="mr-2 inline h-5 w-5" />
          CONFIRMER ARRÊT &amp; PRISE D’EAU
        </button>
      </div>
    </div>
  </div>
</template>
