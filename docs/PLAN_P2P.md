# Plan d'implémentation P2P

- [x] **Tâche 1 — Types & Stockage** : Créer `src/types/mission.ts` (avec une check-list par défaut de 6 items) et `src/services/storageService.ts`.
- [x] **Tâche 2 — Service P2P** : Créer `src/services/p2pService.ts` encapsulant `trystero/mqtt` avec gestion propre des 6 canaux et de `leaveRoom`.
- [x] **Tâche 3 — Store Pinia** : Créer `src/stores/missionStore.ts` reliant le state réactif, le P2P, la déduplication par ID et la sauvegarde IndexedDB.
- [x] **Tâche 4 — Vue de validation** : Créer `src/views/P2pDebugView.vue` et ajouter la route `/debug-p2p` (et passer le router en `createWebHashHistory`).
- [x] **Tâche 5 — Vérification** : Build TypeScript sans erreur + test manuel sur 2 onglets + test de reconnexion hors-ligne.

