# Plan d'implémentation P2P

- [x] **Tâche 1 — Types & Stockage** : Créer `src/types/mission.ts` (avec une check-list par défaut de 6 items et `MapSyncState`) et `src/services/storageService.ts`.
- [x] **Tâche 2 — Service P2P** : Créer `src/services/p2pService.ts` encapsulant `@trystero-p2p/mqtt` avec gestion propre des 7 canaux (`telemetry`, `checklist`, `alert`, `chat`, `hqOrder`, `mapState`, `fullSync`) et de `leaveRoom`.
- [x] **Tâche 3 — Store Pinia** : Créer `src/stores/missionStore.ts` reliant le state réactif, le P2P, la déduplication par ID, le rattrapage bidirectionnel à la reconnexion et la sauvegarde IndexedDB.
- [x] **Tâche 4 — Intégration métier & Inventaire** : Brancher `ExplorerView`, `StarCommandView`, `TacticalMap`, `ChecklistTab`, `CriticalAlertModal` et `InventoryManager` sur `missionStore` (avec routage `createWebHashHistory`).
- [x] **Tâche 5 — Vue de validation & Vérification** : Créer `src/views/P2pDebugView.vue` (`/debug-p2p`), valider `type-check`, `lint`, `build` et les tests unitaires / de rendu des routes.
