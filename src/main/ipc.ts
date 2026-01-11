import { ipcMain } from 'electron'
import { DBManager } from './database'
import bcrypt from 'bcryptjs'

export const setupIPC = (): void => {
    const db = DBManager.getInstance()

    // --- AUTH METHODS ---

    // Get all users (for login selection)
    ipcMain.handle('auth:get-users', () => {
        return db.prepare('SELECT id, username FROM users').all()
    })

    // Register new user
    ipcMain.handle('auth:register', async (_, data) => {
        const { username, pin, rootPassword, securityQuestions } = data

        // Check if user exists
        const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username)
        if (existing) throw new Error('El usuario ya existe')

        // Hash passwords
        const pinHash = await bcrypt.hash(pin, 10)
        const rootHash = await bcrypt.hash(rootPassword, 10)
        const questionsJson = JSON.stringify(securityQuestions)

        const stmt = db.prepare(`
      INSERT INTO users (username, pin_hash, root_password_hash, security_questions)
      VALUES (?, ?, ?, ?)
    `)

        const info = stmt.run(username, pinHash, rootHash, questionsJson)
        return { id: info.lastInsertRowid, username }
    })

    // Login
    ipcMain.handle('auth:login', async (_, { username, pin }) => {
        const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as any
        if (!user) throw new Error('Usuario no encontrado')

        const match = await bcrypt.compare(pin, user.pin_hash)
        if (!match) throw new Error('PIN incorrecto')

        // Return user info sans sensitive data
        return {
            id: user.id,
            username: user.username,
            current_income: user.current_income || 0,
            tithe_paid: user.tithe_paid || 0,
            tithe_enabled: user.tithe_enabled === undefined ? 1 : user.tithe_enabled
        }
    })

    // Verify Root Password
    ipcMain.handle('auth:verify-root', async (_, { username, password }) => {
        const user = db.prepare('SELECT root_password_hash FROM users WHERE username = ?').get(username) as any
        if (!user) throw new Error('Usuario no encontrado')

        const match = await bcrypt.compare(password, user.root_password_hash)
        return match
    })


    // Update Income
    ipcMain.handle('data:update-income', (_, { userId, amount }) => {
        db.prepare('UPDATE users SET current_income = ? WHERE id = ?').run(amount, userId)
        return amount
    })

    // Toggle Tithe Generated Config
    ipcMain.handle('data:toggle-tithe-config', (_, { userId, enabled }) => {
        db.prepare('UPDATE users SET tithe_enabled = ? WHERE id = ?').run(enabled ? 1 : 0, userId)
        return enabled
    })

    // Toggle Tithe Paid
    ipcMain.handle('data:toggle-tithe', (_, { userId, isPaid }) => {
        db.prepare('UPDATE users SET tithe_paid = ? WHERE id = ?').run(isPaid ? 1 : 0, userId)
        return isPaid
    })

    // Recovery: Get Questions
    ipcMain.handle('auth:get-questions', (_, username) => {
        const user = db.prepare('SELECT security_questions FROM users WHERE username = ?').get(username) as any
        if (!user) throw new Error('Usuario no encontrado')
        return JSON.parse(user.security_questions)
    })

    // Recovery: Verify answers (Intermediate Step)
    ipcMain.handle('auth:verify-answers', (_, { username, answers }) => {
        const user = db.prepare('SELECT security_questions FROM users WHERE username = ?').get(username) as any
        if (!user) throw new Error('Usuario no encontrado')

        const storedQuestions = JSON.parse(user.security_questions)
        let correctCount = 0
        if (answers.q1 && answers.q1.toLowerCase().trim() === storedQuestions.q1.toLowerCase().trim()) correctCount++
        if (answers.q2 && answers.q2.toLowerCase().trim() === storedQuestions.q2.toLowerCase().trim()) correctCount++
        if (answers.q3 && answers.q3.toLowerCase().trim() === storedQuestions.q3.toLowerCase().trim()) correctCount++

        if (correctCount < 2) throw new Error(`Solo respondiste correctamente ${correctCount} de 3 preguntas.`)

        return true
    })

    // Recovery: Reset (Final Step)
    ipcMain.handle('auth:reset-password', async (_, { username, answers, newPin, newRoot }) => {
        const user = db.prepare('SELECT security_questions FROM users WHERE username = ?').get(username) as any
        if (!user) throw new Error('Usuario no encontrado')

        const storedQuestions = JSON.parse(user.security_questions)

        // Very basic check: Exact match capability. 
        // In a real app we might hash answers, but for this local requested scope:
        // "si acierta 2 de 3"

        let correctCount = 0
        if (answers.q1 && answers.q1.toLowerCase().trim() === storedQuestions.q1.toLowerCase().trim()) correctCount++
        if (answers.q2 && answers.q2.toLowerCase().trim() === storedQuestions.q2.toLowerCase().trim()) correctCount++
        if (answers.q3 && answers.q3.toLowerCase().trim() === storedQuestions.q3.toLowerCase().trim()) correctCount++

        if (correctCount < 2) throw new Error(`Solo respondiste correctamente ${correctCount} de 3 preguntas. Necesitas 2.`)

        // Reset Credentials
        const pinHash = await bcrypt.hash(newPin, 10)
        const rootHash = await bcrypt.hash(newRoot, 10)

        db.prepare('UPDATE users SET pin_hash = ?, root_password_hash = ? WHERE username = ?')
            .run(pinHash, rootHash, username)

        return true
    })

    // --- EXPENSES ---
    ipcMain.handle('data:get-expenses', (_, userId) => {
        // Returns 1 (true) or 0 (false) for booleans from SQLite
        return db.prepare('SELECT * FROM expense_templates WHERE user_id = ?').all(userId)
    })

    ipcMain.handle('data:add-expense', (_, { userId, description, amount, is_percentage, category }) => {
        const today = new Date().toISOString().split('T')[0]
        const stmt = db.prepare(`
        INSERT INTO expense_templates (user_id, description, amount, is_percentage, category, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
        const info = stmt.run(userId, description, amount, is_percentage ? 1 : 0, category, today)
        return { id: info.lastInsertRowid, userId, description, amount, is_percentage, category, is_enabled: 1, created_at: today }
    })

    ipcMain.handle('data:edit-expense', (_, { id, description, amount, is_percentage, category }) => {
        const stmt = db.prepare(`
            UPDATE expense_templates 
            SET description = ?, amount = ?, is_percentage = ?, category = ?
            WHERE id = ?
        `)
        stmt.run(description, amount, is_percentage ? 1 : 0, category, id)
        return { id, description, amount, is_percentage, category }
    })

    ipcMain.handle('data:toggle-expense-paid', (_, { id, isPaid }) => {
        const stmt = db.prepare('UPDATE expense_templates SET is_paid = ? WHERE id = ?')
        stmt.run(isPaid ? 1 : 0, id)
        return isPaid
    })

    ipcMain.handle('data:delete-expense', (_, id) => {
        db.prepare('DELETE FROM expense_templates WHERE id = ?').run(id)
        return true
    })

    // --- HELPER: Sequential Expense Calculation ---
    // (Matches frontend logic to handle percentage dependencies correctly)
    const calculateDayBalance = (startIncome: number, expenses: any[]): { totalExpenses: number, balance: number } => {
        let runningRemainder = startIncome
        let totalExpenses = 0

        expenses.forEach(exp => {
            let deduction = 0
            if (exp.is_percentage) {
                deduction = runningRemainder * (exp.amount / 100)
            } else {
                deduction = exp.amount
            }
            runningRemainder -= deduction
            totalExpenses += deduction
        })

        return { totalExpenses, balance: startIncome - totalExpenses }
    }

    // --- DAILY RESET SYSTEM ---
    ipcMain.handle('data:check-and-perform-reset', async (_, userId) => {
        const today = new Date().toISOString().split('T')[0]

        // Get user info to check date and snapshot data
        const user = db.prepare('SELECT current_income, last_active_date FROM users WHERE id = ?').get(userId) as any
        if (!user) return false

        const lastActive = user.last_active_date

        // First run or migration: Set today as active and skip reset
        if (!lastActive) {
            db.prepare('UPDATE users SET last_active_date = ? WHERE id = ?').run(today, userId)
            return false
        }

        // Same day? Do nothing
        if (lastActive === today) {
            return false
        }

        // --- NEW DAY DETECTED: ARCHIVE & RESET ---
        console.log(`[Daily Reset] Detected change from ${lastActive} to ${today}. Archiving...`)

        const expenses = db.prepare('SELECT * FROM expense_templates WHERE user_id = ?').all(userId) as any[]

        // Calculate Carry-Over Balance
        const { totalExpenses, balance: carryOverBalance } = calculateDayBalance(user.current_income, expenses)

        const archiveAction = db.transaction(() => {
            // 1. Archive previous day
            db.prepare(`
                INSERT INTO daily_history (user_id, date, total_income, total_expenses, final_balance, data_json)
                VALUES (?, ?, ?, ?, ?, ?)
            `).run(
                userId,
                lastActive, // We save it as the history OF the last active day
                user.current_income,
                totalExpenses,
                carryOverBalance,
                JSON.stringify(expenses)
            )

            // 2. Reset expenses but CARRY OVER the balance as new income
            db.prepare('DELETE FROM expense_templates WHERE user_id = ?').run(userId)

            // USER REQUEST: New Config - Do not reset to 0, start with remainder.
            db.prepare('UPDATE users SET current_income = ?, last_active_date = ? WHERE id = ?').run(carryOverBalance, today, userId)
        })

        archiveAction()
        return true
    })

    // --- MANUAL CLOSE ---
    ipcMain.handle('data:manual-close-day', async (_, { userId }) => {
        const today = new Date().toISOString().split('T')[0]

        const user = db.prepare('SELECT current_income FROM users WHERE id = ?').get(userId) as any
        if (!user) return false

        const expenses = db.prepare('SELECT * FROM expense_templates WHERE user_id = ?').all(userId) as any[]

        // Calculate correctly
        const { totalExpenses, balance: carryOverBalance } = calculateDayBalance(user.current_income, expenses)

        // Transaction
        const archiveAction = db.transaction(() => {
            // 1. Archive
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
            )

            // 2. Reset with Carry Over
            db.prepare('DELETE FROM expense_templates WHERE user_id = ?').run(userId)
            db.prepare('UPDATE users SET current_income = ?, last_active_date = ? WHERE id = ?').run(carryOverBalance, today, userId)
        })

        archiveAction()
        return { success: true, newIncome: carryOverBalance }
    })

    // --- HISTORY ---
    ipcMain.handle('data:get-history', (_, { userId, month, year }) => {
        let query = 'SELECT * FROM daily_history WHERE user_id = ?'
        const params = [userId] as any[]

        if (month && year) {
            query += " AND strftime('%m', date) = ? AND strftime('%Y', date) = ?"
            params.push(String(month).padStart(2, '0'), String(year))
        }

        query += ' ORDER BY date DESC'

        return db.prepare(query).all(...params)
    })

    // System
    ipcMain.on('app:quit', () => {
        // We use import { app } from 'electron' at the top of file or pass it in?
        // Actually ipc.ts imports ipcMain from electron. need app too.
        // But app might be available via require or existing import.
        // Let's check imports.
        // Assuming 'app' is not imported, I will use process.exit(0) as fallback or better, import app.
        // Wait, better to let the main process handle it?
        // I'll add the event.
        const { app } = require('electron')
        app.quit()
    })
    // Backup
    ipcMain.handle('app:backup-db', () => {
        const { app } = require('electron')
        const fs = require('fs')
        const path = require('path')

        const source = db.name
        const dest = path.join(app.getPath('desktop'), `gasto_control_backup_${new Date().toISOString().split('T')[0]}.db`)

        try {
            fs.copyFileSync(source, dest, fs.constants.COPYFILE_FICLONE)
            return { success: true, path: dest }
        } catch (error) {
            console.error('Backup failed:', error)
            return { success: false, error: (error as Error).message }
        }
    })
    // --- SAVINGS GOALS ---
    ipcMain.handle('data:get-savings', (_, userId) => {
        return db.prepare('SELECT * FROM savings_goals WHERE user_id = ?').all(userId)
    })

    ipcMain.handle('data:add-saving', (_, { userId, name, target_amount, current_amount, icon }) => {
        const stmt = db.prepare(`
            INSERT INTO savings_goals (user_id, name, target_amount, current_amount, icon)
            VALUES (?, ?, ?, ?, ?)
        `)
        const info = stmt.run(userId, name, target_amount, current_amount || 0, icon)
        return {
            id: info.lastInsertRowid,
            userId,
            name,
            target_amount,
            current_amount: current_amount || 0,
            icon
        }
    })

    ipcMain.handle('data:update-saving', (_, { id, name, target_amount, current_amount, icon }) => {
        const stmt = db.prepare(`
            UPDATE savings_goals 
            SET name = ?, target_amount = ?, current_amount = ?, icon = ?
            WHERE id = ?
        `)
        stmt.run(name, target_amount, current_amount, icon, id)
        return { id, name, target_amount, current_amount, icon }
    })

    ipcMain.handle('data:delete-saving', (_, id) => {
        db.prepare('DELETE FROM savings_goals WHERE id = ?').run(id)
        return true
    })
}
