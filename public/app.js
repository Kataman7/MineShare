let processing = false;

// Récupérer et afficher le statut du serveur
async function fetchStatus() {
    try {
        const response = await fetch('/api/status');
        const data = await response.json();
        
        updateServerStatus(data.running);
        updateLockStatus(data.locked, data.lockedBy);
        updateServerUrl(data.serverUrl);
        updateMessage(data.message, data.processing);
        updateButtons(data.processing, data.running);
        
    } catch (error) {
        console.error('Erreur:', error);
        showError('Erreur de connexion au serveur');
    }
}

// Mettre à jour le statut du serveur
function updateServerStatus(running) {
    const serverStatus = document.getElementById('server-status');
    if (running) {
        serverStatus.innerHTML = '🟢 En cours';
        serverStatus.className = 'status-value';
    } else {
        serverStatus.innerHTML = '🔴 Arrêté';
        serverStatus.className = 'status-value red';
    }
}

// Mettre à jour le statut du verrou
function updateLockStatus(locked, lockedBy) {
    const lockStatus = document.getElementById('lock-status');
    if (locked) {
        lockStatus.innerHTML = `🔒 Verrouillé par ${lockedBy}`;
        lockStatus.className = 'status-value yellow';
    } else {
        lockStatus.innerHTML = '🔓 Disponible';
        lockStatus.className = 'status-value';
    }
}

// Mettre à jour l'URL du serveur
function updateServerUrl(serverUrl) {
    const urlContainer = document.getElementById('url-container');
    if (serverUrl) {
        urlContainer.innerHTML = `
            <div class="url-box">
                <strong>Adresse:</strong><br>
                ${serverUrl}
            </div>
        `;
    } else {
        urlContainer.innerHTML = '';
    }
}

// Mettre à jour le message
function updateMessage(message, isProcessing) {
    const messageBox = document.getElementById('message-box');
    
    if (message) {
        if (isProcessing) {
            messageBox.innerHTML = '<span class="spinner"></span> ' + message;
        } else {
            messageBox.textContent = message;
        }
        messageBox.className = message.includes('Erreur') ? 'message-box error' : 'message-box';
    } else {
        messageBox.textContent = 'Prêt';
        messageBox.className = 'message-box';
    }
    
    processing = isProcessing;
}

// Mettre à jour l'état des boutons
function updateButtons(isProcessing, running) {
    document.getElementById('btn-start').disabled = isProcessing || running;
    document.getElementById('btn-stop').disabled = isProcessing || !running;
}

// Afficher une erreur
function showError(message) {
    const messageBox = document.getElementById('message-box');
    messageBox.textContent = message;
    messageBox.className = 'message-box error';
}

// Lancer le serveur
async function startServer() {
    if (processing) return;
    
    try {
        const response = await fetch('/api/start', { method: 'POST' });
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error);
        }
        
        fetchStatus();
    } catch (error) {
        alert('Erreur: ' + error.message);
    }
}

// Arrêter le serveur
async function stopServer() {
    if (processing) return;
    
    if (!confirm('Arrêter le serveur et sauvegarder sur B2 ?')) {
        return;
    }
    
    try {
        const response = await fetch('/api/stop', { method: 'POST' });
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error);
        }
        
        fetchStatus();
    } catch (error) {
        alert('Erreur: ' + error.message);
    }
}

// Attacher les événements aux boutons
document.getElementById('btn-start').addEventListener('click', startServer);
document.getElementById('btn-stop').addEventListener('click', stopServer);

// Rafraîchir toutes les 5 secondes
setInterval(fetchStatus, 5000);

// Premier chargement
fetchStatus();
