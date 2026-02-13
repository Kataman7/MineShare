const Docker = require('dockerode');
const docker = new Docker({ socketPath: '/var/run/docker.sock' });

async function isMinecraftRunning() {
  const containers = await docker.listContainers({ all: true });
  const minecraftContainer = containers.find(c => c.Names.includes('/minecraft-server'));
  return minecraftContainer && minecraftContainer.State === 'running';
}

async function getPlayitUrl() {
  try {
    const containers = await docker.listContainers({ all: true });
    const playitContainer = containers.find(c => c.Names.includes('/playit-tunnel'));
    
    if (!playitContainer || playitContainer.State !== 'running') {
      return null;
    }

    const container = docker.getContainer(playitContainer.Id);
    const logs = await container.logs({
      stdout: true,
      stderr: true,
      tail: 100
    });
    
    const logText = logs.toString();
    
    // Chercher différents patterns pour l'URL
    // Playit affiche souvent: "Tunnel URL: ..." ou juste l'URL directement
    const patterns = [
      /https?:\/\/[a-zA-Z0-9.-]+\.playit\.gg(?::[0-9]+)?/,
      /Address:\s*(https?:\/\/[^\s]+)/,
      /URL:\s*(https?:\/\/[^\s]+)/,
      /https?:\/\/[^\s]+/
    ];
    
    for (const pattern of patterns) {
      const match = logText.match(pattern);
      if (match) {
        return match[1] || match[0];
      }
    }
    
    return null;
  } catch (err) {
    console.error('Erreur récupération URL Playit:', err);
    return null;
  }
}

module.exports = { isMinecraftRunning, getPlayitUrl };
