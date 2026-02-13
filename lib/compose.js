const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);

async function startMinecraftServer(playitToken) {
  // Passer toutes les variables d'environnement nécessaires
  const env = {
    ...process.env,
    PLAYIT_TOKEN: playitToken,
    SERVER_DIR: process.env.SERVER_DIR || '/server',
    MC_TYPE: process.env.MC_TYPE || 'PAPER',
    MC_VERSION: process.env.MC_VERSION || 'LATEST',
    MC_MEMORY: process.env.MC_MEMORY || '4G',
    MC_DIFFICULTY: process.env.MC_DIFFICULTY || 'normal',
    MC_GAMEMODE: process.env.MC_GAMEMODE || 'survival',
    MC_MAX_PLAYERS: process.env.MC_MAX_PLAYERS || '20',
    MC_VIEW_DISTANCE: process.env.MC_VIEW_DISTANCE || '10',
    MC_ENABLE_COMMAND_BLOCK: process.env.MC_ENABLE_COMMAND_BLOCK || 'false',
    MC_PVP: process.env.MC_PVP || 'true',
    MC_MOTD: process.env.MC_MOTD || 'Un serveur Minecraft MineShare',
    MC_SEED: process.env.MC_SEED || '',
    MC_LEVEL_TYPE: process.env.MC_LEVEL_TYPE || 'DEFAULT',
    MC_WHITELIST: process.env.MC_WHITELIST || 'false',
    MC_ONLINE_MODE: process.env.MC_ONLINE_MODE || 'true',
    MC_MODRINTH_PROJECTS: process.env.MC_MODRINTH_PROJECTS || '',
    MC_CURSEFORGE_FILES: process.env.MC_CURSEFORGE_FILES || ''
  };
  
  await execPromise('docker compose -f docker-compose.minecraft.yml up -d', { 
    cwd: '/app',
    env: env
  });
}

async function stopMinecraftServer() {
  await execPromise('docker compose -f docker-compose.minecraft.yml down', { cwd: '/app' });
}

module.exports = { startMinecraftServer, stopMinecraftServer };
