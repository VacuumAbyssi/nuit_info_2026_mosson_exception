import { joinRoom as trysteroJoinRoom, selfId } from 'trystero'
import type { MessageAction, PeerTarget, Room } from 'trystero'
import type {
  ChatMessage,
  ChecklistItem,
  FullSyncPayload,
  HqOrder,
  MapSyncState,
  MissionAlert,
  SharedDestination,
  SharedMapMarker,
  TelemetryData,
} from '@/types/mission'

export const P2P_APP_ID = 'namib-link-p2p-v1'

export type ChecklistPayload =
  | { mode: 'full'; items: ChecklistItem[] }
  | { mode: 'toggle'; id: string; done: boolean }

export interface P2pEventHandlers {
  onPeerJoin?: (peerId: string) => void
  onPeerLeave?: (peerId: string) => void
  onTelemetry?: (data: TelemetryData, peerId: string) => void
  onChecklist?: (payload: ChecklistPayload, peerId: string) => void
  onAlert?: (alert: MissionAlert, peerId: string) => void
  onChat?: (message: ChatMessage, peerId: string) => void
  onHqOrder?: (order: HqOrder, peerId: string) => void
  onMapState?: (state: MapSyncState, peerId: string) => void
  onFullSync?: (payload: FullSyncPayload, peerId: string) => void
}

/**
 * Payloads JSON stricts conformes au type `JsonValue` / `DataPayload` de Trystero :
 * - `type` (et non `interface`) pour satisfaire l'index signature JSON de TypeScript
 * - aucune propriété optionnelle (`undefined` interdit en JSON), remplacée par `null`
 */
type TelemetryWirePayload = {
  lat: number
  lng: number
  heartRate: number
  vigilance: number
  speed: number
  visorBattery: number
  waterLevel: number
  foodLevel: number
  globalBattery: number
  timestamp: number
}

type ChecklistItemWire = {
  id: string
  category: ChecklistItem['category']
  label: string
  done: boolean
}

type ChecklistWirePayload =
  | { mode: 'full'; items: ChecklistItemWire[] }
  | { mode: 'toggle'; id: string; done: boolean }

type MissionAlertWirePayload = {
  id: string
  type: MissionAlert['type']
  severity: MissionAlert['severity']
  message: string
  timestamp: number
  acknowledged: boolean
  lat: number | null
  lng: number | null
}

type ChatMessageWirePayload = {
  id: string
  sender: ChatMessage['sender']
  text: string
  timestamp: number
}

type HqOrderWirePayload = {
  id: string
  action: HqOrder['action']
  message: string
  timestamp: number
}

type CoordsWire = {
  lat: number
  lng: number
}

type SharedDestinationWire = {
  label: string
  lat: number
  lng: number
  source: SharedDestination['source']
  setBy: SharedDestination['setBy']
  updatedAt: number
}

type SharedMapMarkerWire = {
  id: string
  kind: SharedMapMarker['kind']
  label: string
  details: string
  lat: number
  lng: number
  createdBy: SharedMapMarker['createdBy']
  timestamp: number
}

type MapSyncWirePayload = {
  explorerCoords: CoordsWire | null
  gpsStatus: MapSyncState['gpsStatus']
  traveledMeters: number
  destination: SharedDestinationWire | null
  destinationUpdatedAt: number
  markers: SharedMapMarkerWire[]
  removedMarkerIds: string[]
  updatedAt: number
}

type FullSyncWirePayload = {
  telemetry: TelemetryWirePayload | null
  telemetryHistory: TelemetryWirePayload[]
  checklist: ChecklistItemWire[]
  alerts: MissionAlertWirePayload[]
  messages: ChatMessageWirePayload[]
  mapState: MapSyncWirePayload
}

interface RoomChannels {
  telemetry: MessageAction<TelemetryWirePayload>
  checklist: MessageAction<ChecklistWirePayload>
  alert: MessageAction<MissionAlertWirePayload>
  chat: MessageAction<ChatMessageWirePayload>
  hqOrder: MessageAction<HqOrderWirePayload>
  mapState: MessageAction<MapSyncWirePayload>
  fullSync: MessageAction<FullSyncWirePayload>
}

