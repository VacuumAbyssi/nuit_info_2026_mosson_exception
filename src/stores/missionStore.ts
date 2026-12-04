import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { p2pService } from '@/services/p2pService'
import type { ChecklistPayload } from '@/services/p2pService'
import { storageService } from '@/services/storageService'
import { createDefaultChecklist } from '@/types/mission'
import type {
  ChatMessage,
  ChecklistItem,
  ConnectionStatus,
  FullSyncPayload,
  HqOrder,
  HqOrderAction,
  MissionAlert,
  PersistedMissionState,
  Role,
  TelemetryData,
} from '@/types/mission'

export const MAX_TELEMETRY_HISTORY = 60

export type TelemetryInput = Omit<TelemetryData, 'timestamp'> & {
  timestamp?: number
}

export type AlertInput = Omit<MissionAlert, 'id' | 'timestamp' | 'acknowledged'> & {
  id?: string
  timestamp?: number
  acknowledged?: boolean
}

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function mergeAlertsById(current: MissionAlert[], incoming: MissionAlert[]): MissionAlert[] {
  const map = new Map<string, MissionAlert>()

  for (const alert of current) {
    map.set(alert.id, { ...alert })
  }

  for (const alert of incoming) {
    const existing = map.get(alert.id)
    if (existing) {
      map.set(alert.id, {
        ...existing,
        ...alert,
        acknowledged: existing.acknowledged || alert.acknowledged,
      })
    } else {
      map.set(alert.id, { ...alert })
    }
  }

  return Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp)
}

function mergeMessagesById(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const map = new Map<string, ChatMessage>()

  for (const message of current) {
    map.set(message.id, { ...message })
  }

  for (const message of incoming) {
    if (!map.has(message.id)) {
      map.set(message.id, { ...message })
    }
  }

  return Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp)
}

function mergeTelemetryHistory(
  current: TelemetryData[],
  incoming: TelemetryData[],
): TelemetryData[] {
  const map = new Map<number, TelemetryData>()

  for (const point of current) {
    map.set(point.timestamp, { ...point })
  }

  for (const point of incoming) {
    map.set(point.timestamp, { ...point })
  }

  const sorted = Array.from(map.values()).sort((a, b) => a.timestamp - b.timestamp)
  if (sorted.length > MAX_TELEMETRY_HISTORY) {
    return sorted.slice(-MAX_TELEMETRY_HISTORY)
  }
  return sorted
}

