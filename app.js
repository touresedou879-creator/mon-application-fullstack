const BASE_URL = 'http://localhost:3000/api';

const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');
const authForm = document.getElementById('auth-form');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const registerBtn = document.getElementById('register-btn');
const logoutBtn = document.getElementById('logout-btn');
const authMessage = document.getElementById('auth-message');
const welcomeUser = document.getElementById('welcome-user');

const form = document.getElementById('note-form');
const titleInput = document.getElementById('note-title');
const contentInput = document.getElementById('note-content');
const notesList = document.getElementById('notes-list');

function verifierConnexion() {
    const token = localStorage.getItem('token');
    const username = localStorage.getItem('username');

    if (token) {
        authSection.style.display = 'none';
        appSection.style.display = 'block';
        welcomeUser.textContent = `Connecté : ${username}`;
        chargerNotes();
    } else {
        authSection.style.display = 'block';
        appSection.style.display = 'none';
    }
}

// Inscription avec gestion d'erreur visible
registerBtn.addEventListener('click', async function() {
    const username = usernameInput.value.trim();
    const password = passwordInput.value.trim();
    if (!username || !password) {
        authMessage.style.color = '#ef4444';
        authMessage.textContent = 'Veuillez remplir un nom et un mot de passe.';
        return;
    }

    try {
        authMessage.textContent = 'Création du compte en cours...';
        const reponse = await fetch(`${BASE_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await reponse.json();
        authMessage.style.color = reponse.ok ? '#16a34a' : '#ef4444';
        authMessage.textContent = data.message;
    } catch (erreur) {
        authMessage.style.color = '#ef4444';
        authMessage.textContent = 'Erreur : le serveur Backend (node server.js) est éteint !';
    }
});

// Connexion avec gestion d'erreur visible
authForm.addEventListener('submit', async function(event) {
    event.preventDefault();
    try {
        const reponse = await fetch(`${BASE_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                username: usernameInput.value,
                password: passwordInput.value
            })
        });
        const data = await reponse.json();

        if (reponse.ok) {
            localStorage.setItem('token', data.token);
            localStorage.setItem('username', data.username);
            authForm.reset();
            authMessage.textContent = '';
            verifierConnexion();
        } else {
            authMessage.style.color = '#ef4444';
            authMessage.textContent = data.message;
        }
    } catch (erreur) {
        authMessage.style.color = '#ef4444';
        authMessage.textContent = 'Erreur : impossible de joindre le serveur Backend !';
    }
});

logoutBtn.addEventListener('click', function() {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    verifierConnexion();
});

function getHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`
    };
}

function afficherNote(note) {
    const noteCard = document.createElement('div');
    noteCard.classList.add('note-card');

    noteCard.innerHTML = `
        <h3>${note.titre}</h3>
        <p>${note.contenu}</p>
        <div class="card-actions">
            <button class="edit-btn">Modifier</button>
            <button class="delete-btn">Supprimer</button>
        </div>
    `;

    noteCard.querySelector('.edit-btn').addEventListener('click', async function() {
        const nouveauTitre = prompt('Nouveau titre :', note.titre);
        if (!nouveauTitre || !nouveauTitre.trim()) return;
        const nouveauContenu = prompt('Nouveau contenu :', note.contenu);
        if (!nouveauContenu || !nouveauContenu.trim()) return;

        const reponse = await fetch(`${BASE_URL}/notes/${note.id}`, {
            method: 'PUT',
            headers: getHeaders(),
            body: JSON.stringify({ titre: nouveauTitre, contenu: nouveauContenu })
        });
        if (reponse.ok) chargerNotes();
    });

    noteCard.querySelector('.delete-btn').addEventListener('click', async function() {
        await fetch(`${BASE_URL}/notes/${note.id}`, {
            method: 'DELETE',
            headers: getHeaders()
        });
        noteCard.remove();
    });

    notesList.appendChild(noteCard);
}

async function chargerNotes() {
    const reponse = await fetch(`${BASE_URL}/notes`, { headers: getHeaders() });
    if (reponse.status === 403) {
        localStorage.removeItem('token');
        verifierConnexion();
        return;
    }
    const notes = await reponse.json();
    notesList.innerHTML = '';
    notes.forEach(note => afficherNote(note));
}

form.addEventListener('submit', async function(event) {
    event.preventDefault();
    const reponse = await fetch(`${BASE_URL}/notes`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({
            titre: titleInput.value,
            contenu: contentInput.value
        })
    });
    if (reponse.ok) {
        form.reset();
        chargerNotes();
    }
});

verifierConnexion();