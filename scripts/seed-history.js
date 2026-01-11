const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Path to database - Adjust if needed based on User's AppData
const DB_PATH = path.join(process.env.APPDATA, 'calculadora-gastos-portable', 'databases', 'gastos.db');

if (!fs.existsSync(DB_PATH)) {
    console.error(`Database not found at: ${DB_PATH}`);
    process.exit(1);
}

const db = new Database(DB_PATH);

console.log('🌱 Seeding History Data...');

// User ID to seed for (Default to 1 or find first user)
const user = db.prepare('SELECT id FROM users LIMIT 1').get();
if (!user) {
    console.error('No users found. Create a user first.');
    process.exit(1);
}
const userId = user.id;

// Configuration
const DAYS_TO_SEED = 45; // 1.5 months back
const MAX_ENTRIES_PER_DAY = 2; // Some days might have multiple closes

const generateRandomExpense = () => {
    const categories = ['Comida', 'Transporte', 'Servicios', 'Ocio', 'Salud', 'Supermercado'];
    return {
        description: `Gasto simulado ${Math.floor(Math.random() * 1000)}`,
        amount: Math.floor(Math.random() * 5000) + 100,
        category: categories[Math.floor(Math.random() * categories.length)],
        is_percentage: 0
    };
};

// Clear existing history for clean test? Optional.
// db.prepare('DELETE FROM daily_history WHERE user_id = ?').run(userId);

const today = new Date();

for (let i = 1; i <= DAYS_TO_SEED; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split('T')[0];

    // Determine how many entries for this day (1 or 2)
    const entriesCount = Math.random() > 0.7 ? 2 : 1;

    for (let j = 0; j < entriesCount; j++) {
        // Random Income
        const totalIncome = Math.floor(Math.random() * 50000) + 20000;

        // Random Expenses
        const expenseCount = Math.floor(Math.random() * 5) + 1;
        const expenses = Array.from({ length: expenseCount }, generateRandomExpense);
        const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

        const finalBalance = totalIncome - totalExpenses;

        // Random Time for created_at
        const hour = 10 + j * 5 + Math.floor(Math.random() * 3); // Spread out times
        const minute = Math.floor(Math.random() * 60);
        const createdAt = `${dateStr} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;

        db.prepare(`
            INSERT INTO daily_history (user_id, date, total_income, total_expenses, final_balance, data_json, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `).run(
            userId,
            dateStr,
            totalIncome,
            totalExpenses,
            finalBalance,
            JSON.stringify(expenses),
            createdAt
        );

        console.log(`✅ Added record for ${dateStr} at ${hour}:${minute}`);
    }
}

console.log('✨ Seeding complete! You can now view the history.');