const DEFAULT_STUN_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
]

function buildIceServers(): RTCIceServer[] {
  const customUrl = import.meta.env.VITE_TURN_URL
  const customUsername = import.meta.env.VITE_TURN_USERNAME
  const customCredential = import.meta.env.VITE_TURN_CREDENTIAL

  if (typeof customUrl === 'string' && customUrl.trim().length > 0) {
    const customServer: RTCIceServer = {
      urls: customUrl
        .split(',')
        .map((url) => url.trim())
        .filter((url) => url.length > 0),
      ...(typeof customUsername === 'string' && customUsername ? { username: customUsername } : {}),
      ...(typeof customCredential === 'string' && customCredential
        ? { credential: customCredential }
        : {}),
    }
    return [...DEFAULT_STUN_SERVERS, customServer]
  }

  return DEFAULT_STUN_SERVERS
}

let activeEpoch = 0
let currentRoom: Room | null = null
let currentRoomId: string | null = null
let channels: RoomChannels | null = null
let currentHandlers: P2pEventHandlers = {}

function toTelemetryWire(data: TelemetryData): TelemetryWirePayload {
  return {
    lat: data.lat,
    lng: data.lng,
    heartRate: data.heartRate,
    vigilance: data.vigilance,
    speed: data.speed,
    visorBattery: data.visorBattery,
    waterLevel: data.waterLevel,
    foodLevel: data.foodLevel,
    globalBattery: data.globalBattery,
    timestamp: data.timestamp,
  }
}

function fromTelemetryWire(wire: TelemetryWirePayload): TelemetryData {
  return {
    lat: wire.lat,
    lng: wire.lng,
    heartRate: wire.heartRate,
    vigilance: wire.vigilance,
    speed: wire.speed,
    visorBattery: wire.visorBattery,
    waterLevel: wire.waterLevel,
    foodLevel: wire.foodLevel,
    globalBattery: wire.globalBattery,
    timestamp: wire.timestamp,
  }
}

function toChecklistItemWire(item: ChecklistItem): ChecklistItemWire {
  return {
    id: item.id,
    category: item.category,
    label: item.label,
    done: item.done,
  }
}

function fromChecklistItemWire(wire: ChecklistItemWire): ChecklistItem {
  return {
    id: wire.id,
    category: wire.category,
    label: wire.label,
    done: wire.done,
  }
}

function toChecklistWire(payload: ChecklistPayload): ChecklistWirePayload {
  if (payload.mode === 'toggle') {
    return {
      mode: 'toggle',
      id: payload.id,
      done: payload.done,
    }
  }

  return {
    mode: 'full',
    items: payload.items.map(toChecklistItemWire),
  }
}

function fromChecklistWire(wire: ChecklistWirePayload): ChecklistPayload {
  if (wire.mode === 'toggle') {
    return {
      mode: 'toggle',
      id: wire.id,
      done: wire.done,
    }
  }

  return {
    mode: 'full',
    items: wire.items.map(fromChecklistItemWire),
  }
}

function toAlertWire(alert: MissionAlert): MissionAlertWirePayload {
  return {
    id: alert.id,
    type: alert.type,
    severity: alert.severity,
    message: alert.message,
    timestamp: alert.timestamp,
    acknowledged: alert.acknowledged,
    lat: alert.lat ?? null,
    lng: alert.lng ?? null,
  }
}

function fromAlertWire(wire: MissionAlertWirePayload): MissionAlert {
  const alert: MissionAlert = {
    id: wire.id,
    type: wire.type,
    severity: wire.severity,
    message: wire.message,
    timestamp: wire.timestamp,
    acknowledged: wire.acknowledged,
  }

  if (wire.lat !== null) {
    alert.lat = wire.lat
  }
  if (wire.lng !== null) {
    alert.lng = wire.lng
  }

  return alert
}

