const express = require('express');
const cors = require('cors');
const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = 3000;
const SECRET_JWT = 'mon_secret_litteraire_ultra_securise_2026';

app.use(cors());
app.use(express.json());

// 1. CONNEXION ET TABLES SQL
const db = new Database('bibliotheque.db');

db.exec(`
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        titre TEXT NOT NULL,
        contenu TEXT NOT NULL,
        date_creation DATETIME DEFAULT CURRENT_TIMESTAMP
    );
`);

// 2. ROUTES PUBLIQUES (INSCRIPTION & CONNEXION)
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    const motDePasseHache = bcrypt.hashSync(password, 10);

    try {
        db.prepare('INSERT INTO users (username, password) VALUES (?, ?)').run(username, motDePasseHache);
        res.status(201).json({ message: 'Compte créé ! Vous pouvez maintenant vous connecter.' });
    } catch (erreur) {
        res.status(400).json({ message: 'Ce nom d’utilisateur existe déjà.' });
    }
});

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ message: 'Identifiant ou mot de passe incorrect.' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, SECRET_JWT, { expiresIn: '24h' });
    res.json({ token, username: user.username });
});

// 3. LE GARDIEN (MIDDLEWARE JWT)
function verifierToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(403).json({ message: 'Accès refusé.' });

    jwt.verify(token, SECRET_JWT, (err, user) => {
        if (err) return res.status(403).json({ message: 'Session expirée.' });
        req.user = user;
        next();
    });
}

// 4. ROUTES PROTÉGÉES DES NOTES
app.get('/api/notes', verifierToken, (req, res) => {
    const notes = db.prepare('SELECT * FROM notes ORDER BY id DESC').all();
    res.json(notes);
});

app.post('/api/notes', verifierToken, (req, res) => {
    const { titre, contenu } = req.body;
    const info = db.prepare('INSERT INTO notes (titre, contenu) VALUES (?, ?)').run(titre, contenu);
    res.status(201).json({ id: info.lastInsertRowid, titre, contenu });
});

app.put('/api/notes/:id', verifierToken, (req, res) => {
    const { titre, contenu } = req.body;
    const id = Number(req.params.id);
    const info = db.prepare('UPDATE notes SET titre = ?, contenu = ? WHERE id = ?').run(titre, contenu, id);

    if (info.changes === 0) return res.status(404).json({ message: 'Note introuvable' });
    res.json({ id, titre, contenu });
});

app.delete('/api/notes/:id', verifierToken, (req, res) => {
    const id = Number(req.params.id);
    db.prepare('DELETE FROM notes WHERE id = ?').run(id);
    res.json({ message: 'Note supprimée' });
});

app.listen(PORT, () => {
    console.log(`🔒 Serveur Sécurisé + SQL actifs sur http://localhost:${PORT}`);
});
