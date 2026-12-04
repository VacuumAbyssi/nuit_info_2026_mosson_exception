# NAMIB-LINK — Télémétrie & Supervision P2P

Application web **Local-First** de supervision de mission en environnement désertique (Nuit de l’Info 2026 — équipe `mosson_exception`), combinant une interface mobile **Explorateur** et un poste de commandement desktop **Star Command QG** synchronisés en **WebRTC P2P sans serveur** via `@trystero-p2p/mqtt`.

## Documentation

- [Documentation technique complète](DOCUMENTATION.md)
- [Spécification P2P & Local-First](docs/SPEC_P2P.md)
- [Plan d’implémentation P2P](docs/PLAN_P2P.md)

## Prérequis & commandes

Prérequis : **Node.js** `^22.18.0 || >=24.12.0`

```sh
# Installer les dépendances
npm install

# Serveur de développement (Hot-Reload)
npm run dev

# Vérification des types TypeScript
npm run type-check

# Linting (oxlint + eslint)
npm run lint

# Build de production (type-check + vite build)
npm run build

# Formatage Prettier
npm run format
```

## Déploiement Docker (Nginx statique)

```sh
docker build -f docker/Dockerfile -t namib-link .
docker run --rm -p 8080:80 namib-link
```