function toChatWire(message: ChatMessage): ChatMessageWirePayload {
  return {
    id: message.id,
    sender: message.sender,
    text: message.text,
    timestamp: message.timestamp,
  }
}

function fromChatWire(wire: ChatMessageWirePayload): ChatMessage {
  return {
    id: wire.id,
    sender: wire.sender,
    text: wire.text,
    timestamp: wire.timestamp,
  }
}

function toHqOrderWire(order: HqOrder): HqOrderWirePayload {
  return {
    id: order.id,
    action: order.action,
    message: order.message,
    timestamp: order.timestamp,
  }
}

function fromHqOrderWire(wire: HqOrderWirePayload): HqOrder {
  return {
    id: wire.id,
    action: wire.action,
    message: wire.message,
    timestamp: wire.timestamp,
  }
}

function toDestinationWire(dest: SharedDestination): SharedDestinationWire {
  return {
    label: dest.label,
    lat: dest.coords[0],
    lng: dest.coords[1],
    source: dest.source,
    setBy: dest.setBy,
    updatedAt: dest.updatedAt,
  }
}

function fromDestinationWire(wire: SharedDestinationWire): SharedDestination {
  return {
    label: wire.label,
    coords: [wire.lat, wire.lng],
    source: wire.source,
    setBy: wire.setBy,
    updatedAt: wire.updatedAt,
  }
}

function toMarkerWire(marker: SharedMapMarker): SharedMapMarkerWire {
  return {
    id: marker.id,
    kind: marker.kind,
    label: marker.label,
    details: marker.details,
    lat: marker.coords[0],
    lng: marker.coords[1],
    createdBy: marker.createdBy,
    timestamp: marker.timestamp,
  }
}

function fromMarkerWire(wire: SharedMapMarkerWire): SharedMapMarker {
  return {
    id: wire.id,
    kind: wire.kind,
    label: wire.label,
    details: wire.details,
    coords: [wire.lat, wire.lng],
    createdBy: wire.createdBy,
    timestamp: wire.timestamp,
  }
}

function toMapStateWire(state: MapSyncState): MapSyncWirePayload {
  return {
    explorerCoords: state.explorerCoords
      ? { lat: state.explorerCoords[0], lng: state.explorerCoords[1] }
      : null,
    gpsStatus: state.gpsStatus,
    traveledMeters: state.traveledMeters,
    destination: state.destination ? toDestinationWire(state.destination) : null,
    destinationUpdatedAt: state.destinationUpdatedAt,
    markers: state.markers.map(toMarkerWire),
    removedMarkerIds: [...state.removedMarkerIds],
    updatedAt: state.updatedAt,
  }
}

function fromMapStateWire(wire: MapSyncWirePayload): MapSyncState {
  return {
    explorerCoords: wire.explorerCoords
      ? [wire.explorerCoords.lat, wire.explorerCoords.lng]
      : null,
    gpsStatus: wire.gpsStatus,
    traveledMeters: wire.traveledMeters,
    destination: wire.destination ? fromDestinationWire(wire.destination) : null,
    destinationUpdatedAt: wire.destinationUpdatedAt,
    markers: wire.markers.map(fromMarkerWire),
    removedMarkerIds: [...wire.removedMarkerIds],
    updatedAt: wire.updatedAt,
  }
}

function toFullSyncWire(payload: FullSyncPayload): FullSyncWirePayload {
  return {
    telemetry: payload.telemetry ? toTelemetryWire(payload.telemetry) : null,
    telemetryHistory: payload.telemetryHistory.map(toTelemetryWire),
    checklist: payload.checklist.map(toChecklistItemWire),
    alerts: payload.alerts.map(toAlertWire),
    messages: payload.messages.map(toChatWire),
    mapState: toMapStateWire(payload.mapState),
  }
}

