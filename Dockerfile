FROM node:20-alpine

# Installer Docker CLI et docker-compose
RUN apk add --no-cache docker-cli docker-cli-compose zip unzip

# Créer le répertoire de l'app
WORKDIR /app

# Copier les fichiers de configuration
COPY package*.json ./

# Installer les dépendances
RUN npm install --production

# Copier le code de l'application
COPY server.js ./
COPY lib ./lib
COPY public ./public
COPY docker-compose.minecraft.yml ./

# Créer le dossier serveur
RUN mkdir -p /server

# Exposer le port
EXPOSE 8080

# Démarrer l'application
CMD ["node", "server.js"]
