# Documentation Technique — NAMIB-LINK (`nuit_info_2026_mosson_exception`)

Interface de télémétrie, de supervision de mission et de communication P2P sans serveur en environnement désertique (**Light Tactical System**), construite avec **Vue 3**, **TypeScript**, **Vue Router** (`createWebHashHistory`), **Pinia**, **Tailwind CSS v4**, **Leaflet (OpenStreetMap)**, **WebRTC via `@trystero-p2p/mqtt`**, **IndexedDB (`idb-keyval`)** et l’API **Open-Meteo**.

---

## 1. Stack technique

| Outil / Lib | Version (`package.json`) | Rôle |
| --- | --- | --- |
| **Vue** | `^3.5.42` | Framework UI (`<script setup lang="ts">`) |
| **Vue Router** | `^5.3.1` | Routage hash (`createWebHashHistory`) pour hébergement statique |
| **Pinia** | `^4.0.3` | Stores réactifs (`missionStore`, `chat`, `weather`, `navigation`, `inventory`) |
| **@trystero-p2p/mqtt** | `^0.26.0` | Signalisation MQTT + tunnels WebRTC P2P sans back-end |
| **idb-keyval** | `^6.3.0` | Persistance locale IndexedDB (architecture Local-First) |
| **Tailwind CSS** | `^4.3.5` (`@tailwindcss/vite`) | Styles utilitaires & thème clair haute lisibilité solaire |
| **Leaflet** | `^1.9.4` (`@types/leaflet`) | Carte interactive OpenStreetMap + overlays tactiques |
| **Vite** | `^8.2.2` | Serveur de développement & build |
| **TypeScript / vue-tsc** | `~6.0.0` / `^3.3.11` | Typage strict (`noUncheckedIndexedAccess: true`) |
| **Oxlint + ESLint + Prettier** | `~1.82.0` / `^10.10.0` / `3.9.6` | Linting et formatage |

> **Configuration IDE :** [tsconfig.app.json](tsconfig.app.json) et [tsconfig.node.json](tsconfig.node.json) étendent respectivement `./node_modules/@vue/tsconfig/tsconfig.dom.json` et `./node_modules/@tsconfig/node24/tsconfig.json`. Les types des imports `.vue` sont déclarés dans [env.d.ts](env.d.ts). Le workspace recommande `Vue.volar` dans [.vscode/extensions.json](.vscode/extensions.json).

---

## 2. Démarrage rapide & commandes

Prérequis : **Node.js** `^22.18.0 || >=24.12.0` (image Docker LTS `node:24-alpine` dans [docker/Dockerfile](docker/Dockerfile)).

```sh
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur de développement (Hot-Reload)
npm run dev

# 3. Vérifier le lint (oxlint + eslint)
npm run lint

# 4. Vérifier uniquement les types TypeScript
npm run type-check

# 5. Build de production (type-check + vite build)
npm run build

# 6. Formater src/ avec Prettier
npm run format
```

---

## 3. Architecture des fichiers (`src/`)