function fromFullSyncWire(wire: FullSyncWirePayload): FullSyncPayload {
  return {
    telemetry: wire.telemetry ? fromTelemetryWire(wire.telemetry) : null,
    telemetryHistory: wire.telemetryHistory.map(fromTelemetryWire),
    checklist: wire.checklist.map(fromChecklistItemWire),
    alerts: wire.alerts.map(fromAlertWire),
    messages: wire.messages.map(fromChatWire),
    mapState: fromMapStateWire(wire.mapState),
  }
}

function detachRoomListeners(room: Room | null, roomChannels: RoomChannels | null): void {
  if (roomChannels) {
    const actionList = [
      roomChannels.telemetry,
      roomChannels.checklist,
      roomChannels.alert,
      roomChannels.chat,
      roomChannels.hqOrder,
      roomChannels.mapState,
      roomChannels.fullSync,
    ]
    for (const action of actionList) {
      action.onMessage = null
      action.onReceive = null
      action.onReceiveProgress = null
    }
  }

  if (room) {
    room.onPeerJoin = null
    room.onPeerLeave = null
  }
}

function detachCurrentRoom(): Room | null {
  const previousRoom = currentRoom
  const previousChannels = channels

  currentRoom = null
  currentRoomId = null
  channels = null
  currentHandlers = {}

  detachRoomListeners(previousRoom, previousChannels)
  return previousRoom
}

function buildSendOptions(targetPeerId?: PeerTarget): { target: PeerTarget } | undefined {
  return targetPeerId ? { target: targetPeerId } : undefined
}

export async function leaveRoom(): Promise<void> {
  activeEpoch += 1
  const previousRoom = detachCurrentRoom()

  if (!previousRoom) {
    return
  }

  try {
    await previousRoom.leave()
  } catch (error: unknown) {
    console.error('[p2pService] Erreur lors de la fermeture de la room :', error)
  }
}

export async function joinRoom(roomId: string, handlers: P2pEventHandlers = {}): Promise<void> {
  const normalizedRoomId = roomId.trim()
  if (!normalizedRoomId) {
    throw new Error('[p2pService] roomId ne peut pas être vide')
  }

  const epoch = ++activeEpoch
  const previousRoom = detachCurrentRoom()

  if (previousRoom) {
    try {
      await previousRoom.leave()
    } catch (error: unknown) {
      console.error('[p2pService] Erreur lors du nettoyage de la room précédente :', error)
    }
  }

  if (epoch !== activeEpoch) {
    return
  }

  const room = trysteroJoinRoom(
    {
      appId: P2P_APP_ID,
      rtcConfig: {
        iceServers: buildIceServers(),
      },
    },
    normalizedRoomId,
  )

  const telemetry = room.makeAction<TelemetryWirePayload>('telemetry', {
    onMessage: (data, { peerId }) => {
      if (epoch !== activeEpoch) return
      currentHandlers.onTelemetry?.(fromTelemetryWire(data), peerId)
    },
  })

  const checklist = room.makeAction<ChecklistWirePayload>('checklist', {
    onMessage: (data, { peerId }) => {
      if (epoch !== activeEpoch) return
      currentHandlers.onChecklist?.(fromChecklistWire(data), peerId)
    },
  })

  const alert = room.makeAction<MissionAlertWirePayload>('alert', {
    onMessage: (data, { peerId }) => {
      if (epoch !== activeEpoch) return
      currentHandlers.onAlert?.(fromAlertWire(data), peerId)
    },
  })

  const chat = room.makeAction<ChatMessageWirePayload>('chat', {
    onMessage: (data, { peerId }) => {
      if (epoch !== activeEpoch) return
      currentHandlers.onChat?.(fromChatWire(data), peerId)
    },
  })

  const hqOrder = room.makeAction<HqOrderWirePayload>('hqOrder', {
    onMessage: (data, { peerId }) => {
      if (epoch !== activeEpoch) return
      currentHandlers.onHqOrder?.(fromHqOrderWire(data), peerId)
    },
  })

  const mapState = room.makeAction<MapSyncWirePayload>('mapState', {
    onMessage: (data, { peerId }) => {
      if (epoch !== activeEpoch) return
      currentHandlers.onMapState?.(fromMapStateWire(data), peerId)
    },
  })

  const fullSync = room.makeAction<FullSyncWirePayload>('fullSync', {
    onMessage: (data, { peerId }) => {
      if (epoch !== activeEpoch) return
      currentHandlers.onFullSync?.(fromFullSyncWire(data), peerId)
    },
  })

  currentRoom = room
  currentRoomId = normalizedRoomId
  channels = { telemetry, checklist, alert, chat, hqOrder, mapState, fullSync }
  currentHandlers = { ...handlers }

  room.onPeerJoin = (peerId: string) => {
    if (epoch !== activeEpoch) return
    currentHandlers.onPeerJoin?.(peerId)
  }

  room.onPeerLeave = (peerId: string) => {
    if (epoch !== activeEpoch) return
    currentHandlers.onPeerLeave?.(peerId)
  }
}

