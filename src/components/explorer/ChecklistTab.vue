<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import ChatComposer from '@/components/ChatComposer.vue'
import ChatMessage from '@/components/ChatMessage.vue'
import { useChatStore } from '@/stores/chat'

const chatStore = useChatStore()
const done = ref<boolean[]>([true, true, true, false, true, true])

const categories = [
  {
    name: 'SURVIE',
    items: [
      { index: 0, label: 'Réserve d’eau 6L scellée' },
      { index: 1, label: 'Rations énergétiques & électrolytes' },
    ],
  },
  {
    name: 'ÉNERGIE',
    items: [
      { index: 2, label: 'Radio P2P & batterie secours 100%' },
      { index: 3, label: 'Panneau solaire pliable fixé sur sac' },
    ],
  },
  {
    name: 'SÉCURITÉ',
    items: [
      { index: 4, label: 'Robot mule QrX16 appairé' },
      { index: 5, label: 'Trousse antivenin & balise thermique' },
    ],
  },
] as const

const completedCount = computed(() => done.value.filter(Boolean).length)
const completionPct = computed(() => Math.round((completedCount.value / done.value.length) * 100))

function toggleItem(index: number) {
  done.value = done.value.map((value, i) => (i === index ? !value : value))
}
</script>

<template>
  <div class="space-y-3 p-3 pb-24">
    <AppPanel class="p-4">
      <div class="flex items-start justify-between">
        <div>
          <span class="tech-label">Pré-sortie</span>
          <h1 class="font-bold">Check-list mission</h1>
        </div>
        <span class="rounded bg-amber-50 px-2 py-1 text-right text-[8px] font-bold text-amber-700">
          EN ATTENTE
          <br />
          VALIDATION FINALE
        </span>
      </div>

      <div class="my-3 flex justify-between text-xs">
        <b>{{ completedCount }} / {{ done.length }} validés</b>
        <span class="font-mono">{{ completionPct }}%</span>
      </div>

      <div class="mb-4 h-2 rounded-full bg-slate-200">
        <div
          class="h-full rounded-full bg-amber-600 transition-all"
          :style="{ width: `${completionPct}%` }"
        />
      </div>

      <div v-for="category in categories" :key="category.name" class="mb-3">
        <span class="tech-label">{{ category.name }}</span>
        <button
          v-for="item in category.items"
          :key="item.label"
          type="button"
          :class="[
            'mt-1 flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 text-left text-xs font-semibold',
            done[item.index] ? 'border-slate-200 bg-white' : 'border-amber-400 bg-amber-50',
          ]"
          @click="toggleItem(item.index)"
        >
          <span
            :class="[
              'grid h-5 w-5 shrink-0 place-items-center rounded',
              done[item.index] ? 'bg-emerald-600 text-white' : 'border-2 border-amber-600',
            ]"
          >
            <AppIcon v-if="done[item.index]" name="check" class="h-3 w-3" />
          </span>
          {{ item.label }}
        </button>
      </div>
    </AppPanel>

    <AppPanel class="p-4">
      <div class="mb-3">
        <span class="tech-label">WebRTC · Canal chiffré</span>
        <h2 class="font-bold">Star Command</h2>
      </div>
      <div class="space-y-3">
        <ChatMessage
          v-for="msg in chatStore.messages"
          :key="msg.id"
          :who="`${msg.sender} · ${msg.time}`"
          :text="msg.text"
          :own="msg.sender === 'VOUS'"
        />
      </div>
      <div class="mt-4 border-t border-slate-200 pt-3">
        <ChatComposer @send="(text) => chatStore.sendMessage(text, 'VOUS')" />
      </div>
    </AppPanel>
  </div>
</template>
