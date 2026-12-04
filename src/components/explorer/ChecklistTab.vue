<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/AppIcon.vue'
import AppPanel from '@/components/AppPanel.vue'
import ChatComposer from '@/components/ChatComposer.vue'
import ChatMessage from '@/components/ChatMessage.vue'
import { useChatStore } from '@/stores/chat'
import { useMissionStore } from '@/stores/missionStore'
import type { ChecklistCategory } from '@/types/mission'

const chatStore = useChatStore()
const missionStore = useMissionStore()

const CATEGORY_ORDER: { key: ChecklistCategory; name: string }[] = [
  { key: 'survival', name: 'SURVIE' },
  { key: 'energy', name: 'ÉNERGIE' },
  { key: 'security', name: 'SÉCURITÉ' },
]

const groupedCategories = computed(() =>
  CATEGORY_ORDER.map((category) => ({
    name: category.name,
    items: missionStore.checklist.filter((item) => item.category === category.key),
  })),
)

const isComplete = computed(
  () =>
    missionStore.checklistProgress.total > 0 &&
    missionStore.checklistProgress.done === missionStore.checklistProgress.total,
)

function toggleItem(id: string) {
  void missionStore.toggleChecklistItem(id)
}
</script>

<template>
  <div class="space-y-3 p-3 pb-24">
    <AppPanel class="p-4">
      <div class="flex items-start justify-between">
        <div>
          <span class="tech-label">Pré-sortie · Sync P2P</span>
          <h1 class="font-bold">Check-list mission</h1>
        </div>
        <span
          :class="[
            'rounded px-2 py-1 text-right text-[8px] font-bold',
            isComplete
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-amber-50 text-amber-700',
          ]"
        >
          <template v-if="isComplete">
            MISSION
            <br />
            VALIDÉE 100%
          </template>
          <template v-else>
            EN ATTENTE
            <br />
            VALIDATION FINALE
          </template>
        </span>
      </div>

      <div class="my-3 flex justify-between text-xs">
        <b>
          {{ missionStore.checklistProgress.done }} / {{ missionStore.checklistProgress.total }}
          validés
        </b>
        <span class="font-mono">{{ missionStore.checklistProgress.percent }}%</span>
      </div>

      <div class="mb-4 h-2 rounded-full bg-slate-200">
        <div
          :class="[
            'h-full rounded-full transition-all',
            isComplete ? 'bg-emerald-600' : 'bg-amber-600',
          ]"
          :style="{ width: `${missionStore.checklistProgress.percent}%` }"
        />
      </div>

      <div v-for="category in groupedCategories" :key="category.name" class="mb-3">
        <span class="tech-label">{{ category.name }}</span>
        <button
          v-for="item in category.items"
          :key="item.id"
          type="button"
          :class="[
            'mt-1 flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 text-left text-xs font-semibold',
            item.done ? 'border-slate-200 bg-white' : 'border-amber-400 bg-amber-50',
          ]"
          @click="toggleItem(item.id)"
        >
          <span
            :class="[
              'grid h-5 w-5 shrink-0 place-items-center rounded',
              item.done ? 'bg-emerald-600 text-white' : 'border-2 border-amber-600',
            ]"
          >
            <AppIcon v-if="item.done" name="check" class="h-3 w-3" />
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
        <p v-if="chatStore.messages.length === 0" class="text-xs text-slate-500">
          Aucun message échangé avec Star Command.
        </p>
        <ChatMessage
          v-for="msg in chatStore.messages"
          :key="msg.id"
          :who="`${msg.sender} · ${msg.time}`"
          :text="msg.text"
          :own="msg.isOwn"
        />
      </div>
      <div class="mt-4 border-t border-slate-200 pt-3">
        <ChatComposer @send="(text) => chatStore.sendMessage(text)" />
      </div>
    </AppPanel>
  </div>
</template>
