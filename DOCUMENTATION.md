# Documentation Technique — NAMIB-LINK (`nuit_info_2026_mosson_exception`)

Interface de télémétrie et de supervision de mission en environnement désertique (**Light Tactical System**), construite avec **Vue 3**, **TypeScript**, **Vue Router**, **Pinia**, **Tailwind CSS v4**, **Leaflet (OpenStreetMap)** et l’API **Open-Meteo**.

---

## 1. Stack technique

| Outil / Lib | Version (`package.json`) | Rôle |
| --- | --- | --- |
| **Vue** | `^3.5.42` | Framework UI (`<script setup lang="ts">`) |
| **Vue Router** | `^5.3.1` | Routage multi-vues et onglets Explorateur |
| **Pinia** | `^4.0.3` | État partagé (chat QG, météo & géolocalisation) |
| **Tailwind CSS** | `^4.3.5` (`@tailwindcss/vite`) | Styles utilitaires & thème |
| **Leaflet** | `^1.9.4` (`@types/leaflet`) | Carte interactive OpenStreetMap |
| **Vite** | `^8.2.2` | Serveur de développement & build |
| **TypeScript / vue-tsc** | `~6.0.0` / `^3.3.11` | Typage strict (`noUncheckedIndexedAccess: true`) |
| **Oxlint + ESLint + Prettier** | `~1.82.0` / `^10.10.0` / `3.9.6` | Linting et formatage |

> **Configuration IDE :** [tsconfig.app.json](tsconfig.app.json) et [tsconfig.node.json](tsconfig.node.json) étendent respectivement `./node_modules/@vue/tsconfig/tsconfig.dom.json` et `./node_modules/@tsconfig/node24/tsconfig.json`. Les types des imports `.vue` sont déclarés dans [env.d.ts](env.d.ts). Le workspace recommande `Vue.volar` dans [.vscode/extensions.json](.vscode/extensions.json) et configure `typescript.tsdk` dans `.vscode/settings.json`.

---

## 2. Démarrage rapide & commandes

Prérequis : **Node.js** `^22.18.0 || >=24.12.0`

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
├── App.vue                         # Racine : <RouterView /> + widget global <QgChatWidget />
├── main.ts                         # Montage Vue + Pinia + Router + CSS global
├── assets/
│   └── main.css                    # Polices (Space Grotesk, JetBrains Mono), Tailwind v4 & classes tactiques
├── types/
│   └── ui.ts                       # Types partagés : IconName, ExplorerTabId
├── router/
│   └── index.ts                    # Déclaration des routes
├── data/
│   ├── chatSuggestions.ts          # Suggestions rapides & messages initiaux du chat QG
│   └── mapMarkers.ts               # Points de survie désert, tracé, zone danger & calcul Haversine
├── stores/
│   ├── chat.ts                     # Store Pinia du chat QG (historique + état ouvert/fermé)
│   ├── weather.ts                  # Store Pinia météo Open-Meteo + prévisions 3 jours + score de risque
│   └── counter.ts                  # Store exemple initial du template Vue
├── views/
│   ├── PortalView.vue              # Accueil / Portail (code salle P2P, QR code, accès modes)
│   ├── ExplorerView.vue            # Interface mobile Explorateur (390px) avec 4 onglets routés
│   ├── StarCommandView.vue         # Interface desktop QG Star Command (3 colonnes)
│   └── DesignSystemView.vue        # Page Design System (couleurs, typo, boutons, badges)
└── components/
    ├── AppBrand.vue                # Logo + titre NAMIB-LINK
    ├── AppIcon.vue                 # Bibliothèque d’icônes SVG inline typées via IconName
    ├── AppPanel.vue                # Carte conteneur blanche bordée standard
    ├── BottomNav.vue               # Barre de navigation basse des 4 onglets Explorateur
    ├── ChatComposer.vue            # Zone d’écriture + barre de suggestions rapides
    ├── ChatMessage.vue             # Bulle de message (QG / VOUS)
    ├── CriticalAlertModal.vue      # Modale plein écran d’alerte critique (coup de chaleur)
    ├── MapMarker.vue               # Ancien composant marqueur SVG (remplacé par Leaflet dans TacticalMap)
    ├── PriorityCommand.vue         # Bouton d’ordre prioritaire pour le QG
    ├── QgChatWidget.vue            # Bouton flottant + fenêtre de chat QG globale
    ├── QrCodeBox.vue               # Grille QR code visuelle du portail
    ├── StatusHeader.vue            # En-tête mobile sticky + bandeau MISSION NOMINALE
    ├── TacticalMap.vue             # Carte interactive OpenStreetMap (Leaflet) + GPS réel
    ├── TelemetrySparkline.vue      # Courbe SVG pour pouls / vigilance
    ├── VitalGauge.vue              # Jauge de ressources (eau, rations, batterie)
    ├── WeatherForecastSection.vue  # Section prévisions météo sur les 3 prochains jours
    └── explorer/
        ├── CockpitTab.vue          # Onglet Cockpit (aide à la décision, météo, prévisions, jauges, SOS)
        ├── MapTab.vue              # Onglet Carte (TacticalMap + bandeau distance/cap/ETA)
        ├── VisorTab.vue            # Onglet Lunettes IoT (Namib-Visor Gen-2 + seuils)
        └── ChecklistTab.vue        # Onglet Check-list & QG (liste cochable + chat synchronisé)
