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

export interface FullSyncPayload {
  telemetry: TelemetryData | null
  telemetryHistory: TelemetryData[]
  checklist: ChecklistItem[]
  alerts: MissionAlert[]
  messages: ChatMessage[]
}

export interface PersistedMissionState extends FullSyncPayload {
  activeOrder: HqOrder | null
  updatedAt: number
}

export const DEFAULT_CHECKLIST: readonly ChecklistItem[] = [
  {
    id: 'survival-water',
    category: 'survival',
    label: 'Réserve d’eau vérifiée (≥ 4 L)',
    done: false,
  },
  {
    id: 'survival-rations',
    category: 'survival',
    label: 'Rations de survie et kit anti-venin complets',
    done: false,
  },
  {
    id: 'energy-visor',
    category: 'energy',
    label: 'Batterie visière et capteurs biométriques chargés',
    done: false,
  },
  {
    id: 'energy-global',
    category: 'energy',
    label: 'Batterie globale et panneaux solaires opérationnels',
    done: false,
  },
  {
    id: 'security-qrx16',
    category: 'security',
    label: 'Liaison QRX-16 et balise GPS calibrées',
    done: false,
  },
  {
    id: 'security-storm-protocol',
    category: 'security',
    label: 'Protocole tempête de sable et point de repli validés',
    done: false,
  },
]

export function createDefaultChecklist(): ChecklistItem[] {
  return DEFAULT_CHECKLIST.map((item) => ({ ...item }))
}
