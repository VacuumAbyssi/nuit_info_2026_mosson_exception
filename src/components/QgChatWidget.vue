<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useChatStore } from '@/stores/chat'
import { useMissionStore } from '@/stores/missionStore'
import AppIcon from './AppIcon.vue'
import ChatComposer from './ChatComposer.vue'
import ChatMessage from './ChatMessage.vue'

const route = useRoute()
const chatStore = useChatStore()
const missionStore = useMissionStore()

const messagesContainer = ref<HTMLElement | null>(null)

const isExplorerRoute = computed(() => route.path.startsWith('/explorateur'))
const shouldRender = computed(
  () => route.path.startsWith('/explorateur') || route.path.startsWith('/qg'),
)

const fabPositionClass = computed(() =>
  isExplorerRoute.value ? 'bottom-[140px] right-3 sm:bottom-5 sm:right-5' : 'bottom-5 right-5',
)

const panelPositionClass = computed(() =>
  isExplorerRoute.value
    ? 'bottom-[204px] right-3 sm:bottom-24 sm:right-5'
    : 'bottom-24 right-4 sm:right-5',
)

const p2pStatusLabel = computed(() => {
  if (missionStore.status === 'connected') {
    return `P2P DIRECT · ${missionStore.peerCount} PAIR${missionStore.peerCount > 1 ? 'S' : ''}`
  }
  if (missionStore.status === 'connecting') {
    return `EN ATTENTE PAIR · ${missionStore.roomId || 'NAMIB-42'}`
  }
  return 'MODE LOCAL HORS-LIGNE'
})

async function scrollToBottom() {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}

watch(
  () => [chatStore.messages.length, chatStore.isOpen],
  ([, open]) => {
    if (open) {
      void scrollToBottom()
    }
  },
)

function handleSend(text: string) {
  chatStore.sendMessage(text)
}
</script>

<template>
  <div v-if="shouldRender" class="z-40">
    <section
      v-if="chatStore.isOpen"
      aria-label="Chat avec le QG Star Command"
      :class="[
        'fixed z-40 flex w-[calc(100vw-24px)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl',
        panelPositionClass,
      ]"
    >
      <header class="flex items-center justify-between border-b border-slate-200 bg-slate-950 px-4 py-3 text-white">
        <div>
          <div
            :class="[
              'flex items-center gap-1.5 text-[10px] font-bold tracking-wider',
              missionStore.status === 'connected' ? 'text-emerald-400' : 'text-amber-300',
            ]"
          >
            <span class="status-dot" />
            {{ p2pStatusLabel }}
          </div>
          <h2 class="text-sm font-bold">Chat QG Star Command</h2>
        </div>

        <button
          type="button"
          class="grid h-10 w-10 place-items-center rounded-lg text-slate-300 transition hover:bg-slate-800 hover:text-white"
          aria-label="Fermer le chat QG"
          @click="chatStore.closeChat()"
        >
          <AppIcon name="x" class="h-5 w-5" />
        </button>
      </header>

      <div ref="messagesContainer" class="max-h-72 space-y-3 overflow-y-auto bg-slate-50 p-3">
        <p v-if="chatStore.messages.length === 0" class="py-4 text-center text-xs text-slate-500">
          Aucun message sur le canal {{ missionStore.roomId || 'P2P' }}. Envoyez un premier message.
        </p>
        <ChatMessage
          v-for="msg in chatStore.messages"
          :key="msg.id"
          :who="`${msg.sender} · ${msg.time}`"
          :text="msg.text"
          :own="msg.isOwn"
        />
      </div>

      <div class="border-t border-slate-200 bg-white p-3">
        <ChatComposer @send="handleSend" />
      </div>
    </section>

    <button
      type="button"
      :class="[
        'fixed z-40 flex h-12 items-center gap-2 rounded-full bg-slate-950 px-4 text-xs font-bold tracking-wide text-white shadow-lg transition hover:bg-sky-700',
        fabPositionClass,
      ]"
      :aria-expanded="chatStore.isOpen"
      aria-label="Ouvrir le chat avec le QG"
      @click="chatStore.toggleChat()"
    >
      <AppIcon :name="chatStore.isOpen ? 'x' : 'chat'" class="h-5 w-5" />
      <span>CHAT QG</span>
      <span
        v-if="chatStore.messages.length > 0"
        class="rounded-full bg-sky-500 px-1.5 py-0.5 font-mono text-[10px] text-white"
      >
        {{ chatStore.messages.length }}
      </span>
    </button>
  </div>
</template>