```text
src/
├── App.vue                         # Racine : <RouterView />, <QgChatWidget />, <ResourceEmptyPopup /> & <CriticalAlertModal />
├── main.ts                         # Montage Vue + Pinia + Router + CSS global
├── assets/
│   └── main.css                    # Polices (Space Grotesk, JetBrains Mono), Tailwind v4 & classes tactiques
├── types/
│   ├── mission.ts                  # Contrats de données P2P, télémétrie, alertes, ordres, carte & check-list
│   └── ui.ts                       # Types UI partagés : IconName, ExplorerTabId
├── router/
│   └── index.ts                    # Déclaration des routes (createWebHashHistory)
├── services/
│   ├── p2pService.ts               # Wrapper @trystero-p2p/mqtt (7 canaux WebRTC typés + STUN/TURN)
│   └── storageService.ts           # Persistance IndexedDB (idb-keyval) par roomId avec debounce 300 ms
├── utils/
│   └── alertAudio.ts               # Sirène WebAudio (880/660 Hz) & pilotage vibreur pour alertes critiques
├── data/
│   ├── chatSuggestions.ts          # Suggestions rapides du chat QG
│   └── mapMarkers.ts               # Points de survie désert, tracé optimisé désert, Haversine, cap & ETA
├── stores/
│   ├── alerts.ts                   # Store alertes critiques (vitaux, orage, catastrophe, SOS, ordres QG) synchronisé P2P
│   ├── missionStore.ts             # Store principal P2P + Local-First (télémétrie, alertes, ordres, check-list, chat, carte)
│   ├── chat.ts                     # Projection UI du chat QG synchronisé via missionStore
│   ├── inventory.ts                # Inventaire interactif eau & rations + seuils manque/épuisement (localStorage + P2P)
│   ├── navigation.ts               # Position GPS, routage OSRM + courbe désert, distance, cap, ETA & destination
│   └── weather.ts                  # Météo Open-Meteo + prévisions 3 jours + score de risque
├── views/
│   ├── PortalView.vue              # Accueil / Portail (code salle P2P, lien partageable, aperçu QR, accès modes)
│   ├── ExplorerView.vue            # Interface mobile Explorateur (390px) avec 4 onglets routés & boucle télémétrie
│   ├── StarCommandView.vue         # Interface desktop QG Star Command (3 colonnes responsive)
│   ├── DesignSystemView.vue        # Page Design System (Light Tactical System)
│   └── P2pDebugView.vue            # Vue de diagnostic et test multi-onglets WebRTC/MQTT
└── components/
    ├── AppBrand.vue                # Logo + titre NAMIB-LINK
    ├── AppIcon.vue                 # Bibliothèque d’icônes SVG inline typées via IconName
    ├── AppPanel.vue                # Carte conteneur blanche bordée standard
    ├── BottomNav.vue               # Barre de navigation basse des 4 onglets Explorateur
    ├── ChatComposer.vue            # Zone d’écriture + barre de suggestions rapides
    ├── ChatMessage.vue             # Bulle de message (QG / VOUS / EXPLORATEUR)
    ├── CriticalAlertModal.vue      # Modale globale d’alerte critique (vitaux, orage, catastrophe, SOS, ordre QG + sirène)
    ├── InventoryManager.vue        # Gestionnaire interactif d’eau, rations et affichage batteries
    ├── PhysioFluxChart.vue         # Graphique SVG combiné Pouls / Vigilance alimenté par le flux P2P
    ├── PriorityCommand.vue         # Bouton d’ordre prioritaire pour le QG
    ├── QgChatWidget.vue            # Bouton flottant + fenêtre de chat QG (vues Explorateur)
    ├── QrCodeBox.vue               # Aperçu visuel déterministe du code de salle P2P
    ├── ResourceEmptyPopup.vue      # Popup d’alerte lorsque l’eau ou les rations passent ≤ 25% ou à 0
    ├── StatusHeader.vue            # En-tête mobile sticky + bandeau statut / alertes / ordre QG
    ├── TacticalMap.vue             # Carte interactive OpenStreetMap (Leaflet) + routage OSRM + repères/destinations P2P
    ├── TelemetrySparkline.vue      # Courbe SVG lissée avec dégradé pour pouls / vigilance / vitesse / batterie
    ├── VitalGauge.vue              # Jauge de ressources (eau, rations, batterie, Visor)
    ├── WeatherForecastSection.vue  # Section prévisions météo sur les 3 prochains jours
    └── explorer/
        ├── CockpitTab.vue          # Onglet Cockpit (aide à la décision, météo, orage/catastrophe, InventoryManager, SOS)
        ├── MapTab.vue              # Onglet Carte (TacticalMap + bandeau distance/cap/ETA + destination active)
        ├── VisorTab.vue            # Onglet Lunettes IoT (Namib-Visor Gen-2 + seuils + PhysioFluxChart)
        └── ChecklistTab.vue        # Onglet Check-list & QG (liste cochable P2P + chat synchronisé)
```

---

## 4. Routes de l’application (`src/router/index.ts`)

Le routeur utilise `createWebHashHistory()` afin de fonctionner sur tout hébergement statique sans réécriture serveur.

| Route | Nom | Vue | Description |
| --- | --- | --- | --- |
| `/` | `portal` | `PortalView.vue` | Portail d’entrée : choix du mode, code salle P2P, partage |
| `/explorateur` | — | *Redirection* | Redirige automatiquement vers `/explorateur/cockpit` (en conservant `query`) |
| `/explorateur/:tab` | `explorer` | `ExplorerView.vue` | Onglets valides : `cockpit`, `carte`, `lunettes`, `checklist-qg` |
| `/qg/:roomId?` | `qg` | `StarCommandView.vue` | Supervision desktop Star Command (rejoint automatiquement `roomId` si présent) |
| `/system` | `system` | `DesignSystemView.vue` | Documentation visuelle Light Tactical System |
| `/debug-p2p` | `debug-p2p` | `P2pDebugView.vue` | Console de diagnostic WebRTC/MQTT & IndexedDB |
| `/:pathMatch(.*)*` | — | *Redirection* | Toute route inconnue redirige vers `/` |

