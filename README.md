![MINESHARE](public/ressources/MineShare.png "MINESHARE")

MineShare est une petite app qui permet à un groupe d’amis de partager un serveur Minecraft sans hébergement payant ni personne obligée de le laisser allumé en permanence. Par exemple, si Lucas veut jouer mais que ton PC est éteint, il lance simplement l’app, clique sur “Lancer le serveur” et le monde se télécharge automatiquement avant de démarrer. Ensuite, quand il a fini de jouer, il clique sur “Arrêter”, le monde est sauvegardé dans le cloud et tout le monde récupère la dernière version. Ainsi, le serveur peut être lancé par n’importe quel ami à tout moment, sans dépendre d’un seul ordinateur.

<img src="public/ressources/webInterface.png" alt="INTERFACE WEB" width="500">

**Gestionnaire de serveur Minecraft partagé avec interface web**

MineShare permet de gérer facilement un serveur Minecraft partagé entre amis avec :
- 🌐 Interface web simple
- ☁️ Synchronisation des fichiers via Backblaze B2
- 🔒 Système de verrouillage anti-conflits
- 🚀 Démarrage/arrêt automatisé du serveur
- 🌐 Tunnel public avec Playit.gg
- 📦 100% Docker (aucune installation locale nécessaire)

<img src="public/ressources/flux.png" alt="FLUX" width="500">

## Prérequis

