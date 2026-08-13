const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Connect to SQLite database file (creates todos.db if it doesn't exist)
const db = new sqlite3.Database(path.join(__dirname, 'todos.db'));

db.serialize(() => {
    // 1. Users Table
    db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT,
      name TEXT,
      email TEXT,
      email_verified INTEGER
    )
  `);

    // 2. Federated Credentials Table (Links Google Account to User)
    db.run(`
    CREATE TABLE IF NOT EXISTS federated_credentials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      provider TEXT NOT NULL,
      subject TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users (id),
      UNIQUE (provider, subject)
    )
  `);

    // 3. Todos Table
    db.run(`
    CREATE TABLE IF NOT EXISTS todos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      completed INTEGER DEFAULT 0,
      FOREIGN KEY (owner_id) REFERENCES users (id)
    )
  `);
});

module.exports = db;