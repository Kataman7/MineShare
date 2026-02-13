const express = require('express');
const path = require('path');

const { B2Manager, compressDirectory, extractArchive } = require('./lib/b2');
const { isMinecraftRunning, getPlayitUrl } = require('./lib/docker');
const { startMinecraftServer, stopMinecraftServer } = require('./lib/compose');

// Configuration depuis variables d'environnement
const config = {
  b2KeyId: process.env.B2_KEY_ID,
  b2ApplicationKey: process.env.B2_APPLICATION_KEY,
  b2Bucket: process.env.B2_BUCKET,
  playitToken: process.env.PLAYIT_TOKEN,
  playitTunnelUrl: process.env.PLAYIT_TUNNEL_URL || null,
  username: process.env.USERNAME || 'unknown',
  serverDir: path.join(__dirname, 'server'),
  containerName: process.env.CONTAINER_NAME || 'minecraft-server'
};

// Vérifier que les variables nécessaires sont définies
if (!config.b2KeyId || !config.b2ApplicationKey || !config.b2Bucket || !config.playitToken) {
  console.error('❌ Erreur: Variables d\'environnement manquantes');
  console.error('Vérifiez que .env contient: B2_KEY_ID, B2_APPLICATION_KEY, B2_BUCKET, PLAYIT_TOKEN');
  process.exit(1);
}

// Initialiser Express
const app = express();
app.use(express.json());
app.use(express.static('public'));

// Initialiser B2
const b2Manager = new B2Manager(
  config.b2KeyId,
  config.b2ApplicationKey,
  config.b2Bucket
);

// État global du serveur
let serverStatus = {
  running: false,
  locked: false,
  lockedBy: null,
  lockSince: null,
  serverUrl: null,
  message: '',
  processing: false
};

