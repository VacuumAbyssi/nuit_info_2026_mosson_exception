# Spécification Couche P2P & Local-First

## 1. Architecture des fichiers
- `src/types/mission.ts` : Interfaces TypeScript partagées (télémétrie, check-list, alertes, chat, ordres QG, synchronisation cartographique `MapSyncState`).
- `src/services/storageService.ts` : Persistance IndexedDB (`idb-keyval`) par `roomId` avec debounce (300 ms) et sérialisation anti-Proxy Vue.
- `src/services/p2pService.ts` : Wrapper `@trystero-p2p/mqtt` (`appId: 'namib-link-p2p-v1'`, STUN par défaut + TURN optionnel via `VITE_TURN_*`).
- `src/stores/missionStore.ts` : Store Pinia exposant l’état réactif, la fusion CRDT/déduplication par ID et les actions métiers.
- `src/views/P2pDebugView.vue` : Vue de diagnostic et validation multi-onglets (`/debug-p2p`).

## 2. Contrat de données (`src/types/mission.ts`)
- `Role`: `'explorer' | 'hq'`
- `ConnectionStatus`: `'disconnected' | 'connecting' | 'connected'`
- `TelemetryData`: `{ lat: number; lng: number; heartRate: number; vigilance: number; speed: number; visorBattery: number; waterLevel: number; foodLevel: number; globalBattery: number; timestamp: number }`
- `ChecklistItem`: `{ id: string; category: 'survival' | 'energy' | 'security'; label: string; done: boolean }`
- `MissionAlert`: `{ id: string; type: 'heatstroke' | 'snake' | 'storm' | 'sos' | 'battery'; severity: 'warning' | 'critical'; message: string; timestamp: number; acknowledged: boolean; lat?: number; lng?: number }`
- `ChatMessage`: `{ id: string; sender: Role; text: string; timestamp: number }`
- `HqOrder`: `{ id: string; action: 'pause' | 'recall_qrx16' | 'return_base'; message: string; timestamp: number }`
- `SharedDestination`: `{ label: string; coords: [number, number]; source: 'search' | 'long-press' | 'hq'; setBy: Role; updatedAt: number }`
- `SharedMapMarker`: `{ id: string; kind: 'hazard' | 'water' | 'shelter' | 'waypoint'; label: string; details: string; coords: [number, number]; createdBy: Role; timestamp: number }`
- `MapSyncState`: `{ explorerCoords: [number, number] | null; gpsStatus: 'loading' | 'live' | 'fallback'; traveledMeters: number; destination: SharedDestination | null; destinationUpdatedAt: number; markers: SharedMapMarker[]; removedMarkerIds: string[]; updatedAt: number }`
- `FullSyncPayload`: `{ telemetry: TelemetryData | null; telemetryHistory: TelemetryData[]; checklist: ChecklistItem[]; alerts: MissionAlert[]; messages: ChatMessage[]; mapState: MapSyncState }`

## 3. Canaux WebRTC (`makeAction`)
1. `telemetry` : Explorateur -> QG (historique glissant conservé à 60 points max ; transporte aussi les niveaux eau/rations issus de `useInventoryStore`).
2. `checklist` : Explorateur -> QG (tableau complet ou toggle par ID).
3. `alert` : Bidirectionnel (déduplication par `id`, acquittement monotone).
4. `chat` : Bidirectionnel (déduplication par `id`).
5. `hqOrder` : QG -> Explorateur (stocké dans `activeOrder` côté Explorateur).
6. `mapState` : Bidirectionnel (position explorateur, destination partagée LWW par `destinationUpdatedAt`, marqueurs tactiques et tombstones `removedMarkerIds`).
7. `fullSync` : Explorateur -> Nouveau pair sur `onPeerJoin` (rattrapage complet après connexion/reconnexion).

## 4. Cycle de vie
- `connect(roomId, role)` : flush les sauvegardes en attente, charge l’état local IndexedDB pour `roomId`, puis rejoint la room `@trystero-p2p/mqtt`.
- `onPeerJoin(peerId)` : ajoute `peerId` à `peers`, passe en `connected`.
  - Si `role === 'explorer'` : envoie `fullSync` ciblé à `peerId`.
  - Si `role === 'hq'` : renvoie au pair `mapState` (si renseigné), ainsi que les `messages`, `alerts` et l’`activeOrder` créés côté QG pendant une éventuelle coupure.
- `onPeerLeave(peerId)` : retire `peerId`. Si `peers.length === 0`, passe en `connecting` (l’app continue de fonctionner localement).
- `disconnect()` : flush les écritures IndexedDB en attente et quitte proprement la room Trystero sans effacer IndexedDB.
