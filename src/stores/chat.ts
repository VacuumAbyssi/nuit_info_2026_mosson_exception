import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { useMissionStore } from '@/stores/missionStore'
import type { Role } from '@/types/mission'

export interface DisplayChatMessage {
  id: string
  sender: 'QG' | 'VOUS' | 'EXPLORATEUR'
  rawSender: Role
  isOwn: boolean
  time: string
  text: string
}

function formatMessageTime(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const useChatStore = defineStore('chat', () => {
  const missionStore = useMissionStore()
  const isOpen = ref(false)

  const messages = computed<DisplayChatMessage[]>(() =>
    missionStore.messages.map((msg) => {
      const isOwn = msg.sender === missionStore.role
      const senderLabel: DisplayChatMessage['sender'] =
        msg.sender === 'hq' ? 'QG' : isOwn ? 'VOUS' : 'EXPLORATEUR'

      return {
        id: msg.id,
        sender: senderLabel,
        rawSender: msg.sender,
        isOwn,
        time: formatMessageTime(msg.timestamp),
        text: msg.text,
      }
    }),
  )

  function openChat() {
    isOpen.value = true
  }

  function closeChat() {
    isOpen.value = false
  }

  function toggleChat() {
    isOpen.value = !isOpen.value
  }

  function sendMessage(rawText: string) {
    const text = rawText.trim()
    if (!text) return
    void missionStore.sendMessage(text)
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