- Docker
- Docker Compose
- Compte Backblaze B2 (gratuit jusqu'à 10GB)
- Compte Playit.gg (gratuit)

## Installation

### 1. Cloner le projet

```bash
git clone https://github.com/Kataman7/MineShare
cd MineShare
```

### 2. Configuration

Copiez le fichier d'exemple et éditez le fichier `.env` avec vos identifiants :

```bash
cp .env.example .env
nano .env
```

Contenu du `.env` :
```bash
# Backblaze B2
B2_KEY_ID=VOTRE_KEY_ID
B2_APPLICATION_KEY=VOTRE_APPLICATION_KEY
B2_BUCKET=mineshare

# Playit.gg
PLAYIT_TOKEN=VOTRE_TOKEN_PLAYIT
PLAYIT_TUNNEL_URL=votre-tunnel.gl.joinmc.link

# Nom d'utilisateur
USERNAME=VotreNom

# Configuration Minecraft
MC_TYPE=PAPER              # VANILLA, PAPER, SPIGOT, FORGE, FABRIC, PURPUR, FOLIA
MC_VERSION=LATEST          # LATEST ou version spécifique (ex: 1.20.4, 1.19.2)
MC_MEMORY=4G               # RAM allouée (2G, 4G, 8G, 16G)
MC_DIFFICULTY=normal       # peaceful, easy, normal, hard
MC_GAMEMODE=survival       # survival, creative, adventure, spectator
MC_MAX_PLAYERS=20
MC_VIEW_DISTANCE=10        # Distance de vue en chunks (2-32)
MC_ENABLE_COMMAND_BLOCK=false
MC_PVP=true
MC_MOTD=Un serveur Minecraft MineShare
MC_SEED=                   # Seed du monde (optionnel)
MC_LEVEL_TYPE=DEFAULT      # DEFAULT, FLAT, LARGEBIOMES, AMPLIFIED
MC_WHITELIST=false
MC_ONLINE_MODE=true        # Authentification Mojang

# Mods/Plugins (optionnel)
MC_MODRINTH_PROJECTS=      # Ex: fabric-api,sodium,lithium
MC_CURSEFORGE_FILES=       # Ex: jei,waila

# Docker
CONTAINER_NAME=minecraft-server
LOCK_TIMEOUT_MINUTES=60
```

**Configuration Backblaze B2 :**
1. Créez un compte sur [backblaze.com](https://www.backblaze.com/b2/cloud-storage.html)
2. Créez un bucket nommé `mineshare` (ou autre nom)
3. Créez une clé d'application avec accès en lecture/écriture
4. Copiez `keyID` et `applicationKey` dans le fichier `.env`

**Configuration Playit.gg :**
1. Créez un compte sur [playit.gg](https://playit.gg)
2. Installez l'agent local temporairement pour générer un token
3. Copiez le secret token dans le fichier `.env`
4. Copiez l'URL du tunnel (ex: `votre-tunnel.gl.joinmc.link`) dans `PLAYIT_TUNNEL_URL`
   - Cette URL sera affichée dans l'interface quand le serveur est démarré
   - Si non définie, le système tentera de la récupérer automatiquement depuis Docker

### 3. Construire et démarrer

```bash
docker compose build
docker compose up -d
```

## Utilisation

### Accéder à l'interface web

Ouvrez votre navigateur et allez sur :

```
http://localhost:8080
```

Vous verrez une interface style Minecraft rétro avec :
- **Statut du serveur** : 🟢 En cours / 🔴 Arrêté
- **Statut du verrou** : 🔒 Verrouillé / 🔓 Disponible
- **Boutons** : 🟢 LANCER / 🔴 ARRÊTER

### Lancer le serveur

1. Cliquez sur **🟢 LANCER**
2. L'application va :
   - Vérifier le verrou sur B2
   - Télécharger la dernière sauvegarde
   - Démarrer Minecraft + Playit
   - Afficher l'adresse publique du serveur

### Arrêter le serveur

1. Cliquez sur **🔴 ARRÊTER**
2. L'application va :
   - Arrêter Minecraft proprement
   - Compresser les fichiers
   - Uploader sur B2
   - Libérer le verrou

### Rafraîchissement automatique

L'interface se rafraîchit automatiquement toutes les 5 secondes pour afficher :
- Le statut en temps réel
- Les messages de progression
- L'adresse du serveur

## Fonctionnement

### Workflow de démarrage

1. **Vérification du verrou** : Vérifie qu'aucun ami n'utilise le serveur
2. **Acquisition du verrou** : Crée `.lock` sur B2 avec votre nom
3. **Téléchargement** : Récupère la dernière version depuis B2
4. **Extraction** : Décompresse dans `/server`
5. **Démarrage** : Lance Minecraft + Playit
6. **Affichage URL** : Montre l'adresse publique

### Workflow d'arrêt

1. **Arrêt propre** : Stoppe les conteneurs
2. **Compression** : Crée une archive `.zip`
3. **Upload** : Envoie sur B2 avec timestamp
4. **Libération** : Supprime le verrou

### Système de verrouillage

Si un ami essaye de démarrer pendant que vous jouez :
```
🔒 Verrouillé par Jean
```

Le verrou empêche les conflits et garantit qu'une seule personne modifie le serveur à la fois.

## Structure du projet

```
MineShare/
├── docker-compose.yml          # Orchestration
├── docker-compose.minecraft.yml# Config Minecraft
├── Dockerfile                  # Build Node.js
├── package.json                # Dépendances npm
├── server.js                   # API Express
├── .env                        # Configuration (secrets)
├── .env.example                # Template configuration
├── lib/                        # Modules métier
│   ├── b2.js                   # Backblaze B2
│   ├── docker.js               # Docker interactions
│   └── compose.js              # Docker Compose commands
├── public/                     # Interface web
│   ├── index.html              # HTML structure
│   ├── style.css               # Styles rétro Minecraft
│   ├── app.js                  # Frontend logic
│   └── ressources/
│       └── brick.png           # Texture d'arrière-plan
└── server/                     # Fichiers Minecraft
```

## Commandes Docker

```bash
# Démarrer
docker compose up -d

# Voir les logs
docker compose logs -f mineshare

# Arrêter
docker compose down

# Reconstruire
docker compose build
docker compose up -d
```

## API REST

L'application expose une API REST simple :

### `GET /api/status`
Retourne le statut actuel :
```json
{
  "running": false,
  "locked": false,
  "lockedBy": null,
  "serverUrl": null,
  "message": "Prêt",
  "processing": false
}
```

### `POST /api/start`
Lance le serveur. Retourne :
```json
{
  "success": true,
  "message": "Serveur démarré avec succès"
}
```

### `POST /api/stop`
Arrête le serveur et sauvegarde.

### `POST /api/force-unlock`
**Commande d'urgence** : Force la libération du verrou.
Utilisé uniquement si le verrou est bloqué suite à un arrêt brutal.

## Dépannage

### L'interface ne charge pas

1. Vérifiez que le conteneur tourne :
```bash
docker compose ps
```

2. Vérifiez les logs :
```bash
docker compose logs mineshare
```

3. Vérifiez que le port 8080 est disponible :
```bash
netstat -an | grep 8080
```

### Erreur B2

- Vérifiez vos identifiants dans le fichier `.env`
- Vérifiez que le bucket existe
- Testez la connexion internet

### Le serveur ne démarre pas

1. Consultez les logs :
```bash
docker compose logs minecraft
```

2. Vérifiez la RAM disponible (défaut: 4GB)

3. Vérifiez les ports 25565 (doivent être libres)

### Verrou bloqué

**Symptôme** : Le serveur ne peut pas démarrer et affiche "Serveur déjà verrouillé" alors que personne n'utilise le serveur.

**Cause** : Le processus a été arrêté brutalement (kill, crash, perte de connexion) avant de libérer le verrou.

**Solution 1** : Utilisez l'API directement :
```bash
curl -X POST http://localhost:8080/api/force-unlock
```

**Solution 2** : Supprimez manuellement le fichier `.lock` depuis la console web Backblaze B2.

**Prévention** : Le système intègre maintenant des gestionnaires de signaux pour nettoyer automatiquement le verrou lors d'arrêts inattendus (SIGTERM, SIGINT, Ctrl+C, etc.).

### Accès aux fichiers du serveur

Les fichiers du serveur Minecraft sont dans le dossier `./server` du projet :

- **Configuration** : `./server/server.properties`
- **Plugins** : `./server/plugins/`
- **Mods** : `./server/mods/`
- **Mondes** : `./server/world/`, `./server/world_nether/`, `./server/world_the_end/`
- **Logs** : `./server/logs/`

Pour éditer la configuration :
```bash
nano ./server/server.properties
# ou utilisez votre éditeur favori
code ./server/server.properties
```

### Consulter la console du serveur

Pour voir les logs en temps réel :
```bash
docker logs -f minecraft-server
```

Pour envoyer une commande au serveur :
```bash
docker exec minecraft-server rcon-cli say Hello
docker exec minecraft-server mc-send-to-console list
```

### Permission denied sur Docker

**Linux** :
```bash
sudo usermod -aG docker $USER
```
Déconnectez-vous et reconnectez-vous.

## Configuration avancée

### Personnalisation du serveur Minecraft

Toutes les options de configuration sont disponibles dans le fichier `.env` :

**Types de serveurs supportés** :
- `VANILLA` : Serveur officiel Mojang
- `PAPER` : Serveur optimisé avec support plugins (recommandé)
- `SPIGOT` : Serveur avec support plugins
- `FORGE` : Pour mods Forge
- `FABRIC` : Pour mods Fabric (moderne et léger)
- `PURPUR` : Fork de Paper avec options avancées
- `FOLIA` : Paper multi-threadé (expérimental)

**Exemples de configurations** :

#### Serveur Vanilla 1.20.4
```bash
MC_TYPE=VANILLA
MC_VERSION=1.20.4
MC_MEMORY=4G
```

#### Serveur moddé Fabric avec optimisations
```bash
MC_TYPE=FABRIC
MC_VERSION=1.20.1
MC_MEMORY=8G
MC_MODRINTH_PROJECTS=fabric-api,sodium,lithium,starlight
```

#### Serveur créatif
```bash
MC_TYPE=PAPER
MC_GAMEMODE=creative
MC_DIFFICULTY=peaceful
MC_PVP=false
MC_ENABLE_COMMAND_BLOCK=true
```

#### Serveur hardcore
```bash
MC_TYPE=PAPER
MC_DIFFICULTY=hard
MC_GAMEMODE=survival
MC_ONLINE_MODE=true
MC_WHITELIST=true
```

### Ajout de mods/plugins

**Pour les mods Fabric/Forge** :

1. **Automatique via Modrinth** (recommandé) :
```bash
MC_MODRINTH_PROJECTS=fabric-api,sodium,lithium,iris
```

2. **Manuel** : Placez les fichiers `.jar` dans `./server/mods/`

**Pour les plugins (Paper/Spigot)** :

Placez les fichiers `.jar` des plugins dans `./server/plugins/`

### Changer la version Minecraft

Éditez le `.env` :
```bash
MC_VERSION=1.20.4  # Version spécifique
# ou
MC_VERSION=LATEST  # Dernière version stable
```

### Utiliser un autre serveur

Éditez le `.env` :
```bash
MC_TYPE=VANILLA  # Serveur officiel
# ou
MC_TYPE=FORGE    # Pour mods Forge
# ou
MC_TYPE=FABRIC   # Pour mods Fabric
```

## Partage avec des amis

1. Partagez votre fichier `.env` (avec les mêmes identifiants B2/Playit)
2. Chacun clone le repo et crée son fichier `.env`
3. Lancez `docker compose up -d`
4. Accédez tous à `http://localhost:8080`
5. Le système de verrou empêche les conflits

## Sécurité

- ⚠️ **Ne commitez JAMAIS le fichier .env** (contient vos secrets)
- Le fichier `.env` est dans `.gitignore` par défaut
- L'interface web est en HTTP (localhost uniquement)
- Pour accès distant, utilisez un VPN ou reverse proxy HTTPS

## Technologies utilisées

- **Node.js 20** : Backend
- **Express** : API REST
- **Backblaze B2** : Stockage cloud
- **Docker** : Conteneurisation
- **Playit.gg** : Tunnel public
- **HTML/CSS/JS pur** : Interface (pas de framework)

## Licence

MIT License

## Auteurs

Créé avec ❤️ pour jouer à Minecraft entre amis sans prise de tête.