---

## 5. Détail des fonctionnalités implémentées

### A. Accueil / Portail (`src/views/PortalView.vue`)
- Cartes de navigation vers **Mode Explorateur** (`/explorateur/cockpit?room=<CODE>`) et **Mode QG Star Command** (`/qg/<CODE>`).
- Bouton **Design system** dans l’en-tête (`/system`).
- Bloc **Code de salle P2P** initialisé à `NAMIB-42` (ou à la dernière salle en `sessionStorage`) avec :
  - Bouton **Générer aléatoirement** (`NAMIB-10` à `NAMIB-98`).
  - Lien partageable `#/qg/<CODE>` + bouton **Copier le lien** (via `navigator.clipboard.writeText` avec gestion d’échec hors HTTPS).
  - Aperçu visuel déterministe (`QrCodeBox.vue`) dérivé du lien de partage et bouton **Lancer la session P2P**.

### B. Mode Explorateur (`src/views/ExplorerView.vue`)
Simule un viewport mobile (`max-w-[390px]`) avec `StatusHeader` en haut et `BottomNav` en bas. Une boucle de télémétrie publie toutes les 2,5 s sur le canal P2P `telemetry` (et immédiatement lors d’un changement d’inventaire) :

1. **Cockpit (`CockpitTab.vue`)**
   - **Aide à la décision** : score sur 100 (`FAIBLE`, `VIGILANCE` ou `CRITIQUE`) et conseil calculés dynamiquement depuis Open-Meteo ou la simulation d’orage.
   - **Météo en direct (Open-Meteo)** : air, sol, vent, humidité, actualisation manuelle, bouton **Simuler orage** et bouton **Catastrophe** (ouvrent `CriticalAlertModal` avec sirène WebAudio et diffusent l’alerte en P2P vers le QG).
   - **Prévisions 3 jours (`WeatherForecastSection.vue`)** : prévisions `J+1` à `J+3`.
   - **Inventaire interactif (`InventoryManager.vue` + `useInventoryStore` + `ResourceEmptyPopup.vue`)** : boutons rapides (`−0.25 L`, `−0.5 L`, `+0.5 L`, `+1 L`, `−0.5`, `−1 ration`, `+1 ration`) et saisie manuelle précise à 2 décimales, popup d’alerte automatique sous `≤ 25 %` ou à `0`, persistés localement et **synchronisés en temps réel en P2P vers le QG** via la télémétrie, accompagnés de la jauge **Batterie globale**.
   - **Bouton `SOS / RAPPEL ROBOT QrX16`** : envoie une alerte critique `sos` géolocalisée en P2P et ouvre `CriticalAlertModal.vue` (sirène WebAudio 880/660 Hz commutable, vibration, acquittement P2P).

2. **Carte (`MapTab.vue` + `TacticalMap.vue`)**
   - Carte interactive **OpenStreetMap** via **Leaflet** avec échelle métrique et couches séparées (trace GPS persistante `trailLayer` + marqueurs/overlays `tacticalLayer` pour préserver les popups ouverts).
   - **Itinéraire piéton optimisé (OSRM + courbe désertique de repli)** : calcul automatique d’un tracé optimisé vers la destination active (`navigationStore.routePath`) avec mise à jour temps réel.
   - **Géolocalisation réelle** (`getCurrentPosition` + `watchPosition`) avec repli Namib (`-24.7521, 15.2914`) et synchronisation P2P de la position (`mapState`).
   - **Points clés de survie désert (`src/data/mapMarkers.ts`)** ancrés à l’origine de mission (eau, vivres, abri, camp, robot QrX16, balise CH2019).
   - **Recherche de destination (Nominatim)**, placement par **appui long / clic droit**, et **pose/suppression de repères tactiques partagés en P2P** (`danger`, `eau`, `abri`, `ralliement`).

