# Spécification Couche P2P & Local-First

## 1. Architecture des fichiers
- `src/types/mission.ts` : Interfaces TypeScript partagées.
- `src/services/storageService.ts` : Persistance IndexedDB (`idb-keyval`) par `roomId` avec debounce (300 ms).
- `src/services/p2pService.ts` : Wrapper `trystero/mqtt` (`appId: 'namib-link-p2p-v1'`).
- `src/stores/missionStore.ts` : Store Pinia exposant l'état réactif et les actions métiers.
- `src/views/P2pDebugView.vue` : Vue temporaire de test multi-onglets.

## 2. Contrat de données (`src/types/mission.ts`)
- `Role`: `'explorer' | 'hq'`
- `ConnectionStatus`: `'disconnected' | 'connecting' | 'connected'`
- `TelemetryData`: `{ lat: number; lng: number; heartRate: number; vigilance: number; speed: number; visorBattery: number; waterLevel: number; foodLevel: number; globalBattery: number; timestamp: number }`
- `ChecklistItem`: `{ id: string; category: 'survival' | 'energy' | 'security'; label: string; done: boolean }`
- `MissionAlert`: `{ id: string; type: 'heatstroke' | 'snake' | 'storm' | 'sos' | 'battery'; severity: 'warning' | 'critical'; message: string; timestamp: number; acknowledged: boolean; lat?: number; lng?: number }`
- `ChatMessage`: `{ id: string; sender: Role; text: string; timestamp: number }`
- `HqOrder`: `{ id: string; action: 'pause' | 'recall_qrx16' | 'return_base'; message: string; timestamp: number }`
- `FullSyncPayload`: `{ telemetry: TelemetryData | null; telemetryHistory: TelemetryData[]; checklist: ChecklistItem[]; alerts: MissionAlert[]; messages: ChatMessage[] }`

## 3. Canaux WebRTC (`makeAction`)
1. `telemetry` : Explorateur -> QG (historique glissant conservé à 60 points max).
2. `checklist` : Explorateur -> QG (tableau complet ou toggle par ID).
3. `alert` : Bidirectionnel (déduplication par `id`).
4. `chat` : Bidirectionnel (déduplication par `id`).
5. `hqOrder` : QG -> Explorateur (stocké dans `activeOrder` côté Explorateur).
6. `fullSync` : Explorateur -> Nouveau pair sur `onPeerJoin` (rattrapage complet après connexion/reconnexion).

## 4. Cycle de vie
- `connect(roomId, role)` : charge l'état local IndexedDB pour `roomId`, puis rejoint la room Trystero.
- `onPeerJoin(peerId)` : ajoute `peerId` à `peers`, passe en `connected`. Si `role === 'explorer'`, envoie `fullSync` ciblé à `peerId`.
- `onPeerLeave(peerId)` : retire `peerId`. Si `peers.length === 0`, passe en `connecting` (l'app continue de fonctionner localement).
- `disconnect()` : quitte proprement la room Trystero sans effacer IndexedDB.
