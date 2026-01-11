"use strict";
const electron = require("electron");
const path = require("path");
const utils = require("@electron-toolkit/utils");
const Database = require("better-sqlite3");
const fs = require("fs");
const bcrypt = require("bcryptjs");
class DBManager {
  static instance;
  static getInstance() {
    if (!DBManager.instance) {
      DBManager.init();
    }
    return DBManager.instance;
  }
  static init() {
    const userDataPath = electron.app.getPath("userData");
    const dbDir = path.join(userDataPath, "databases");
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    const dbPath = path.join(dbDir, "gastos.db");
    console.log(`Initializing database at: ${dbPath}`);
    DBManager.instance = new Database(dbPath, { verbose: console.log });
    DBManager.runMigrations();
  }
  static runMigrations() {
    const db = DBManager.instance;
    db.pragma("foreign_keys = ON");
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
    `).run();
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
    `).run();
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
    `).run();
    db.prepare(`CREATE INDEX IF NOT EXISTS idx_history_date ON monthly_history(user_id, year, month)`).run();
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
    `).run();
    try {
      db.prepare("ALTER TABLE users ADD COLUMN last_active_date TEXT").run();
    } catch (e) {
    }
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
    `).run();
  }
}
const setupIPC = () => {
  const db = DBManager.getInstance();
  electron.ipcMain.handle("auth:get-users", () => {
    return db.prepare("SELECT id, username FROM users").all();
  });
  electron.ipcMain.handle("auth:register", async (_, data) => {
    const { username, pin, rootPassword, securityQuestions } = data;
    const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
    if (existing) throw new Error("El usuario ya existe");
    const pinHash = await bcrypt.hash(pin, 10);
    const rootHash = await bcrypt.hash(rootPassword, 10);
    const questionsJson = JSON.stringify(securityQuestions);
    const stmt = db.prepare(`
      INSERT INTO users (username, pin_hash, root_password_hash, security_questions)
      VALUES (?, ?, ?, ?)
    `);
    const info = stmt.run(username, pinHash, rootHash, questionsJson);
    return { id: info.lastInsertRowid, username };
  });
  electron.ipcMain.handle("auth:login", async (_, { username, pin }) => {
    const user = db.prepare("SELECT * FROM users WHERE username = ?").get(username);
    if (!user) throw new Error("Usuario no encontrado");
    const match = await bcrypt.compare(pin, user.pin_hash);
    if (!match) throw new Error("PIN incorrecto");
    return {
      id: user.id,
      username: user.username,
      current_income: user.current_income || 0,
      tithe_paid: user.tithe_paid || 0,
      tithe_enabled: user.tithe_enabled === void 0 ? 1 : user.tithe_enabled
    };
  });
  electron.ipcMain.handle("auth:verify-root", async (_, { username, password }) => {
    const user = db.prepare("SELECT root_password_hash FROM users WHERE username = ?").get(username);
    if (!user) throw new Error("Usuario no encontrado");
    const match = await bcrypt.compare(password, user.root_password_hash);
    return match;
  });
  electron.ipcMain.handle("data:update-income", (_, { userId, amount }) => {
    db.prepare("UPDATE users SET current_income = ? WHERE id = ?").run(amount, userId);
    return amount;
  });
  electron.ipcMain.handle("data:toggle-tithe-config", (_, { userId, enabled }) => {
    db.prepare("UPDATE users SET tithe_enabled = ? WHERE id = ?").run(enabled ? 1 : 0, userId);
    return enabled;
  });
  electron.ipcMain.handle("data:toggle-tithe", (_, { userId, isPaid }) => {
    db.prepare("UPDATE users SET tithe_paid = ? WHERE id = ?").run(isPaid ? 1 : 0, userId);
    return isPaid;
  });
  electron.ipcMain.handle("auth:get-questions", (_, username) => {
    const user = db.prepare("SELECT security_questions FROM users WHERE username = ?").get(username);
    if (!user) throw new Error("Usuario no encontrado");
    return JSON.parse(user.security_questions);
  });
  electron.ipcMain.handle("auth:verify-answers", (_, { username, answers }) => {
    const user = db.prepare("SELECT security_questions FROM users WHERE username = ?").get(username);
    if (!user) throw new Error("Usuario no encontrado");
    const storedQuestions = JSON.parse(user.security_questions);
    let correctCount = 0;
    if (answers.q1 && answers.q1.toLowerCase().trim() === storedQuestions.q1.toLowerCase().trim()) correctCount++;
    if (answers.q2 && answers.q2.toLowerCase().trim() === storedQuestions.q2.toLowerCase().trim()) correctCount++;
    if (answers.q3 && answers.q3.toLowerCase().trim() === storedQuestions.q3.toLowerCase().trim()) correctCount++;
    if (correctCount < 2) throw new Error(`Solo respondiste correctamente ${correctCount} de 3 preguntas.`);
    return true;
  });
  electron.ipcMain.handle("auth:reset-password", async (_, { username, answers, newPin, newRoot }) => {
    const user = db.prepare("SELECT security_questions FROM users WHERE username = ?").get(username);
    if (!user) throw new Error("Usuario no encontrado");
    const storedQuestions = JSON.parse(user.security_questions);
    let correctCount = 0;
    if (answers.q1 && answers.q1.toLowerCase().trim() === storedQuestions.q1.toLowerCase().trim()) correctCount++;
    if (answers.q2 && answers.q2.toLowerCase().trim() === storedQuestions.q2.toLowerCase().trim()) correctCount++;
    if (answers.q3 && answers.q3.toLowerCase().trim() === storedQuestions.q3.toLowerCase().trim()) correctCount++;
    if (correctCount < 2) throw new Error(`Solo respondiste correctamente ${correctCount} de 3 preguntas. Necesitas 2.`);
    const pinHash = await bcrypt.hash(newPin, 10);
    const rootHash = await bcrypt.hash(newRoot, 10);
    db.prepare("UPDATE users SET pin_hash = ?, root_password_hash = ? WHERE username = ?").run(pinHash, rootHash, username);
    return true;
  });
  electron.ipcMain.handle("data:get-expenses", (_, userId) => {
    return db.prepare("SELECT * FROM expense_templates WHERE user_id = ?").all(userId);
  });
  electron.ipcMain.handle("data:add-expense", (_, { userId, description, amount, is_percentage, category }) => {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const stmt = db.prepare(`
        INSERT INTO expense_templates (user_id, description, amount, is_percentage, category, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
    const info = stmt.run(userId, description, amount, is_percentage ? 1 : 0, category, today);
    return { id: info.lastInsertRowid, userId, description, amount, is_percentage, category, is_enabled: 1, created_at: today };
  });
  electron.ipcMain.handle("data:edit-expense", (_, { id, description, amount, is_percentage, category }) => {
    const stmt = db.prepare(`
            UPDATE expense_templates 
            SET description = ?, amount = ?, is_percentage = ?, category = ?
            WHERE id = ?
        `);
    stmt.run(description, amount, is_percentage ? 1 : 0, category, id);
    return { id, description, amount, is_percentage, category };
  });
  electron.ipcMain.handle("data:toggle-expense-paid", (_, { id, isPaid }) => {
    const stmt = db.prepare("UPDATE expense_templates SET is_paid = ? WHERE id = ?");
    stmt.run(isPaid ? 1 : 0, id);
    return isPaid;
  });
  electron.ipcMain.handle("data:delete-expense", (_, id) => {
    db.prepare("DELETE FROM expense_templates WHERE id = ?").run(id);
    return true;
  });
  const calculateDayBalance = (startIncome, expenses) => {
    let runningRemainder = startIncome;
    let totalExpenses = 0;
    expenses.forEach((exp) => {
      let deduction = 0;
      if (exp.is_percentage) {
        deduction = runningRemainder * (exp.amount / 100);
      } else {
        deduction = exp.amount;
      }
      runningRemainder -= deduction;
      totalExpenses += deduction;
    });
    return { totalExpenses, balance: startIncome - totalExpenses };
  };
  electron.ipcMain.handle("data:check-and-perform-reset", async (_, userId) => {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const user = db.prepare("SELECT current_income, last_active_date FROM users WHERE id = ?").get(userId);
    if (!user) return false;
    const lastActive = user.last_active_date;
    if (!lastActive) {
      db.prepare("UPDATE users SET last_active_date = ? WHERE id = ?").run(today, userId);
      return false;
    }
    if (lastActive === today) {
      return false;
    }
    console.log(`[Daily Reset] Detected change from ${lastActive} to ${today}. Archiving...`);
    const expenses = db.prepare("SELECT * FROM expense_templates WHERE user_id = ?").all(userId);
    const { totalExpenses, balance: carryOverBalance } = calculateDayBalance(user.current_income, expenses);
    const archiveAction = db.transaction(() => {
      db.prepare(`
                INSERT INTO daily_history (user_id, date, total_income, total_expenses, final_balance, data_json)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
        userId,
        lastActive,
        // We save it as the history OF the last active day
        user.current_income,
        totalExpenses,
        carryOverBalance,
        JSON.stringify(expenses)
      );
      db.prepare("DELETE FROM expense_templates WHERE user_id = ?").run(userId);
      db.prepare("UPDATE users SET current_income = ?, last_active_date = ? WHERE id = ?").run(carryOverBalance, today, userId);
    });
    archiveAction();
    return true;
  });
  electron.ipcMain.handle("data:manual-close-day", async (_, { userId }) => {
    const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    const user = db.prepare("SELECT current_income FROM users WHERE id = ?").get(userId);
    if (!user) return false;
    const expenses = db.prepare("SELECT * FROM expense_templates WHERE user_id = ?").all(userId);
    const { totalExpenses, balance: carryOverBalance } = calculateDayBalance(user.current_income, expenses);
    const archiveAction = db.transaction(() => {
      db.prepare(`
                INSERT INTO daily_history (user_id, date, total_income, total_expenses, final_balance, data_json)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
        userId,
        today,
        user.current_income,
        totalExpenses,
        carryOverBalance,
        JSON.stringify(expenses)
      );
      db.prepare("DELETE FROM expense_templates WHERE user_id = ?").run(userId);
      db.prepare("UPDATE users SET current_income = ?, last_active_date = ? WHERE id = ?").run(carryOverBalance, today, userId);
    });
    archiveAction();
    return { success: true, newIncome: carryOverBalance };
  });
  electron.ipcMain.handle("data:get-history", (_, { userId, month, year }) => {
    let query = "SELECT * FROM daily_history WHERE user_id = ?";
    const params = [userId];
    if (month && year) {
      query += " AND strftime('%m', date) = ? AND strftime('%Y', date) = ?";
      params.push(String(month).padStart(2, "0"), String(year));
    }
    query += " ORDER BY date DESC";
    return db.prepare(query).all(...params);
  });
  electron.ipcMain.on("app:quit", () => {
    const { app } = require("electron");
    app.quit();
  });
  electron.ipcMain.handle("app:backup-db", () => {
    const { app } = require("electron");
    const fs2 = require("fs");
    const path2 = require("path");
    const source = db.name;
    const dest = path2.join(app.getPath("desktop"), `gasto_control_backup_${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}.db`);
    try {
      fs2.copyFileSync(source, dest, fs2.constants.COPYFILE_FICLONE);
      return { success: true, path: dest };
    } catch (error) {
      console.error("Backup failed:", error);
      return { success: false, error: error.message };
    }
  });
  electron.ipcMain.handle("data:get-savings", (_, userId) => {
    return db.prepare("SELECT * FROM savings_goals WHERE user_id = ?").all(userId);
  });
  electron.ipcMain.handle("data:add-saving", (_, { userId, name, target_amount, current_amount, icon }) => {
    const stmt = db.prepare(`
            INSERT INTO savings_goals (user_id, name, target_amount, current_amount, icon)
            VALUES (?, ?, ?, ?, ?)
        `);
    const info = stmt.run(userId, name, target_amount, current_amount || 0, icon);
    return {
      id: info.lastInsertRowid,
      userId,
      name,
      target_amount,
      current_amount: current_amount || 0,
      icon
    };
  });
  electron.ipcMain.handle("data:update-saving", (_, { id, name, target_amount, current_amount, icon }) => {
    const stmt = db.prepare(`
            UPDATE savings_goals 
            SET name = ?, target_amount = ?, current_amount = ?, icon = ?
            WHERE id = ?
        `);
    stmt.run(name, target_amount, current_amount, icon, id);
    return { id, name, target_amount, current_amount, icon };
  });
  electron.ipcMain.handle("data:delete-saving", (_, id) => {
    db.prepare("DELETE FROM savings_goals WHERE id = ?").run(id);
    return true;
  });
};
function createWindow() {
  const mainWindow = new electron.BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "../preload/index.js"),
      sandbox: false
    },
    fullscreen: true
  });
  mainWindow.on("ready-to-show", () => {
    mainWindow.show();
  });
  mainWindow.webContents.setWindowOpenHandler((details) => {
    electron.shell.openExternal(details.url);
    return { action: "deny" };
  });
  if (utils.is.dev && process.env["ELECTRON_RENDERER_URL"]) {
    mainWindow.loadURL(process.env["ELECTRON_RENDERER_URL"]);
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }
}
electron.app.whenReady().then(() => {
  utils.electronApp.setAppUserModelId("com.electron");
  electron.app.on("browser-window-created", (_, window) => {
    utils.optimizer.watchWindowShortcuts(window);
  });
  electron.ipcMain.on("ping", () => console.log("pong"));
  setupIPC();
  createWindow();
  electron.app.on("activate", () => {
    if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
  }
});