3. **Lunettes IoT (`VisorTab.vue`)**
   - État *Namib-Visor Gen-2*, 4 cartes métriques (Pouls, Vigilance, Vitesse, Batterie) avec `TelemetrySparkline` alimentées par les 60 derniers points de `missionStore.telemetryHistory`, et bouton **Simuler un dépassement de seuil** (`heatstroke`).

4. **Check-list & QG (`ChecklistTab.vue`)**
   - 6 éléments (`SURVIE`, `ÉNERGIE`, `SÉCURITÉ`) synchronisés en P2P (`checklist`) + chat QG temps réel (`useChatStore` -> `missionStore`).

### C. QG Star Command (`src/views/StarCommandView.vue`)
Layout desktop 3 colonnes responsive (`28fr / 44fr / 28fr` sur `lg+`) :
- **Colonne gauche** : fiche explorateur, télémétrie physiologique P2P (pouls, vigilance, courbes 60 pts), et 4 jauges `VitalGauge` synchronisées en direct avec l’inventaire et les batteries de l’Explorateur.
- **Colonne centrale** : `TacticalMap` en mode `hq` (suivi automatique de l’explorateur, assignation de destination partagée, repères P2P, clic sur alerte pour centrer), bandeau météo & navigation (`Air`, `Sol`, `Vent`, `Orage`, `Restante`, `Parcourue`, `Cap`), prévisions 3 jours compactes, progression check-list en direct.
- **Colonne droite** : journal des alertes P2P avec acquittement, 3 ordres prioritaires (`pause`, `recall_qrx16`, `return_base` via `hqOrder`), et panneau **Communication casque** (`useChatStore`).

### D. Chat QG (`QgChatWidget.vue`, `ChatComposer.vue`, `chat.ts`, `missionStore.ts`)
- Monté dans [App.vue](src/App.vue) et affiché en bouton flottant sur les routes Explorateur (`/explorateur/*`), le QG disposant déjà de son panneau dédié.
- Historique synchronisé en P2P (canal `chat`) et persisté dans IndexedDB par `roomId`.

### E. Couche P2P WebRTC/MQTT & Local-First (`p2pService.ts`, `storageService.ts`, `missionStore.ts`)
- Voir la spécification détaillée dans [docs/SPEC_P2P.md](docs/SPEC_P2P.md).
- Signalisation serverless via `@trystero-p2p/mqtt` (`appId: 'namib-link-p2p-v1'`), 7 canaux WebRTC (`telemetry`, `checklist`, `alert`, `chat`, `hqOrder`, `mapState`, `fullSync`), serveurs STUN par défaut + TURN configurable via variables `VITE_TURN_*`.
- Persistance automatique IndexedDB (`idb-keyval`) avec debounce `300 ms` et rattrapage complet à la reconnexion des pairs.

### F. API Météo & Prévisions 3 jours (`src/stores/weather.ts`, `WeatherForecastSection.vue`)
- Appelle l’API publique **Open-Meteo** (sans clé API) avec repli hors-ligne (`FALLBACK_WEATHER` et `buildFallbackForecast`).

---

## 6. Ce qui est réel vs simulé

| Élément | État actuel |
| --- | --- |
| **Routage & navigation** | Réel (`vue-router`, `createWebHashHistory`) |
| **Communication P2P (chat, alertes, ordres QG, check-list, télémétrie, carte)** | Réel (WebRTC via `@trystero-p2p/mqtt`, sans serveur back-end) |
| **Persistance hors-ligne (Local-First)** | Réel (IndexedDB via `idb-keyval` + `localStorage` pour l’inventaire) |
| **Inventaire eau & rations** | Réel & interactif (`InventoryManager`), synchronisé en P2P vers le QG |
| **Carte, tuiles & recherche d’adresses** | Réel (OpenStreetMap via `leaflet` + Nominatim) |
| **Position GPS** | Réel (`navigator.geolocation`) avec repli secteur Namib |
| **Météo actuelle & prévisions 3 jours** | Réel (API `api.open-meteo.com`) avec repli hors-ligne |
| **Feedback alerte critique** | Réel (WebAudio 880 Hz + `navigator.vibrate` selon support navigateur) |
| **Points désert (eau, vivres, abri, danger)** | Générés relativement autour de la position d’origine (`mapMarkers.ts`) |
| **Capteurs biométriques Visor (pouls, vigilance, vitesse, batteries)** | Générateur côté client (`ExplorerView.vue`) transmis réellement via P2P |
