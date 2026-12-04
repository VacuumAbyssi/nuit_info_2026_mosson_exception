import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { p2pService } from '@/services/p2pService'
import type { ChecklistPayload } from '@/services/p2pService'
import { storageService } from '@/services/storageService'
import { createDefaultChecklist, createDefaultMapState } from '@/types/mission'
import type {
  ChatMessage,
  ChecklistItem,
  ConnectionStatus,
  FullSyncPayload,
  HqOrder,
  HqOrderAction,
  MapSyncState,
  MissionAlert,
  PersistedMissionState,
  Role,
  SharedDestination,
  SharedMapMarker,
  TelemetryData,
} from '@/types/mission'

export const MAX_TELEMETRY_HISTORY = 60
export const DEFAULT_ROOM_ID = 'NAMIB-42'
const LAST_ROOM_STORAGE_KEY = 'namib-link:last-room'

export type TelemetryInput = Omit<TelemetryData, 'timestamp'> & {
  timestamp?: number
}

export type AlertInput = Omit<MissionAlert, 'id' | 'timestamp' | 'acknowledged'> & {
  id?: string
  timestamp?: number
  acknowledged?: boolean
}

export type SharedDestinationInput = Omit<SharedDestination, 'setBy' | 'updatedAt'>

export type SharedMarkerInput = Omit<SharedMapMarker, 'id' | 'createdBy' | 'timestamp'>

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function readStoredRoomId(): string {
  if (typeof sessionStorage === 'undefined') return ''
  try {
    return sessionStorage.getItem(LAST_ROOM_STORAGE_KEY)?.trim() ?? ''
  } catch {
    return ''
  }
}

function writeStoredRoomId(value: string): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(LAST_ROOM_STORAGE_KEY, value)
  } catch {
    // Ignore storage quota / private mode restrictions
  }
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

function cloneMapState(state: MapSyncState): MapSyncState {
  return {
    explorerCoords: state.explorerCoords ? [...state.explorerCoords] : null,
    gpsStatus: state.gpsStatus,
    traveledMeters: state.traveledMeters,
    destination: state.destination
      ? {
          ...state.destination,
          coords: [...state.destination.coords],
        }
      : null,
    destinationUpdatedAt: state.destinationUpdatedAt,
    markers: state.markers.map((marker) => ({
      ...marker,
      coords: [...marker.coords],
    })),
    removedMarkerIds: [...state.removedMarkerIds],
    updatedAt: state.updatedAt,
  }
}

function mergeMapStates(current: MapSyncState, incoming: MapSyncState): MapSyncState {
  const removedSet = new Set<string>([...current.removedMarkerIds, ...incoming.removedMarkerIds])

  const markerMap = new Map<string, SharedMapMarker>()
  for (const marker of current.markers) {
    if (!removedSet.has(marker.id)) {
      markerMap.set(marker.id, { ...marker, coords: [...marker.coords] })
    }
  }
  for (const marker of incoming.markers) {
    if (!removedSet.has(marker.id) && !markerMap.has(marker.id)) {
      markerMap.set(marker.id, { ...marker, coords: [...marker.coords] })
    }
  }
  const mergedMarkers = Array.from(markerMap.values()).sort((a, b) => a.timestamp - b.timestamp)

  const useIncomingDestination = incoming.destinationUpdatedAt > current.destinationUpdatedAt
  const destination = useIncomingDestination
    ? incoming.destination
      ? { ...incoming.destination, coords: [...incoming.destination.coords] as [number, number] }
      : null
    : current.destination
      ? { ...current.destination, coords: [...current.destination.coords] as [number, number] }
      : null
  const destinationUpdatedAt = Math.max(current.destinationUpdatedAt, incoming.destinationUpdatedAt)

  const useIncomingPosition =
    incoming.explorerCoords !== null &&
    (current.explorerCoords === null || incoming.updatedAt >= current.updatedAt)

  return {
    explorerCoords: useIncomingPosition
      ? ([...incoming.explorerCoords!] as [number, number])
      : current.explorerCoords
        ? ([...current.explorerCoords] as [number, number])
        : null,
    gpsStatus: useIncomingPosition ? incoming.gpsStatus : current.gpsStatus,
    traveledMeters: useIncomingPosition ? incoming.traveledMeters : current.traveledMeters,
    destination,
    destinationUpdatedAt,
    markers: mergedMarkers,
    removedMarkerIds: Array.from(removedSet),
    updatedAt: Math.max(current.updatedAt, incoming.updatedAt),
  }
}