```

---

## 4. Routes de l’application (`src/router/index.ts`)

| Route | Nom | Vue | Description |
| --- | --- | --- | --- |
| `/` | `portal` | `PortalView.vue` | Portail d’entrée : choix du mode, code salle P2P, partage |
| `/explorateur` | — | *Redirection* | Redirige automatiquement vers `/explorateur/cockpit` |
| `/explorateur/:tab` | `explorer` | `ExplorerView.vue` | Onglets valides : `cockpit`, `carte`, `lunettes`, `checklist-qg` |
| `/qg` | `qg` | `StarCommandView.vue` | Écran large de supervision Star Command |
| `/system` | `system` | `DesignSystemView.vue` | Documentation visuelle Light Tactical System |
| `/:pathMatch(.*)*` | — | *Redirection* | Toute route inconnue redirige vers `/` |

---

## 5. Détail des fonctionnalités implémentées

### A. Accueil / Portail (`src/views/PortalView.vue`)
- Cartes de navigation vers **Mode Explorateur** (`/explorateur`) et **Mode QG Star Command** (`/qg`).
- Bouton **Design system** dans l’en-tête (`/system`).
- Bloc **Code de salle P2P** initialisé à `NAMIB-42` avec :
  - Bouton **Générer aléatoirement** (`NAMIB-10` à `NAMIB-98`).
  - Lien partageable `namib-link.app/#/qg/<CODE>` + bouton **Copier le lien** (via `navigator.clipboard.writeText`).
  - Aperçu QR code (`QrCodeBox.vue`) et bouton **Lancer la session P2P** vers l’Explorateur.

### B. Mode Explorateur (`src/views/ExplorerView.vue`)
Simule un viewport mobile (`max-w-[390px]`) avec `StatusHeader` en haut (clic sur le logo pour revenir au portail) et `BottomNav` en bas pour naviguer entre les 4 onglets :

1. **Cockpit (`CockpitTab.vue`)**
   - **Aide à la décision** : score sur 100 (`FAIBLE`, `VIGILANCE` ou `CRITIQUE`) et conseil calculés dynamiquement à partir de la météo réelle ou simulée.
   - **Météo en direct (Open-Meteo)** : température de l’air, température du sol, vent (`km/h` + direction cardinale), humidité, condition météo, bouton d’actualisation manuelle et bouton **Simuler orage** (bascule simulation / météo réelle).
   - **Prévisions 3 jours (`WeatherForecastSection.vue`)** : prévisions `J+1` à `J+3`.
   - **Ressources vitales** : jauges eau (`4.2 L / 6.0 L`), rations (`3 / 4`), batterie (`84 %`).
   - **Bouton fixe `SOS / RAPPEL ROBOT QrX16`** : ouvre `CriticalAlertModal.vue` (`ARRÊT IMMÉDIAT`, pouls `164`, vigilance `32%`, ordre du QG et bouton de confirmation).

2. **Carte (`MapTab.vue` + `TacticalMap.vue`)**
   - Carte interactive **OpenStreetMap** via **Leaflet** (`tile.openstreetmap.org`), zoom, déplacement et échelle métrique (`L.control.scale`).
   - **Géolocalisation réelle** : utilise `navigator.geolocation.getCurrentPosition` et `watchPosition` au montage.
     - Si le GPS est autorisé : badge `GPS RÉEL ACTIF` et centrage sur votre position.
     - Si refusé / indisponible : repli sur le secteur Namib (`-24.7521, 15.2914`, badge `SECTEUR NAMIB`).
   - **Points clés de survie désert (`src/data/mapMarkers.ts`)** générés autour de la position active (`buildDesertPointsAround`) :
     - **Source d’eau** (`EAU`) : *Puits Kuiseb* et *Condenseur atmosphérique #2*.
     - **Nourriture** (`VIVRES`) : *Dépôt nourriture · Cache B2* (rations & électrolytes).
     - **Abri** (`ABRI`) : *Abri thermique · Faille rocheuse*.
     - **Camp de Base** (`CAMP`), **Robot mule QrX16** (`ROBOT`), **Station CH2019** (`BALISE`) et **Vipère détectée** (`DANGER` + cercle rouge de `220 m`).
   - Chaque marqueur possède un popup interactif avec description, distance exacte (formule de Haversine `calculateDistanceMeters`) et coordonnées.
   - **Boutons rapides** sur la carte : **Ma position** (re-centrage GPS) et raccourcis en bas à droite (**Source d’eau**, **Nourriture**, **Abri ombre**) affichant la distance en direct et centrant la carte sur le point au clic.