export const useMissionStore = defineStore('mission', () => {
  const roomId = ref<string>('')
  const role = ref<Role>('explorer')
  const status = ref<ConnectionStatus>('disconnected')
  const peers = ref<string[]>([])
  const selfId = ref<string>(p2pService.getSelfId())

  const telemetry = ref<TelemetryData | null>(null)
  const telemetryHistory = ref<TelemetryData[]>([])
  const checklist = ref<ChecklistItem[]>(createDefaultChecklist())
  const alerts = ref<MissionAlert[]>([])
  const messages = ref<ChatMessage[]>([])
  const activeOrder = ref<HqOrder | null>(null)

  let connectEpoch = 0

  const isConnected = computed(() => status.value === 'connected')
  const peerCount = computed(() => peers.value.length)
  const unacknowledgedAlerts = computed(() => alerts.value.filter((item) => !item.acknowledged))
  const checklistProgress = computed(() => {
    const total = checklist.value.length
    const done = checklist.value.filter((item) => item.done).length
    const percent = total > 0 ? Math.round((done / total) * 100) : 0
    return { done, total, percent }
  })

  function buildFullSyncPayload(): FullSyncPayload {
    return {
      telemetry: telemetry.value ? { ...telemetry.value } : null,
      telemetryHistory: telemetryHistory.value.map((point) => ({ ...point })),
      checklist: checklist.value.map((item) => ({ ...item })),
      alerts: alerts.value.map((alert) => ({ ...alert })),
      messages: messages.value.map((message) => ({ ...message })),
    }
  }

  function buildPersistedState(): PersistedMissionState {
    return {
      ...buildFullSyncPayload(),
      activeOrder: activeOrder.value ? { ...activeOrder.value } : null,
      updatedAt: Date.now(),
    }
  }

  function persistState(): void {
    if (!roomId.value) return
    storageService.saveMissionState(roomId.value, buildPersistedState())
  }

  function resetMissionState(): void {
    telemetry.value = null
    telemetryHistory.value = []
    checklist.value = createDefaultChecklist()
    alerts.value = []
    messages.value = []
    activeOrder.value = null
  }

  async function hydrateFromStorage(targetRoomId: string, epoch: number): Promise<void> {
    const saved = await storageService.loadMissionState(targetRoomId)
    if (epoch !== connectEpoch) return

    if (!saved) {
      resetMissionState()
      return
    }

    telemetry.value = saved.telemetry ? { ...saved.telemetry } : null
    telemetryHistory.value = saved.telemetryHistory
      .map((point) => ({ ...point }))
      .slice(-MAX_TELEMETRY_HISTORY)
    checklist.value =
      saved.checklist.length > 0
        ? saved.checklist.map((item) => ({ ...item }))
        : createDefaultChecklist()
    alerts.value = mergeAlertsById([], saved.alerts)
    messages.value = mergeMessagesById([], saved.messages)
    activeOrder.value = saved.activeOrder ? { ...saved.activeOrder } : null
  }

  function applyTelemetryPoint(point: TelemetryData): void {
    const copy: TelemetryData = { ...point }
    telemetry.value = copy
    telemetryHistory.value = mergeTelemetryHistory(telemetryHistory.value, [copy])
    persistState()
  }

  function applyChecklistPayload(payload: ChecklistPayload): void {
    if (payload.mode === 'full') {
      checklist.value = payload.items.map((item) => ({ ...item }))
    } else {
      checklist.value = checklist.value.map((item) =>
        item.id === payload.id ? { ...item, done: payload.done } : item,
      )
    }
    persistState()
  }

  function upsertAlert(incoming: MissionAlert): void {
    alerts.value = mergeAlertsById(alerts.value, [incoming])
    persistState()
  }

  function upsertMessage(incoming: ChatMessage): void {
    if (messages.value.some((existing) => existing.id === incoming.id)) {
      return
    }
    messages.value = mergeMessagesById(messages.value, [incoming])
    persistState()
  }

  function applyFullSync(payload: FullSyncPayload): void {
    const incomingHistory = payload.telemetry
      ? [...payload.telemetryHistory, payload.telemetry]
      : payload.telemetryHistory

    const mergedHistory = mergeTelemetryHistory(telemetryHistory.value, incomingHistory)
    telemetryHistory.value = mergedHistory

    const latestHistoryPoint = mergedHistory[mergedHistory.length - 1] ?? null
    const candidates = [telemetry.value, payload.telemetry, latestHistoryPoint].filter(
      (item): item is TelemetryData => item !== null,
    )
    if (candidates.length > 0) {
      const mostRecent = candidates.reduce((latest, current) =>
        current.timestamp >= latest.timestamp ? current : latest,
      )
      telemetry.value = { ...mostRecent }
    }

    if (payload.checklist.length > 0) {
      checklist.value = payload.checklist.map((item) => ({ ...item }))
    }

    alerts.value = mergeAlertsById(alerts.value, payload.alerts)
    messages.value = mergeMessagesById(messages.value, payload.messages)

    persistState()
  }

  async function connect(targetRoomId: string, targetRole: Role): Promise<void> {
    const normalizedRoomId = targetRoomId.trim()
    if (!normalizedRoomId) {
      throw new Error('[missionStore] roomId ne peut pas être vide')
    }

    const epoch = ++connectEpoch

    if (roomId.value) {
      await storageService.flushPendingSaves(roomId.value)
    }

    await p2pService.leaveRoom()
    if (epoch !== connectEpoch) return

    roomId.value = normalizedRoomId
    role.value = targetRole
    peers.value = []

    await hydrateFromStorage(normalizedRoomId, epoch)
    if (epoch !== connectEpoch) return

    status.value = 'connecting'

    await p2pService.joinRoom(normalizedRoomId, {
      onPeerJoin: (peerId) => {
        if (epoch !== connectEpoch) return

        if (!peers.value.includes(peerId)) {
          peers.value = [...peers.value, peerId]
        }
        status.value = 'connected'

        if (role.value === 'explorer') {
          void p2pService.sendFullSync(buildFullSyncPayload(), peerId)
        }
      },
      onPeerLeave: (peerId) => {
        if (epoch !== connectEpoch) return

        peers.value = peers.value.filter((id) => id !== peerId)
        if (peers.value.length === 0 && status.value !== 'disconnected') {
          status.value = 'connecting'
        }
      },
      onTelemetry: (data) => {
        if (epoch !== connectEpoch) return
        applyTelemetryPoint(data)
      },
      onChecklist: (payload) => {
        if (epoch !== connectEpoch) return
        applyChecklistPayload(payload)
      },
      onAlert: (alert) => {
        if (epoch !== connectEpoch) return
        upsertAlert(alert)
      },
      onChat: (message) => {
        if (epoch !== connectEpoch) return
        upsertMessage(message)
      },
      onHqOrder: (order) => {
        if (epoch !== connectEpoch) return
        activeOrder.value = { ...order }
        persistState()
      },
      onFullSync: (payload) => {
        if (epoch !== connectEpoch) return
        applyFullSync(payload)
      },
    })
  }

  async function disconnect(): Promise<void> {
    connectEpoch += 1

    if (roomId.value) {
      await storageService.flushPendingSaves(roomId.value)
    }

    await p2pService.leaveRoom()
    peers.value = []
    status.value = 'disconnected'
  }

  async function publishTelemetry(input: TelemetryInput): Promise<TelemetryData> {
    const point: TelemetryData = {
      ...input,
      timestamp: input.timestamp ?? Date.now(),
    }
    applyTelemetryPoint(point)
    await p2pService.sendTelemetry(point)
    return point
  }

  async function toggleChecklistItem(id: string): Promise<void> {
    const target = checklist.value.find((item) => item.id === id)
    if (!target) return

    const nextDone = !target.done
    const payload: ChecklistPayload = {
      mode: 'toggle',
      id,
      done: nextDone,
    }
    applyChecklistPayload(payload)
    await p2pService.sendChecklist(payload)
  }

  async function syncChecklist(items?: ChecklistItem[]): Promise<void> {
    const nextItems = items ? items.map((item) => ({ ...item })) : checklist.value
    const payload: ChecklistPayload = {
      mode: 'full',
      items: nextItems,
    }
    applyChecklistPayload(payload)
    await p2pService.sendChecklist(payload)
  }

  async function sendAlert(input: AlertInput): Promise<MissionAlert> {
    const alert: MissionAlert = {
      id: input.id ?? generateId('alert'),
      type: input.type,
      severity: input.severity,
      message: input.message,
      timestamp: input.timestamp ?? Date.now(),
      acknowledged: input.acknowledged ?? false,
      ...(input.lat !== undefined ? { lat: input.lat } : {}),
      ...(input.lng !== undefined ? { lng: input.lng } : {}),
    }

    upsertAlert(alert)
    await p2pService.sendAlert(alert)
    return alert
  }

  async function acknowledgeAlert(id: string): Promise<void> {
    const existing = alerts.value.find((item) => item.id === id)
    if (!existing) return

    const updated: MissionAlert = {
      ...existing,
      acknowledged: true,
    }
    upsertAlert(updated)
    await p2pService.sendAlert(updated)
  }

  async function sendMessage(text: string): Promise<ChatMessage | null> {
    const trimmed = text.trim()
    if (!trimmed) return null

    const message: ChatMessage = {
      id: generateId('msg'),
      sender: role.value,
      text: trimmed,
      timestamp: Date.now(),
    }

    upsertMessage(message)
    await p2pService.sendChat(message)
    return message
  }

  async function sendHqOrder(action: HqOrderAction, message: string): Promise<HqOrder> {
    const order: HqOrder = {
      id: generateId('order'),
      action,
      message: message.trim(),
      timestamp: Date.now(),
    }

    activeOrder.value = { ...order }
    persistState()
    await p2pService.sendHqOrder(order)
    return order
  }

  function clearActiveOrder(): void {
    activeOrder.value = null
    persistState()
  }

  async function broadcastFullSync(targetPeerId?: string): Promise<void> {
    await p2pService.sendFullSync(buildFullSyncPayload(), targetPeerId)
  }

  async function clearLocalData(): Promise<void> {
    if (roomId.value) {
      await storageService.clearMissionState(roomId.value)
    }
    resetMissionState()
  }

  return {
    // State
    roomId,
    role,
    status,
    peers,
    selfId,
    telemetry,
    telemetryHistory,
    checklist,
    alerts,
    messages,
    activeOrder,

    // Getters
    isConnected,
    peerCount,
    unacknowledgedAlerts,
    checklistProgress,

    // Lifecycle actions
    connect,
    disconnect,
    clearLocalData,

    // Domain actions
    publishTelemetry,
    toggleChecklistItem,
    syncChecklist,
    sendAlert,
    acknowledgeAlert,
    sendMessage,
    sendHqOrder,
    clearActiveOrder,
    broadcastFullSync,
  }
})
