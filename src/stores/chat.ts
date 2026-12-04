import { ref } from 'vue'
import { defineStore } from 'pinia'
import { INITIAL_QG_MESSAGES, type ChatMessageItem } from '@/data/chatSuggestions'

export const useChatStore = defineStore('chat', () => {
  const isOpen = ref(false)
  const messages = ref<ChatMessageItem[]>([...INITIAL_QG_MESSAGES])

  function openChat() {
    isOpen.value = true
  }

  function closeChat() {
    isOpen.value = false
  }

  function toggleChat() {
    isOpen.value = !isOpen.value
  }

  function sendMessage(rawText: string, sender: 'QG' | 'VOUS' = 'VOUS') {
    const text = rawText.trim()
    if (!text) return

    const time = new Date().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })

    messages.value.push({
      id: Date.now() + Math.random(),
      sender,
      time,
      text,
    })
  }

  return {
    isOpen,
    messages,
    openChat,
    closeChat,
    toggleChat,
    sendMessage,
  }
})
