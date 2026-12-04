# Étape 1 : Build de l'application Vue.js
FROM node:24-alpine AS build

WORKDIR /app

# Installation des dépendances (optimise le cache Docker)
COPY package*.json ./
RUN npm ci

# Copie du code source et compilation
COPY . .
RUN npm run build


# Étape 2 : Serveur de production
FROM nginx:alpine

# Copie des fichiers compilés (remplacez /app/dist par /app/build si nécessaire)
COPY --from=build /app/dist /usr/share/nginx/html

# Copie de la configuration Nginx personnalisée (voir section suivante)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
