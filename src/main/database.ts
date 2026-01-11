import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import { mkdirSync, existsSync } from 'fs'

export class DBManager {
  private static instance: Database.Database

  public static getInstance(): Database.Database {
    if (!DBManager.instance) {
      DBManager.init()
    }
    return DBManager.instance
  }

  public static init(): void {
    const userDataPath = app.getPath('userData')
    const dbDir = join(userDataPath, 'databases')

    if (!existsSync(dbDir)) {
      mkdirSync(dbDir, { recursive: true })
    }

    const dbPath = join(dbDir, 'gastos.db')

    console.log(`Initializing database at: ${dbPath}`)

    DBManager.instance = new Database(dbPath, { verbose: console.log })

    DBManager.runMigrations()
  }

  private static runMigrations(): void {
    const db = DBManager.instance

    // Enable foreign keys
    db.pragma('foreign_keys = ON')

    // 1. Users Table
    db.prepare(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        pin_hash TEXT,
        root_password_hash TEXT,
        security_questions TEXT,
        current_income REAL DEFAULT 0,
        tithe_paid INTEGER DEFAULT 0,
        tithe_enabled INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `).run()

    // 2. Expenses/Templates Table (Current Month Config)
    db.prepare(`
      CREATE TABLE IF NOT EXISTS expense_templates (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        description TEXT NOT NULL,
        amount REAL NOT NULL,
        is_percentage BOOLEAN DEFAULT 0,
        category TEXT DEFAULT 'General',
        is_enabled BOOLEAN DEFAULT 1,
        is_paid INTEGER DEFAULT 0,
        created_at DATE DEFAULT CURRENT_DATE,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `).run()

    // 3. Monthly History (Snapshots)
    db.prepare(`
      CREATE TABLE IF NOT EXISTS monthly_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        month INTEGER NOT NULL,
        year INTEGER NOT NULL,
        total_income REAL NOT NULL,
        tithe_amount REAL,
        total_expenses REAL,
        final_balance REAL,
        data_json TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `).run()

    // Indexes
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_history_date ON monthly_history(user_id, year, month)`).run()

    // 4. Daily History (For 'Reset Day' Logic)
    db.prepare(`
      CREATE TABLE IF NOT EXISTS daily_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        date TEXT NOT NULL,
        total_income REAL NOT NULL,
        total_expenses REAL NOT NULL,
        final_balance REAL NOT NULL,
        data_json TEXT, 
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `).run()

    // 5. Add last_active_date to users (Migration)
    try {
      db.prepare('ALTER TABLE users ADD COLUMN last_active_date TEXT').run()
    } catch (e) {
      // Column likely exists
    }

    // 6. Savings Goals (Metas de Ahorro)
    db.prepare(`
      CREATE TABLE IF NOT EXISTS savings_goals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        target_amount REAL,
        current_amount REAL DEFAULT 0,
        icon TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `).run()
  }
}