export const useMissionStore = defineStore('mission', () => {
  const roomId = ref<string>(readStoredRoomId())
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
  const mapState = ref<MapSyncState>(createDefaultMapState())

  let connectEpoch = 0
  let inFlightKey: string | null = null
  let inFlightPromise: Promise<void> | null = null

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
      mapState: cloneMapState(mapState.value),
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
    mapState.value = createDefaultMapState()
  }

  async function hydrateFromStorage(targetRoomId: string, epoch: number): Promise<void> {
    const saved = await storageService.loadMissionState(targetRoomId)
    if (epoch !== connectEpoch) return

    if (!saved) {
      resetMissionState()
      return
    }

    telemetry.value = saved.telemetry ? { ...saved.telemetry } : null
    const savedHistory = Array.isArray(saved.telemetryHistory) ? saved.telemetryHistory : []
    telemetryHistory.value = savedHistory
      .map((point) => ({ ...point }))
      .slice(-MAX_TELEMETRY_HISTORY)
    const savedChecklist = Array.isArray(saved.checklist) ? saved.checklist : []
    checklist.value =
      savedChecklist.length > 0
        ? savedChecklist.map((item) => ({ ...item }))
        : createDefaultChecklist()
    const savedAlerts = Array.isArray(saved.alerts) ? saved.alerts : []
    const savedMessages = Array.isArray(saved.messages) ? saved.messages : []
    alerts.value = mergeAlertsById([], savedAlerts)
    messages.value = mergeMessagesById([], savedMessages)
    activeOrder.value = saved.activeOrder ? { ...saved.activeOrder } : null
    mapState.value = saved.mapState
      ? mergeMapStates(createDefaultMapState(), saved.mapState)
      : createDefaultMapState()
  }

  function applyTelemetryPoint(point: TelemetryData): void {
    const copy: TelemetryData = { ...point }
    telemetry.value = copy
    telemetryHistory.value = mergeTelemetryHistory(telemetryHistory.value, [copy])
    if (mapState.value.explorerCoords === null || copy.timestamp >= mapState.value.updatedAt) {
      mapState.value = {
        ...mapState.value,
        explorerCoords: [copy.lat, copy.lng],
        updatedAt: Math.max(mapState.value.updatedAt, copy.timestamp),
      }
    }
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

  function applyIncomingMapState(incoming: MapSyncState): void {
    mapState.value = mergeMapStates(mapState.value, incoming)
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

    if (payload.mapState) {
      mapState.value = mergeMapStates(mapState.value, payload.mapState)
    }

    persistState()
  }

  async function connect(targetRoomId: string, targetRole: Role): Promise<void> {
    const normalizedRoomId = targetRoomId.trim().toUpperCase()
    if (!normalizedRoomId) {
      throw new Error('[missionStore] roomId ne peut pas être vide')
    }

    const requestKey = `${targetRole}:${normalizedRoomId}`
    const epoch = ++connectEpoch
    inFlightKey = requestKey

    const runConnect = async () => {
      if (roomId.value) {
        await storageService.flushPendingSaves(roomId.value)
      }

      await p2pService.leaveRoom()
      if (epoch !== connectEpoch) return

      roomId.value = normalizedRoomId
      role.value = targetRole
      peers.value = []
      writeStoredRoomId(normalizedRoomId)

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
          } else {
            if (
              mapState.value.destination !== null ||
              mapState.value.markers.length > 0 ||
              mapState.value.destinationUpdatedAt > 0
            ) {
              void p2pService.sendMapState(cloneMapState(mapState.value), peerId)
            }
            for (const msg of messages.value) {
              void p2pService.sendChat({ ...msg }, peerId)
            }
            for (const alert of alerts.value) {
              void p2pService.sendAlert({ ...alert }, peerId)
            }
            if (activeOrder.value) {
              void p2pService.sendHqOrder({ ...activeOrder.value }, peerId)
            }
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
        onMapState: (incoming) => {
          if (epoch !== connectEpoch) return
          applyIncomingMapState(incoming)
        },
        onFullSync: (payload) => {
          if (epoch !== connectEpoch) return
          applyFullSync(payload)
        },
      })
    }

    const promise = runConnect().finally(() => {
      if (inFlightPromise === promise) {
        inFlightPromise = null
        inFlightKey = null
      }
    })
    inFlightPromise = promise
    await promise
  }

  async function ensureConnected(targetRole: Role, preferredRoomId?: string): Promise<void> {
    const targetRoom = (
      preferredRoomId?.trim() ||
      roomId.value ||
      readStoredRoomId() ||
      DEFAULT_ROOM_ID
    ).toUpperCase()

    const requestKey = `${targetRole}:${targetRoom}`
    if (inFlightPromise && inFlightKey === requestKey) {
      await inFlightPromise
      return
    }

    if (
      status.value !== 'disconnected' &&
      role.value === targetRole &&
      roomId.value === targetRoom
    ) {
      return
    }

    await connect(targetRoom, targetRole)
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

  async function syncExplorerPosition(
    coords: [number, number],
    gpsStatus: 'loading' | 'live' | 'fallback',
    traveledMeters: number,
  ): Promise<void> {
    const now = Date.now()
    const next: MapSyncState = {
      ...cloneMapState(mapState.value),
      explorerCoords: [coords[0], coords[1]],
      gpsStatus,
      traveledMeters,
      updatedAt: now,
    }
    mapState.value = next
    persistState()
    await p2pService.sendMapState(next)
  }

  async function setSharedDestination(input: SharedDestinationInput): Promise<SharedDestination> {
    const now = Date.now()
    const destination: SharedDestination = {
      label: input.label,
      coords: [input.coords[0], input.coords[1]],
      source: input.source,
      setBy: role.value,
      updatedAt: now,
    }

    const next: MapSyncState = {
      ...cloneMapState(mapState.value),
      destination,
      destinationUpdatedAt: now,
      updatedAt: Math.max(mapState.value.updatedAt, now),
    }

    mapState.value = next
    persistState()
    await p2pService.sendMapState(next)
    return destination
  }

  async function clearSharedDestination(): Promise<void> {
    const now = Date.now()
    const next: MapSyncState = {
      ...cloneMapState(mapState.value),
      destination: null,
      destinationUpdatedAt: now,
      updatedAt: Math.max(mapState.value.updatedAt, now),
    }

    mapState.value = next
    persistState()
    await p2pService.sendMapState(next)
  }

  async function addSharedMarker(input: SharedMarkerInput): Promise<SharedMapMarker> {
    const now = Date.now()
    const marker: SharedMapMarker = {
      id: generateId('pin'),
      kind: input.kind,
      label: input.label.trim() || 'Repère tactique',
      details: input.details.trim(),
      coords: [input.coords[0], input.coords[1]],
      createdBy: role.value,
      timestamp: now,
    }

    const next = cloneMapState(mapState.value)
    next.markers = [...next.markers, marker]
    next.updatedAt = Math.max(next.updatedAt, now)

    mapState.value = next
    persistState()
    await p2pService.sendMapState(next)
    return marker
  }

  async function removeSharedMarker(id: string): Promise<void> {
    const now = Date.now()
    const next = cloneMapState(mapState.value)
    next.markers = next.markers.filter((marker) => marker.id !== id)
    if (!next.removedMarkerIds.includes(id)) {
      next.removedMarkerIds = [...next.removedMarkerIds, id]
    }
    next.updatedAt = Math.max(next.updatedAt, now)

    mapState.value = next
    persistState()
    await p2pService.sendMapState(next)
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
    mapState,

    // Getters
    isConnected,
    peerCount,
    unacknowledgedAlerts,
    checklistProgress,

    // Lifecycle actions
    connect,
    ensureConnected,
    disconnect,
    clearLocalData,

    // Domain actions
    publishTelemetry,
    syncExplorerPosition,
    setSharedDestination,
    clearSharedDestination,
    addSharedMarker,
    removeSharedMarker,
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
