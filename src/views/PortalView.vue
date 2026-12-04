<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppBrand from '@/components/AppBrand.vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import QrCodeBox from '@/components/QrCodeBox.vue'
import { DEFAULT_ROOM_ID, useMissionStore } from '@/stores/missionStore'
import type { Role } from '@/types/mission'

const router = useRouter()
const missionStore = useMissionStore()

const copied = ref(false)
const copyFailed = ref(false)
const roomCode = ref(missionStore.roomId || DEFAULT_ROOM_ID)

const normalizedRoomCode = computed(() => roomCode.value.trim().toUpperCase() || DEFAULT_ROOM_ID)

const shareLink = computed(() => {
  if (typeof window === 'undefined') {
    return `namib-link.app/#/qg/${normalizedRoomCode.value}`
  }
  const base = `${window.location.origin}${window.location.pathname}`
  return `${base}#/qg/${normalizedRoomCode.value}`
})

function resetCopyState() {
  copied.value = false
  copyFailed.value = false
}

function randomizeCode() {
  const num = Math.floor(10 + Math.random() * 89)
  roomCode.value = `NAMIB-${num}`
  resetCopyState()
}

async function copyShareLink() {
  copied.value = false
  copyFailed.value = false

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(shareLink.value)
      copied.value = true
      return
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
  }
  copyFailed.value = true
}

async function launchSession(targetRole: Role) {
  const code = normalizedRoomCode.value
  roomCode.value = code
  void missionStore.connect(code, targetRole)

  if (targetRole === 'hq') {
    await router.push({ name: 'qg', params: { roomId: code } })
  } else {
    await router.push({ name: 'explorer', params: { tab: 'cockpit' }, query: { room: code } })
  }
}
</script>

<template>
  <main class="min-h-screen bg-slate-50 p-4 md:p-8">
    <div class="mx-auto max-w-5xl">
      <header class="flex items-center justify-between py-3">
        <AppBrand />
        <button
          type="button"
          class="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
          @click="router.push('/system')"
        >
          Design system
        </button>
      </header>

      <div class="my-8 max-w-2xl md:my-14">
        <span class="tech-label text-sky-700">Architecture de mission autonome</span>
        <h1 class="mt-2 text-3xl font-bold tracking-tight md:text-5xl">
          Connectez le terrain
          <br />
          à Star Command.
        </h1>
        <p class="mt-4 max-w-xl text-sm leading-6 text-slate-600">
          Télémétrie de survie P2P, supervision scientifique, carte partagée et assistance critique,
          sans serveur intermédiaire.
        </p>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          class="group min-h-44 rounded-xl border-2 border-slate-300 bg-white p-5 text-left shadow-sm transition hover:border-sky-600"
          @click="launchSession('explorer')"
        >
          <span class="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-sky-50 text-sky-700">
            <AppIcon name="compass" class="h-6 w-6" />
          </span>
          <h2 class="font-bold">MODE EXPLORATEUR</h2>
          <p class="mt-1 text-xs text-slate-500">Interface terrain mobile &amp; capteurs IoT</p>
          <span class="mt-4 flex items-center gap-1 text-xs font-bold text-sky-700">
            Ouvrir le cockpit ({{ normalizedRoomCode }})
            <AppIcon name="arrow" class="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          class="group min-h-44 rounded-xl border-2 border-slate-300 bg-white p-5 text-left shadow-sm transition hover:border-emerald-600"
          @click="launchSession('hq')"
        >
          <span
            class="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-emerald-50 text-emerald-700"
          >
            <AppIcon name="monitor" class="h-6 w-6" />
          </span>
          <h2 class="font-bold">MODE QG STAR COMMAND</h2>
          <p class="mt-1 text-xs text-slate-500">Supervision desktop &amp; télé-assistance</p>
          <span class="mt-4 flex items-center gap-1 text-xs font-bold text-emerald-700">
            Ouvrir la supervision ({{ normalizedRoomCode }})
            <AppIcon name="arrow" class="h-4 w-4" />
          </span>
        </button>
      </div>

      <AppPanel class="mt-4 p-5">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <span class="tech-label">Appairage WebRTC</span>
            <h2 class="font-bold">Code de salle P2P</h2>
          </div>
          <span class="status-pill">
            {{
              missionStore.status === 'connected' ? `CONNECTÉ (${missionStore.peerCount})` : 'PRÊT'
            }}
          </span>
        </div>

        <div class="flex gap-2">
          <input
            v-model="roomCode"
            type="text"
            aria-label="Code de salle P2P"
            placeholder="NAMIB-42"
            class="min-h-12 flex-1 rounded-lg border border-slate-300 bg-white px-4 font-mono font-bold uppercase text-slate-950 outline-none focus:border-sky-600"
            @input="resetCopyState"
          />
          <button
            type="button"
            class="grid min-h-12 min-w-12 place-items-center rounded-lg border border-slate-300 bg-white hover:border-sky-600"
            aria-label="Générer aléatoirement"
            @click="randomizeCode"
          >
            <AppIcon name="refresh" />
          </button>
        </div>

        <div class="mt-3 grid gap-3 rounded-xl bg-slate-100 p-3 md:grid-cols-[1fr_auto]">
          <div>
            <span class="tech-label">Lien de partage QG</span>
            <p class="mt-1 break-all font-mono text-xs">{{ shareLink }}</p>
            <button
              type="button"
              class="mt-3 flex min-h-12 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-xs font-bold"
              @click="copyShareLink"
            >
              <AppIcon name="copy" class="h-4 w-4" />
              {{
                copied
                  ? 'Lien copié'
                  : copyFailed
                    ? 'Copie indisponible (HTTPS requis)'
                    : 'Copier le lien'
              }}
            </button>
          </div>
          <QrCodeBox :value="shareLink" />
        </div>

        <button
          type="button"
          class="mt-4 min-h-14 w-full rounded-xl bg-slate-950 text-sm font-extrabold tracking-wide text-white transition hover:bg-sky-700"
          @click="launchSession('explorer')"
        >
          LANCER LA SESSION P2P ({{ normalizedRoomCode }})
        </button>
      </AppPanel>
    </div>
  </main>
</template>
