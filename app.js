require('dotenv').config();

const express = require('express');
const path = require('path');
const session = require('express-session');
const SQLiteStore = require('connect-sqlite3')(session);
const passport = require('passport');

const authRouter = require('./routes/auth');
const db = require('./db');

const app = express();

// View Engine Setup (EJS)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

// Session Configuration (Matches Passport Tutorial)
app.use(session({
    secret: process.env.SESSION_SECRET || 'keyboard cat',
    resave: false,
    saveUninitialized: false,
    store: new SQLiteStore({ db: 'sessions.db', dir: './' })
}));

// Initialize Passport Session
app.use(passport.authenticate('session'));

// Auth Routes
app.use('/', authRouter);

// Main To-Do Routes
app.get('/', (req, res, next) => {
    if (!req.user) {
        return res.render('home');
    }

    db.all('SELECT * FROM todos WHERE owner_id = ?', [req.user.id], (err, rows) => {
        if (err) { return next(err); }
        res.render('index', { user: req.user, todos: rows });
    });
});

app.post('/todos', (req, res, next) => {
    if (!req.user) { return res.sendStatus(401); }

    const title = req.body.title ? req.body.title.trim() : '';
    if (!title) { return res.redirect('/'); }

    db.run('INSERT INTO todos (owner_id, title, completed) VALUES (?, ?, ?)', [
        req.user.id,
        title,
        0
    ], (err) => {
        if (err) { return next(err); }
        res.redirect('/');
    });
});

app.post('/todos/:id/toggle', (req, res, next) => {
    if (!req.user) { return res.sendStatus(401); }

    db.run('UPDATE todos SET completed = NOT completed WHERE id = ? AND owner_id = ?', [
        req.params.id,
        req.user.id
    ], (err) => {
        if (err) { return next(err); }
        res.redirect('/');
    });
});

app.post('/todos/:id/delete', (req, res, next) => {
    if (!req.user) { return res.sendStatus(401); }

    db.run('DELETE FROM todos WHERE id = ? AND owner_id = ?', [
        req.params.id,
        req.user.id
    ], (err) => {
        if (err) { return next(err); }
        res.redirect('/');
    });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});