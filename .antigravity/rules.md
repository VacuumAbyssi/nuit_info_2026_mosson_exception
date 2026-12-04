# Règles projet — Namib-Link (Nuit de l'Info)

## Stack & Conventions
- Framework : Vue 3 (Composition API uniquement, `<script setup lang="ts">`).
- State : Pinia (syntaxe Setup Store privilégiée).
- Routing : Vue Router avec `createWebHashHistory()` obligatoire (hébergement statique).
- Style : Tailwind CSS v4 — **Light Tactical System** (`slate-50`, haute lisibilité solaire, contraste élevé, cibles tactiles ≥ 48 px).
- TypeScript strict : aucun `any` implicite. Tous les contrats de données vivent dans `src/types/`.

## Contraintes architecturales strictes
- **Zéro back-end applicatif :** Toute communication entre pairs passe exclusivement par WebRTC via `@trystero-p2p/mqtt`.
- **Local-First :** L'état critique est persisté localement via `idb-keyval` (IndexedDB) et reste utilisable hors-ligne.
- **Découplage :** Les composants Vue ne doivent jamais importer `trystero`, `@trystero-p2p/*` ou `idb-keyval` directement. Ils passent uniquement par le store Pinia (`src/stores/missionStore.ts`).

## Discipline d'exécution
- Ne modifier que les fichiers explicitement demandés à l'étape courante.
- Ne pas ajouter de librairies externes sans validation.
- Après chaque étape, vérifier la compilation avec `npm run type-check` (ou `npx vue-tsc --noEmit`) et le lint avec `npm run lint`.