3. **Lunettes IoT (`VisorTab.vue`)**
   - État du casque *Namib-Visor Gen-2*, 4 cartes métriques (Pouls, Vigilance, Vitesse, Batterie) avec `TelemetrySparkline`, graphique combiné avec ligne de seuil critique, et bouton **Simuler un dépassement de seuil** ouvrant `CriticalAlertModal.vue`.

4. **Check-list & QG (`ChecklistTab.vue`)**
   - 6 éléments regroupés en 3 catégories (`SURVIE`, `ÉNERGIE`, `SÉCURITÉ`) cochables avec progression en temps réel (`X / 6 validés`, pourcentage et barre).
   - Section **Star Command** connectée au store Pinia `useChatStore()` et au composeur `ChatComposer.vue`.

### C. QG Star Command (`src/views/StarCommandView.vue`)
Layout desktop 3 colonnes (`28% / 44% / 28%`) :
- **Colonne gauche** : fiche explorateur (*Alex Mercer*), télémétrie physiologique (pouls, vigilance, courbes), jauges ressources.
- **Colonne centrale** : carte interactive `TacticalMap` en mode `desktop`, bandeau météo en direct (`Air`, `Sol`, `Vent`, `Orage`, `Cap`), composant `WeatherForecastSection` en mode `compact` (3 colonnes), barre de progression check-list.
- **Colonne droite** : journal des événements, 3 boutons d’ordres prioritaires (`PriorityCommand.vue`), et panneau **Communication casque** branché sur `useChatStore()` (envoie en tant que `QG`).

### D. Chat global avec le QG (`QgChatWidget.vue`, `ChatComposer.vue`, `chat.ts`, `chatSuggestions.ts`)
- Monté dans [App.vue](src/App.vue), donc accessible sur **toutes les routes** via le bouton flottant **CHAT QG** (positionné automatiquement au-dessus de la barre basse et du bouton SOS sur `/explorateur` en petit écran).
- **Suggestions pré-écrites** définies dans [src/data/chatSuggestions.ts](src/data/chatSuggestions.ts) (`CHAT_SUGGESTIONS`) :
  - *Tout va bien*, *Pause hydratation*, *Retour au camp*, *Rappel robot QrX16*, *Danger détecté*, *Batterie faible*.
- **Zone d’écriture (`div` + `<form>`)** dans [src/components/ChatComposer.vue](src/components/ChatComposer.vue) : permet soit de cliquer une suggestion (envoi immédiat), soit d’écrire un message libre et d’envoyer.
- Historique synchronisé entre le widget flottant, l’onglet *Check-list & QG* et l’écran *QG Star Command* via [src/stores/chat.ts](src/stores/chat.ts).

### E. API Météo & Prévisions 3 jours (`src/stores/weather.ts`, `WeatherForecastSection.vue`)
- Appelle l’API publique **Open-Meteo** (sans clé API) :
  `https://api.open-meteo.com/v1/forecast?...&current=temperature_2m,relative_humidity_2m,wind_speed_10m,wind_direction_10m,weather_code&hourly=precipitation_probability,soil_temperature_0cm&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=auto&forecast_days=4`
- Se met à jour automatiquement quand la position GPS change dans `TacticalMap` ou `CockpitTab`.
- Fournit des valeurs de repli (`FALLBACK_WEATHER` et `buildFallbackForecast`) si la requête échoue ou hors-ligne.

---

## 6. Ce qui est réel vs simulé (utile pour la suite du projet)

| Élément | État actuel |
| --- | --- |
| **Routage & navigation** | Réel (`vue-router`) |
| **Carte & tuiles** | Réel (OpenStreetMap via `leaflet`) |
| **Position GPS** | Réel (`navigator.geolocation`) avec repli Namib |
| **Météo actuelle & prévisions 3 jours** | Réel (API `api.open-meteo.com`) avec repli hors-ligne |
| **Chat QG & suggestions** | État local partagé en mémoire (Pinia) — prêt à être relié à WebRTC / WebSocket |
| **Points désert (eau, vivres, abri, danger)** | Générés relativement autour de la position active (`mapMarkers.ts`) |
| **Télémétrie Visor, jauges, WebRTC & ordres QG** | Données de démonstration côté client |
