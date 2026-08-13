const express = require('express');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oidc');
const db = require('../db');

const router = express.Router();

// 1. Configure the Google OpenID Connect Strategy
passport.use(new GoogleStrategy({
    clientID: process.env['GOOGLE_CLIENT_ID'],
    clientSecret: process.env['GOOGLE_CLIENT_SECRET'],
    callbackURL: '/oauth2/redirect/google',
    scope: ['profile', 'email']
}, function verify(issuer, profile, cb) {
    // Check if federated credential exists for this Google ID
    db.get('SELECT * FROM federated_credentials WHERE provider = ? AND subject = ?', [
        issuer,
        profile.id
    ], function (err, row) {
        if (err) { return cb(err); }

        if (!row) {
            // User doesn't exist yet via Google -> Create user & federated credential
            db.run('INSERT INTO users (name, email) VALUES (?, ?)', [
                profile.displayName,
                profile.emails && profile.emails[0] ? profile.emails[0].value : null
            ], function (err) {
                if (err) { return cb(err); }

                const userId = this.lastID;
                db.run('INSERT INTO federated_credentials (user_id, provider, subject) VALUES (?, ?, ?)', [
                    userId,
                    issuer,
                    profile.id
                ], function (err) {
                    if (err) { return cb(err); }

                    const user = {
                        id: userId,
                        name: profile.displayName
                    };
                    return cb(null, user);
                });
            });
        } else {
            // User already exists -> Retrieve from users table
            db.get('SELECT * FROM users WHERE id = ?', [row.user_id], function (err, user) {
                if (err) { return cb(err); }
                if (!user) { return cb(null, false); }
                return cb(null, user);
            });
        }
    });
}));

// 2. Configure Session Serialization
passport.serializeUser(function (user, cb) {
    process.nextTick(function () {
        cb(null, { id: user.id, username: user.username, name: user.name });
    });
});

passport.deserializeUser(function (user, cb) {
    process.nextTick(function () {
        return cb(null, user);
    });
});

// 3. Define Auth Routes
router.get('/login', function (req, res, next) {
    res.render('login');
});

router.get('/login/federated/google', passport.authenticate('google'));

router.get('/oauth2/redirect/google', passport.authenticate('google', {
    successRedirect: '/',
    failureRedirect: '/login'
}));

router.post('/logout', function (req, res, next) {
    req.logout(function (err) {
        if (err) { return next(err); }
        res.redirect('/');
    });
});

module.exports = router;