// GET /api/status - Récupérer le statut
app.get('/api/status', async (req, res) => {
  try {
    // Vérifier si Minecraft tourne
    serverStatus.running = await isMinecraftRunning();

    // Vérifier le lock sur B2
    await b2Manager.authorize();
    const lockResult = await b2Manager.checkLock();
    serverStatus.locked = lockResult.locked;
    
    if (lockResult.locked) {
      serverStatus.lockedBy = lockResult.data.locked_by;
      serverStatus.lockSince = lockResult.data.since;
    } else {
      serverStatus.lockedBy = null;
      serverStatus.lockSince = null;
    }

    // Récupérer l'URL Playit si le serveur tourne
    if (serverStatus.running) {
      // Utiliser l'URL du .env si elle existe, sinon tenter de la récupérer depuis Docker
      serverStatus.serverUrl = config.playitTunnelUrl || await getPlayitUrl();
    } else {
      serverStatus.serverUrl = null;
    }

    res.json(serverStatus);
  } catch (error) {
    console.error('Erreur status:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /api/start - Démarrer le serveur
app.post('/api/start', async (req, res) => {
  if (serverStatus.processing) {
    return res.status(400).json({ error: 'Une opération est déjà en cours' });
  }

  serverStatus.processing = true;
  serverStatus.message = 'Démarrage en cours...';

  try {
    // Vérifier le lock
    await b2Manager.authorize();
    const lockResult = await b2Manager.checkLock();
    
    if (lockResult.locked) {
      throw new Error('Serveur déjà verrouillé par ' + lockResult.data.locked_by);
    }

    // Acquérir le lock
    serverStatus.message = 'Acquisition du verrou...';
    await b2Manager.acquireLock(config.username);
    serverStatus.locked = true;

    // Télécharger depuis B2
    serverStatus.message = 'Téléchargement depuis B2...';
    const zipPath = '/tmp/server.zip';
    const hasServer = await b2Manager.downloadLatestServer(zipPath);

    if (hasServer) {
      // Extraire
      serverStatus.message = 'Extraction...';
      await extractArchive(zipPath, config.serverDir);
      const fs = require('fs');
      fs.unlinkSync(zipPath);
    }

    // Démarrer Docker Compose
    serverStatus.message = 'Démarrage des conteneurs...';
    await startMinecraftServer(config.playitToken);

    serverStatus.running = true;
    serverStatus.message = 'Serveur démarré !';
    serverStatus.processing = false;

    res.json({ success: true, message: 'Serveur démarré avec succès' });
  } catch (error) {
    console.error('Erreur start:', error);
    
    // Si une erreur survient après l'acquisition du lock, le libérer
    if (serverStatus.locked) {
      try {
        await b2Manager.authorize();
        await b2Manager.releaseLock();
        serverStatus.locked = false;
        console.log('⚠️  Verrou libéré suite à l\'erreur');
      } catch (releaseErr) {
        console.error('❌ Erreur lors de la libération du verrou:', releaseErr.message);
      }
    }
    
    serverStatus.processing = false;
    serverStatus.message = 'Erreur: ' + error.message;
    res.status(500).json({ error: error.message });
  }
});

// POST /api/stop - Arrêter le serveur
app.post('/api/stop', async (req, res) => {
  if (serverStatus.processing) {
    return res.status(400).json({ error: 'Une opération est déjà en cours' });
  }

  serverStatus.processing = true;
  serverStatus.message = 'Arrêt en cours...';

  try {
    // Arrêter Docker
    serverStatus.message = 'Arrêt des conteneurs...';
    await stopMinecraftServer();

    // Compresser
    serverStatus.message = 'Compression...';
    const zipPath = '/tmp/server_upload.zip';
    await compressDirectory(config.serverDir, zipPath);

    // Upload vers B2
    serverStatus.message = 'Upload vers B2...';
    await b2Manager.authorize();
    await b2Manager.uploadServer(zipPath);
    const fs = require('fs');
    fs.unlinkSync(zipPath);

    // Libérer le lock
    serverStatus.message = 'Libération du verrou...';
    await b2Manager.releaseLock();

    serverStatus.running = false;
    serverStatus.locked = false;
    serverStatus.serverUrl = null;
    serverStatus.message = 'Serveur arrêté !';
    serverStatus.processing = false;

    res.json({ success: true, message: 'Serveur arrêté avec succès' });
  } catch (error) {
    console.error('Erreur stop:', error);
    serverStatus.processing = false;
    serverStatus.message = 'Erreur: ' + error.message;
    res.status(500).json({ error: error.message });
  }
});

// POST /api/force-unlock - Forcer la libération du verrou (commande d'urgence)
app.post('/api/force-unlock', async (req, res) => {
  try {
    await b2Manager.authorize();
    await b2Manager.releaseLock();
    
    serverStatus.locked = false;
    serverStatus.lockedBy = null;
    serverStatus.lockSince = null;
    
    console.log('⚠️  Verrou forcé à être libéré');
    res.json({ success: true, message: 'Verrou libéré de force' });
  } catch (error) {
    console.error('Erreur force-unlock:', error);
    res.status(500).json({ error: error.message });
  }
});

// Fonction de nettoyage lors de l'arrêt
async function cleanup() {
  console.log('\n🧹 Nettoyage en cours...');
  
  if (serverStatus.locked) {
    try {
      await b2Manager.authorize();
      await b2Manager.releaseLock();
      console.log('✅ Verrou libéré');
    } catch (err) {
      console.error('❌ Erreur lors de la libération du verrou:', err.message);
    }
  }
  
  process.exit(0);
}

// Gestionnaires de signaux pour nettoyer proprement
process.on('SIGTERM', async () => {
  console.log('⚠️  Signal SIGTERM reçu');
  await cleanup();
});

process.on('SIGINT', async () => {
  console.log('⚠️  Signal SIGINT reçu (Ctrl+C)');
  await cleanup();
});

process.on('uncaughtException', async (err) => {
  console.error('❌ Exception non gérée:', err);
  await cleanup();
});

process.on('unhandledRejection', async (reason, promise) => {
  console.error('❌ Promesse rejetée non gérée:', reason);
  await cleanup();
});

// Démarrer le serveur web
const PORT = 8080;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ MineShare Web UI démarré sur http://localhost:${PORT}`);
  console.log(`👤 Utilisateur: ${config.username}`);
  console.log(`📦 Bucket B2: ${config.b2Bucket}`);
});