export async function sendTelemetry(data: TelemetryData, targetPeerId?: string): Promise<void> {
  if (!channels) return

  try {
    await channels.telemetry.send(toTelemetryWire(data), buildSendOptions(targetPeerId))
  } catch (error: unknown) {
    console.warn('[p2pService] Échec envoi telemetry :', error)
  }
}

export async function sendChecklist(
  payload: ChecklistPayload,
  targetPeerId?: string,
): Promise<void> {
  if (!channels) return

  try {
    await channels.checklist.send(toChecklistWire(payload), buildSendOptions(targetPeerId))
  } catch (error: unknown) {
    console.warn('[p2pService] Échec envoi checklist :', error)
  }
}

export async function sendAlert(alert: MissionAlert, targetPeerId?: string): Promise<void> {
  if (!channels) return

  try {
    await channels.alert.send(toAlertWire(alert), buildSendOptions(targetPeerId))
  } catch (error: unknown) {
    console.warn('[p2pService] Échec envoi alert :', error)
  }
}

export async function sendChat(message: ChatMessage, targetPeerId?: string): Promise<void> {
  if (!channels) return

  try {
    await channels.chat.send(toChatWire(message), buildSendOptions(targetPeerId))
  } catch (error: unknown) {
    console.warn('[p2pService] Échec envoi chat :', error)
  }
}

export async function sendHqOrder(order: HqOrder, targetPeerId?: string): Promise<void> {
  if (!channels) return

  try {
    await channels.hqOrder.send(toHqOrderWire(order), buildSendOptions(targetPeerId))
  } catch (error: unknown) {
    console.warn('[p2pService] Échec envoi hqOrder :', error)
  }
}

export async function sendMapState(state: MapSyncState, targetPeerId?: string): Promise<void> {
  if (!channels) return

  try {
    await channels.mapState.send(toMapStateWire(state), buildSendOptions(targetPeerId))
  } catch (error: unknown) {
    console.warn('[p2pService] Échec envoi mapState :', error)
  }
}

export async function sendFullSync(
  payload: FullSyncPayload,
  targetPeerId?: string,
): Promise<void> {
  if (!channels) return

  try {
    await channels.fullSync.send(toFullSyncWire(payload), buildSendOptions(targetPeerId))
  } catch (error: unknown) {
    console.warn('[p2pService] Échec envoi fullSync :', error)
  }
}

export function getPeers(): string[] {
  if (!currentRoom) return []
  return Object.keys(currentRoom.getPeers())
}

export function getCurrentRoomId(): string | null {
  return currentRoomId
}

export function getSelfId(): string {
  return selfId
}

export function isRoomActive(): boolean {
  return currentRoom !== null
}

export const p2pService = {
  appId: P2P_APP_ID,
  joinRoom,
  leaveRoom,
  sendTelemetry,
  sendChecklist,
  sendAlert,
  sendChat,
  sendHqOrder,
  sendMapState,
  sendFullSync,
  getPeers,
  getCurrentRoomId,
  getSelfId,
  isRoomActive,
}
