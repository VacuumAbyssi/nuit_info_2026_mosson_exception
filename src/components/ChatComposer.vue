<script setup lang="ts">
import { ref } from 'vue'
import { CHAT_SUGGESTIONS } from '@/data/chatSuggestions'
import AppIcon from './AppIcon.vue'

withDefaults(
  defineProps<{
    placeholder?: string
    showSuggestions?: boolean
  }>(),
  {
    placeholder: 'Écrire un message au QG…',
    showSuggestions: true,
  },
)

const emit = defineEmits<{
  send: [text: string]
}>()

const draft = ref('')

function submitDraft() {
  const text = draft.value.trim()
  if (!text) return
  emit('send', text)
  draft.value = ''
}

function sendSuggestion(text: string) {
  emit('send', text)
}
</script>

<template>
  <div>
    <div v-if="showSuggestions" class="mb-3">
      <span class="tech-label mb-2 block">Suggestions rapides</span>
      <div class="flex gap-1.5 overflow-x-auto pb-1">
        <button
          v-for="suggestion in CHAT_SUGGESTIONS"
          :key="suggestion.id"
          type="button"
          class="min-h-10 shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-700 transition hover:border-sky-600 hover:bg-sky-50 hover:text-sky-700"
          @click="sendSuggestion(suggestion.text)"
        >
          {{ suggestion.label }}
        </button>
      </div>
    </div>

    <form class="flex gap-2" @submit.prevent="submitDraft">
      <input
        v-model="draft"
        type="text"
        class="min-h-12 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs outline-none focus:border-sky-600"
        :placeholder="placeholder"
        aria-label="Message"
      />
      <button
        type="submit"
        class="grid min-h-12 min-w-12 place-items-center rounded-lg bg-slate-950 text-white transition hover:bg-sky-700"
        aria-label="Envoyer le message"
      >
        <AppIcon name="send" class="h-4 w-4" />
      </button>
    </form>
  </div>
</template>
