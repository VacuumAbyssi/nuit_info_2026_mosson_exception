export type Role = 'explorer' | 'hq'

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected'

export interface TelemetryData {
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

export type ChecklistCategory = 'survival' | 'energy' | 'security'

export interface ChecklistItem {
  id: string
  category: ChecklistCategory
  label: string
  done: boolean
}

export type AlertType = 'heatstroke' | 'snake' | 'storm' | 'sos' | 'battery'

export type AlertSeverity = 'warning' | 'critical'

export interface MissionAlert {
  id: string
  type: AlertType
  severity: AlertSeverity
  message: string
  timestamp: number
  acknowledged: boolean
  lat?: number
  lng?: number
}

export interface ChatMessage {
  id: string
  sender: Role
  text: string
  timestamp: number
}

export type HqOrderAction = 'pause' | 'recall_qrx16' | 'return_base'

export interface HqOrder {
  id: string
  action: HqOrderAction
  message: string
  timestamp: number
}

export type SharedMarkerKind = 'hazard' | 'water' | 'shelter' | 'waypoint'

export interface SharedDestination {
  label: string
  coords: [number, number]
  source: 'search' | 'long-press' | 'hq'
  setBy: Role
  updatedAt: number
}

export interface SharedMapMarker {
  id: string
  kind: SharedMarkerKind
  label: string
  details: string
  coords: [number, number]
  createdBy: Role
  timestamp: number
}

export interface MapSyncState {
  explorerCoords: [number, number] | null
  gpsStatus: 'loading' | 'live' | 'fallback'
  traveledMeters: number
  destination: SharedDestination | null
  destinationUpdatedAt: number
  markers: SharedMapMarker[]
  removedMarkerIds: string[]
  updatedAt: number
}

export interface FullSyncPayload {
  telemetry: TelemetryData | null
  telemetryHistory: TelemetryData[]
  checklist: ChecklistItem[]
  alerts: MissionAlert[]
  messages: ChatMessage[]
  mapState: MapSyncState
}

export interface PersistedMissionState extends FullSyncPayload {
  activeOrder: HqOrder | null
  updatedAt: number
}

export const DEFAULT_CHECKLIST: readonly ChecklistItem[] = [
  {
    id: 'survival-water',
    category: 'survival',
    label: 'Réserve d’eau 6L scellée',
    done: false,
  },
  {
    id: 'survival-rations',
    category: 'survival',
    label: 'Rations énergétiques & électrolytes',
    done: false,
  },
  {
    id: 'energy-visor',
    category: 'energy',
    label: 'Radio P2P & batterie secours 100%',
    done: false,
  },
  {
    id: 'energy-global',
    category: 'energy',
    label: 'Panneau solaire pliable fixé sur sac',
    done: false,
  },
  {
    id: 'security-qrx16',
    category: 'security',
    label: 'Robot mule QrX16 appairé',
    done: false,
  },
  {
    id: 'security-storm-protocol',
    category: 'security',
    label: 'Trousse antivenin & balise thermique',
    done: false,
  },
]

export function createDefaultChecklist(): ChecklistItem[] {
  return DEFAULT_CHECKLIST.map((item) => ({ ...item }))
}

export function createDefaultMapState(): MapSyncState {
  return {
    explorerCoords: null,
    gpsStatus: 'loading',
    traveledMeters: 0,
    destination: null,
    destinationUpdatedAt: 0,
    markers: [],
    removedMarkerIds: [],
    updatedAt: 0,
  }
}
