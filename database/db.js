import * as SQLite from 'expo-sqlite';
import { requestApi, checkBackendHealth } from '../services/api';

let dbInstance = null;
let mongoConnected = false;
let lastHealthCheckAt = 0;

export const getConnectionMode = () => (mongoConnected ? 'mongodb' : 'sqlite');

export const refreshConnectionMode = async (force = false) => {
  const now = Date.now();
  // Avoid redundant /health pings if already connected within last 30s
  if (!force && mongoConnected && now - lastHealthCheckAt < 30000) {
    return getConnectionMode();
  }
  mongoConnected = await checkBackendHealth(15000);
  lastHealthCheckAt = now;
  return getConnectionMode();
};

export const getDatabase = async () => {
  if (!dbInstance) {
    dbInstance = await SQLite.openDatabaseAsync('lifemateai.db');
  }
  return dbInstance;
};

/**
 * Initializes SQLite schemas (offline cache/fallback) and checks MongoDB backend availability
 */
export const initDatabase = async () => {
  const db = await getDatabase();

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      currency TEXT DEFAULT '₹',
      createdAt TEXT
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      category TEXT NOT NULL,
      date TEXT NOT NULL,
      paymentMethod TEXT,
      description TEXT,
      createdAt TEXT
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS budgets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      totalBudget REAL NOT NULL,
      category TEXT,
      categoryBudget REAL
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS savings_goals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      targetAmount REAL NOT NULL,
      savedAmount REAL DEFAULT 0,
      deadline TEXT,
      createdAt TEXT
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS contacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      upiId TEXT,
      tag TEXT DEFAULT 'Friend',
      createdAt TEXT
    );
  `);

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS split_expenses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      totalAmount REAL NOT NULL,
      category TEXT DEFAULT 'Food',
      date TEXT NOT NULL,
      paidBy TEXT DEFAULT 'You',
      splitType TEXT DEFAULT 'equal',
      notes TEXT,
      participantsJson TEXT NOT NULL,
      createdAt TEXT
    );
  `);

  const existingUser = await db.getFirstAsync('SELECT * FROM users LIMIT 1;');
  if (!existingUser) {
    const now = new Date().toISOString();
    await db.runAsync(
      'INSERT INTO users (name, email, currency, createdAt) VALUES (?, ?, ?, ?);',
      ['Alex Kumar', 'alex.kumar@college.edu', '₹', now]
    );

    const today = new Date();
    await db.runAsync(
      'INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, ?, ?, ?);',
      [today.getMonth() + 1, today.getFullYear(), 25000, 'ALL', 25000]
    );
  }

  // Check if MongoDB Atlas backend API is active
  mongoConnected = await checkBackendHealth(15000);
  lastHealthCheckAt = Date.now();
};

const withMongoFallback = async (mongoFn, sqliteFn) => {
  if (mongoConnected) {
    try {
      return await mongoFn();
    } catch (err) {
      console.warn('MongoDB API unavailable, using local SQLite fallback:', err.message);
      mongoConnected = false;
    }
  }
  return await sqliteFn();
};

// ==========================================
// TRANSACTIONS
// ==========================================

export const addTransaction = async ({
  type,
  title,
  amount,
  category,
  date,
  paymentMethod = 'UPI',
  description = ''
}) => {
  const payload = {
    type,
    title,
    amount: Number(amount),
    category,
    date,
    paymentMethod,
    description: description || ''
  };

  return withMongoFallback(
    async () => {
      const created = await requestApi('/transactions', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return created.id || created._id;
    },
    async () => {
      const db = await getDatabase();
      const createdAt = new Date().toISOString();
      const result = await db.runAsync(
        `INSERT INTO transactions (type, title, amount, category, date, paymentMethod, description, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          payload.type,
          payload.title,
          payload.amount,
          payload.category,
          payload.date,
          payload.paymentMethod,
          payload.description,
          createdAt
        ]
      );
      return result.lastInsertRowId;
    }
  );
};

export const updateTransaction = async (
  id,
  { type, title, amount, category, date, paymentMethod, description }
) => {
  const payload = {
    type,
    title,
    amount: Number(amount),
    category,
    date,
    paymentMethod,
    description: description || ''
  };

  return withMongoFallback(
    async () => {
      await requestApi(`/transactions/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync(
        `UPDATE transactions 
         SET type = ?, title = ?, amount = ?, category = ?, date = ?, paymentMethod = ?, description = ?
         WHERE id = ?;`,
        [
          payload.type,
          payload.title,
          payload.amount,
          payload.category,
          payload.date,
          payload.paymentMethod,
          payload.description,
          id
        ]
      );
    }
  );
};

export const deleteTransaction = async (id) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/transactions/${id}`, { method: 'DELETE' });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM transactions WHERE id = ?;', [id]);
    }
  );
};

export const getAllTransactions = async (filters = {}) => {
  return withMongoFallback(
    async () => {
      const params = new URLSearchParams();
      if (filters.type) params.append('type', filters.type);
      if (filters.category) params.append('category', filters.category);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.search) params.append('search', filters.search);
      if (filters.sortBy) params.append('sortBy', filters.sortBy);
      const qs = params.toString();
      return await requestApi(`/transactions${qs ? `?${qs}` : ''}`);
    },
    async () => {
      const db = await getDatabase();
      let query = 'SELECT * FROM transactions WHERE 1=1';
      const params = [];

      if (filters.type && filters.type !== 'all') {
        query += ' AND type = ?';
        params.push(filters.type);
      }
      if (filters.category && filters.category !== 'all') {
        query += ' AND category = ?';
        params.push(filters.category);
      }
      if (filters.startDate) {
        query += ' AND date >= ?';
        params.push(filters.startDate);
      }
      if (filters.endDate) {
        query += ' AND date <= ?';
        params.push(filters.endDate);
      }
      if (filters.search && filters.search.trim() !== '') {
        query += ' AND (title LIKE ? OR description LIKE ? OR category LIKE ?)';
        const term = `%${filters.search.trim()}%`;
        params.push(term, term, term);
      }

      if (filters.sortBy === 'oldest') {
        query += ' ORDER BY date ASC, id ASC';
      } else if (filters.sortBy === 'highest') {
        query += ' ORDER BY amount DESC';
      } else if (filters.sortBy === 'lowest') {
        query += ' ORDER BY amount ASC';
      } else {
        query += ' ORDER BY date DESC, id DESC';
      }

      return await db.getAllAsync(query, params);
    }
  );
};

export const getRecentTransactions = async (limit = 5) => {
  return withMongoFallback(
    async () => {
      return await requestApi(`/transactions?limit=${limit}&sortBy=newest`);
    },
    async () => {
      const db = await getDatabase();
      return await db.getAllAsync(
        'SELECT * FROM transactions ORDER BY date DESC, id DESC LIMIT ?;',
        [limit]
      );
    }
  );
};

// ==========================================
// FINANCIAL CALCULATIONS & SUMMARIES
// ==========================================

export const getFinancialMetrics = async (month, year) => {
  return withMongoFallback(
    async () => {
      return await requestApi(`/metrics?month=${month}&year=${year}`);
    },
    async () => {
      const db = await getDatabase();

      const allIncomeRow = await db.getFirstAsync(
        "SELECT SUM(amount) as total FROM transactions WHERE type = 'income';"
      );
      const allExpenseRow = await db.getFirstAsync(
        "SELECT SUM(amount) as total FROM transactions WHERE type = 'expense';"
      );
      const totalIncome = allIncomeRow?.total || 0;
      const totalExpenses = allExpenseRow?.total || 0;
      const totalBalance = totalIncome - totalExpenses;

      const monthStr = String(month).padStart(2, '0');
      const monthPrefix = `${year}-${monthStr}-%`;

      const monthlyIncomeRow = await db.getFirstAsync(
        "SELECT SUM(amount) as total FROM transactions WHERE type = 'income' AND date LIKE ?;",
        [monthPrefix]
      );
      const monthlyExpenseRow = await db.getFirstAsync(
        "SELECT SUM(amount) as total FROM transactions WHERE type = 'expense' AND date LIKE ?;",
        [monthPrefix]
      );

      const monthlyIncome = monthlyIncomeRow?.total || 0;
      const monthlyExpenses = monthlyExpenseRow?.total || 0;
      const monthlySavings = monthlyIncome - monthlyExpenses;

      const budgetRow = await db.getFirstAsync(
        "SELECT totalBudget FROM budgets WHERE month = ? AND year = ? AND (category = 'ALL' OR category IS NULL) LIMIT 1;",
        [month, year]
      );
      const monthlyBudget = budgetRow?.totalBudget || 0;
      const remainingBudget = monthlyBudget > 0 ? monthlyBudget - monthlyExpenses : 0;
      const budgetUsagePercent = monthlyBudget > 0 ? (monthlyExpenses / monthlyBudget) * 100 : 0;

      return {
        totalBalance,
        totalIncome,
        totalExpenses,
        monthlyIncome,
        monthlyExpenses,
        monthlySavings,
        monthlyBudget,
        remainingBudget,
        budgetUsagePercent
      };
    }
  );
};

export const getCategoryExpenseBreakdown = async (month, year) => {
  return withMongoFallback(
    async () => {
      const qs = month && year ? `?month=${month}&year=${year}` : '';
      return await requestApi(`/categories/breakdown${qs}`);
    },
    async () => {
      const db = await getDatabase();
      let query = "SELECT category, SUM(amount) as total FROM transactions WHERE type = 'expense'";
      const params = [];

      if (month && year) {
        const monthStr = String(month).padStart(2, '0');
        query += ' AND date LIKE ?';
        params.push(`${year}-${monthStr}-%`);
      }

      query += ' GROUP BY category ORDER BY total DESC;';
      const rows = await db.getAllAsync(query, params);
      const totalExpense = rows.reduce((acc, curr) => acc + (curr.total || 0), 0);

      return rows.map((item) => ({
        category: item.category,
        amount: item.total,
        percentage: totalExpense > 0 ? ((item.total / totalExpense) * 100).toFixed(1) : 0
      }));
    }
  );
};

// ==========================================
// BUDGETS
// ==========================================

export const getBudgetDetails = async (month, year) => {
  return withMongoFallback(
    async () => {
      return await requestApi(`/budgets?month=${month}&year=${year}`);
    },
    async () => {
      const db = await getDatabase();
      const overall = await db.getFirstAsync(
        "SELECT * FROM budgets WHERE month = ? AND year = ? AND (category = 'ALL' OR category IS NULL) LIMIT 1;",
        [month, year]
      );

      const categoryBudgets = await db.getAllAsync(
        "SELECT * FROM budgets WHERE month = ? AND year = ? AND category != 'ALL' AND category IS NOT NULL;",
        [month, year]
      );

      const monthStr = String(month).padStart(2, '0');
      const spentRows = await db.getAllAsync(
        "SELECT category, SUM(amount) as spent FROM transactions WHERE type = 'expense' AND date LIKE ? GROUP BY category;",
        [`${year}-${monthStr}-%`]
      );

      const spentMap = {};
      spentRows.forEach((r) => {
        spentMap[r.category] = r.spent || 0;
      });

      const totalSpent = Object.values(spentMap).reduce((a, b) => a + b, 0);

      const categoryDetails = categoryBudgets.map((cb) => {
        const spent = spentMap[cb.category] || 0;
        const limit = cb.categoryBudget || 0;
        const remaining = limit - spent;
        const usagePercent = limit > 0 ? (spent / limit) * 100 : 0;
        return {
          ...cb,
          spent,
          remaining,
          usagePercent
        };
      });

      return {
        overallBudget: overall ? overall.totalBudget : 0,
        overallSpent: totalSpent,
        overallRemaining: (overall ? overall.totalBudget : 0) - totalSpent,
        overallUsagePercent:
          overall && overall.totalBudget > 0 ? (totalSpent / overall.totalBudget) * 100 : 0,
        categoryBudgets: categoryDetails
      };
    }
  );
};

export const setOverallMonthlyBudget = async (month, year, amount) => {
  return withMongoFallback(
    async () => {
      await requestApi('/budgets/overall', {
        method: 'POST',
        body: JSON.stringify({ month, year, amount: Number(amount) }),
      });
    },
    async () => {
      const db = await getDatabase();
      const existing = await db.getFirstAsync(
        "SELECT id FROM budgets WHERE month = ? AND year = ? AND (category = 'ALL' OR category IS NULL) LIMIT 1;",
        [month, year]
      );

      if (existing) {
        await db.runAsync(
          'UPDATE budgets SET totalBudget = ?, categoryBudget = ? WHERE id = ?;',
          [Number(amount), Number(amount), existing.id]
        );
      } else {
        await db.runAsync(
          "INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, ?, 'ALL', ?);",
          [month, year, Number(amount), Number(amount)]
        );
      }
    }
  );
};

export const setCategoryBudget = async (month, year, category, amount) => {
  return withMongoFallback(
    async () => {
      await requestApi('/budgets/category', {
        method: 'POST',
        body: JSON.stringify({ month, year, category, amount: Number(amount) }),
      });
    },
    async () => {
      const db = await getDatabase();
      const existing = await db.getFirstAsync(
        'SELECT id FROM budgets WHERE month = ? AND year = ? AND category = ? LIMIT 1;',
        [month, year, category]
      );

      if (existing) {
        await db.runAsync(
          'UPDATE budgets SET categoryBudget = ? WHERE id = ?;',
          [Number(amount), existing.id]
        );
      } else {
        await db.runAsync(
          'INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, 0, ?, ?);',
          [month, year, category, Number(amount)]
        );
      }
    }
  );
};

export const deleteCategoryBudget = async (id) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/budgets/${id}`, { method: 'DELETE' });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM budgets WHERE id = ?;', [id]);
    }
  );
};

// ==========================================
// SAVINGS GOALS
// ==========================================

export const getAllSavingsGoals = async () => {
  return withMongoFallback(
    async () => {
      return await requestApi('/savings');
    },
    async () => {
      const db = await getDatabase();
      return await db.getAllAsync('SELECT * FROM savings_goals ORDER BY id DESC;');
    }
  );
};

export const addSavingsGoal = async ({ title, targetAmount, savedAmount = 0, deadline }) => {
  return withMongoFallback(
    async () => {
      const created = await requestApi('/savings', {
        method: 'POST',
        body: JSON.stringify({
          title,
          targetAmount: Number(targetAmount),
          savedAmount: Number(savedAmount),
          deadline: deadline || '',
        }),
      });
      return created.id || created._id;
    },
    async () => {
      const db = await getDatabase();
      const createdAt = new Date().toISOString();
      const result = await db.runAsync(
        'INSERT INTO savings_goals (title, targetAmount, savedAmount, deadline, createdAt) VALUES (?, ?, ?, ?, ?);',
        [title, Number(targetAmount), Number(savedAmount), deadline || '', createdAt]
      );
      return result.lastInsertRowId;
    }
  );
};

export const updateSavingsGoal = async (id, { title, targetAmount, savedAmount, deadline }) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/savings/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title,
          targetAmount: Number(targetAmount),
          savedAmount: Number(savedAmount),
          deadline: deadline || '',
        }),
      });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync(
        'UPDATE savings_goals SET title = ?, targetAmount = ?, savedAmount = ?, deadline = ? WHERE id = ?;',
        [title, Number(targetAmount), Number(savedAmount), deadline || '', id]
      );
    }
  );
};

export const adjustSavingsGoalAmount = async (id, deltaAmount) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/savings/${id}/adjust`, {
        method: 'PATCH',
        body: JSON.stringify({ deltaAmount: Number(deltaAmount) }),
      });
    },
    async () => {
      const db = await getDatabase();
      const goal = await db.getFirstAsync('SELECT * FROM savings_goals WHERE id = ?;', [id]);
      if (!goal) return;
      const newSaved = Math.max(0, (goal.savedAmount || 0) + Number(deltaAmount));
      await db.runAsync('UPDATE savings_goals SET savedAmount = ? WHERE id = ?;', [newSaved, id]);
    }
  );
};

export const deleteSavingsGoal = async (id) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/savings/${id}`, { method: 'DELETE' });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM savings_goals WHERE id = ?;', [id]);
    }
  );
};

// ==========================================
// USER PROFILE & PREFERENCES
// ==========================================

export const getUserProfile = async () => {
  return withMongoFallback(
    async () => {
      return await requestApi('/user');
    },
    async () => {
      const db = await getDatabase();
      const user = await db.getFirstAsync('SELECT * FROM users LIMIT 1;');
      if (user) return user;
      return { id: 1, name: 'Alex Kumar', email: 'alex.kumar@college.edu', currency: '₹' };
    }
  );
};

export const updateUserProfile = async ({ name, email, currency }) => {
  return withMongoFallback(
    async () => {
      await requestApi('/user', {
        method: 'PUT',
        body: JSON.stringify({ name, email, currency }),
      });
    },
    async () => {
      const db = await getDatabase();
      const existing = await db.getFirstAsync('SELECT id FROM users LIMIT 1;');
      if (existing) {
        await db.runAsync(
          'UPDATE users SET name = ?, email = ?, currency = ? WHERE id = ?;',
          [name, email, currency, existing.id]
        );
      } else {
        await db.runAsync(
          'INSERT INTO users (name, email, currency, createdAt) VALUES (?, ?, ?, ?);',
          [name, email, currency, new Date().toISOString()]
        );
      }
    }
  );
};

// ==========================================
// CONTACTS
// ==========================================

export const getAllContacts = async () => {
  return withMongoFallback(
    async () => {
      return await requestApi('/contacts');
    },
    async () => {
      const db = await getDatabase();
      return await db.getAllAsync('SELECT * FROM contacts ORDER BY name ASC;');
    }
  );
};

export const addContact = async ({ name, phone = '', email = '', upiId = '', tag = 'Friend' }) => {
  return withMongoFallback(
    async () => {
      const created = await requestApi('/contacts', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, upiId, tag }),
      });
      return created.id || created._id;
    },
    async () => {
      const db = await getDatabase();
      const res = await db.runAsync(
        'INSERT INTO contacts (name, phone, email, upiId, tag, createdAt) VALUES (?, ?, ?, ?, ?, ?);',
        [name, phone, email, upiId, tag, new Date().toISOString()]
      );
      return res.lastInsertRowId;
    }
  );
};

export const updateContact = async (id, { name, phone = '', email = '', upiId = '', tag = 'Friend' }) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/contacts/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name, phone, email, upiId, tag }),
      });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync(
        'UPDATE contacts SET name = ?, phone = ?, email = ?, upiId = ?, tag = ? WHERE id = ?;',
        [name, phone, email, upiId, tag, id]
      );
    }
  );
};

export const deleteContact = async (id) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/contacts/${id}`, { method: 'DELETE' });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM contacts WHERE id = ?;', [id]);
    }
  );
};

// ==========================================
// SPLIT EXPENSES
// ==========================================

export const getAllSplitExpenses = async () => {
  return withMongoFallback(
    async () => {
      return await requestApi('/splits');
    },
    async () => {
      const db = await getDatabase();
      const rows = await db.getAllAsync('SELECT * FROM split_expenses ORDER BY date DESC, id DESC;');
      return rows.map((r) => ({
        ...r,
        participants: (() => {
          try {
            return JSON.parse(r.participantsJson || '[]');
          } catch {
            return [];
          }
        })(),
      }));
    }
  );
};

export const addSplitExpense = async ({
  title,
  totalAmount,
  category = 'Food',
  date,
  paidBy = 'You',
  splitType = 'equal',
  notes = '',
  participants = [],
}) => {
  const payload = {
    title,
    totalAmount: Number(totalAmount),
    category,
    date,
    paidBy,
    splitType,
    notes,
    participants,
  };

  return withMongoFallback(
    async () => {
      const created = await requestApi('/splits', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      return created.id || created._id;
    },
    async () => {
      const db = await getDatabase();
      const res = await db.runAsync(
        `INSERT INTO split_expenses (title, totalAmount, category, date, paidBy, splitType, notes, participantsJson, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          payload.title,
          payload.totalAmount,
          payload.category,
          payload.date,
          payload.paidBy,
          payload.splitType,
          payload.notes,
          JSON.stringify(payload.participants),
          new Date().toISOString(),
        ]
      );
      return res.lastInsertRowId;
    }
  );
};

export const toggleSplitParticipantPaid = async (splitId, participantIndex, isPaid) => {
  return withMongoFallback(
    async () => {
      return await requestApi(`/splits/${splitId}/settle`, {
        method: 'PATCH',
        body: JSON.stringify({ participantIndex, isPaid }),
      });
    },
    async () => {
      const db = await getDatabase();
      const row = await db.getFirstAsync('SELECT * FROM split_expenses WHERE id = ?;', [splitId]);
      if (!row) return;
      const participants = JSON.parse(row.participantsJson || '[]');
      if (participants[participantIndex]) {
        participants[participantIndex].isPaid =
          isPaid !== undefined ? Boolean(isPaid) : !participants[participantIndex].isPaid;
        await db.runAsync('UPDATE split_expenses SET participantsJson = ? WHERE id = ?;', [
          JSON.stringify(participants),
          splitId,
        ]);
      }
    }
  );
};

export const deleteSplitExpense = async (splitId) => {
  return withMongoFallback(
    async () => {
      await requestApi(`/splits/${splitId}`, { method: 'DELETE' });
    },
    async () => {
      const db = await getDatabase();
      await db.runAsync('DELETE FROM split_expenses WHERE id = ?;', [splitId]);
    }
  );
};

// ==========================================
// DATA MANAGEMENT (CLEAR & DEMO SEED)
// ==========================================

export const clearAllData = async () => {
  return withMongoFallback(
    async () => {
      await requestApi('/data/clear', { method: 'DELETE' });
    },
    async () => {
      const db = await getDatabase();
      await db.execAsync(`
        DELETE FROM transactions;
        DELETE FROM budgets;
        DELETE FROM savings_goals;
        DELETE FROM contacts;
        DELETE FROM split_expenses;
      `);
    }
  );
};

export const seedSampleData = async () => {
  return withMongoFallback(
    async () => {
      await requestApi('/data/seed', { method: 'POST' });
    },
    async () => {
      const db = await getDatabase();
      await db.execAsync(`
        DELETE FROM transactions;
        DELETE FROM budgets;
        DELETE FROM savings_goals;
        DELETE FROM contacts;
        DELETE FROM split_expenses;
      `);

      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;
      const monthStr = String(month).padStart(2, '0');

      await db.runAsync(
        "INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, 30000, 'ALL', 30000);",
        [month, year]
      );
      await db.runAsync(
        "INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, 0, 'Food', 8000);",
        [month, year]
      );
      await db.runAsync(
        "INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, 0, 'Shopping', 6000);",
        [month, year]
      );
      await db.runAsync(
        "INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, 0, 'Travel', 4000);",
        [month, year]
      );
      await db.runAsync(
        "INSERT INTO budgets (month, year, totalBudget, category, categoryBudget) VALUES (?, ?, 0, 'Entertainment', 3500);",
        [month, year]
      );

      const sampleTransactions = [
        { type: 'income', title: 'Monthly Internship Stipend', amount: 35000, category: 'Salary', date: `${year}-${monthStr}-01`, paymentMethod: 'Bank Transfer', description: 'Tech Corp stipend credited' },
        { type: 'income', title: 'Freelance Web Design', amount: 12000, category: 'Freelancing', date: `${year}-${monthStr}-05`, paymentMethod: 'UPI', description: 'Landing page client project' },
        { type: 'income', title: 'College Merit Scholarship', amount: 5000, category: 'Scholarship', date: `${year}-${monthStr}-12`, paymentMethod: 'Bank Transfer', description: 'Semester academic reward' },
        { type: 'expense', title: 'College Canteen & Groceries', amount: 3450, category: 'Food', date: `${year}-${monthStr}-02`, paymentMethod: 'UPI', description: 'Monthly snacks and mess bill' },
        { type: 'expense', title: 'Metro Smart Card Recharge', amount: 1500, category: 'Travel', date: `${year}-${monthStr}-03`, paymentMethod: 'Card', description: 'Daily college commute' },
        { type: 'expense', title: 'Semester Reference Books', amount: 2200, category: 'Education', date: `${year}-${monthStr}-07`, paymentMethod: 'UPI', description: 'Algorithms and Operating Systems books' },
        { type: 'expense', title: 'WiFi Broadband & Mobile Recharge', amount: 1199, category: 'Bills', date: `${year}-${monthStr}-08`, paymentMethod: 'UPI', description: 'Fiber internet 100Mbps' },
        { type: 'expense', title: 'Coding Bootcamp Subscription', amount: 1999, category: 'Education', date: `${year}-${monthStr}-10`, paymentMethod: 'Card', description: 'Full-stack React Native course' },
        { type: 'expense', title: 'Weekend Movie & Dinner', amount: 1850, category: 'Entertainment', date: `${year}-${monthStr}-15`, paymentMethod: 'UPI', description: 'PVR cinema and food court with friends' },
        { type: 'expense', title: 'Casual Sneakers & T-Shirt', amount: 3200, category: 'Shopping', date: `${year}-${monthStr}-18`, paymentMethod: 'Card', description: 'College fest dress shopping' },
        { type: 'expense', title: 'Pharmacy & Vitamin Supplements', amount: 850, category: 'Healthcare', date: `${year}-${monthStr}-20`, paymentMethod: 'UPI', description: 'Medical store essentials' },
        { type: 'expense', title: 'Cafe Coffee Day Study Session', amount: 480, category: 'Food', date: `${year}-${monthStr}-24`, paymentMethod: 'UPI', description: 'Group study with team members' },
      ];

      for (const t of sampleTransactions) {
        await db.runAsync(
          `INSERT INTO transactions (type, title, amount, category, date, paymentMethod, description, createdAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
          [t.type, t.title, t.amount, t.category, t.date, t.paymentMethod, t.description, new Date().toISOString()]
        );
      }

      await db.runAsync(
        'INSERT INTO savings_goals (title, targetAmount, savedAmount, deadline, createdAt) VALUES (?, ?, ?, ?, ?);',
        ['M2 MacBook Pro for Development', 95000, 48000, `${year}-12-31`, new Date().toISOString()]
      );
      await db.runAsync(
        'INSERT INTO savings_goals (title, targetAmount, savedAmount, deadline, createdAt) VALUES (?, ?, ?, ?, ?);',
        ['Emergency Reserve Fund', 25000, 18500, `${year}-09-30`, new Date().toISOString()]
      );
      await db.runAsync(
        'INSERT INTO savings_goals (title, targetAmount, savedAmount, deadline, createdAt) VALUES (?, ?, ?, ?, ?);',
        ['Goa College Trip 2027', 15000, 6000, `${year + 1}-02-15`, new Date().toISOString()]
      );

      const c1 = await db.runAsync(
        'INSERT INTO contacts (name, phone, email, upiId, tag, createdAt) VALUES (?, ?, ?, ?, ?, ?);',
        ['Rahul Sharma', '+91 98765 43210', 'rahul@college.edu', 'rahul@upi', 'Roommate', new Date().toISOString()]
      );
      const c2 = await db.runAsync(
        'INSERT INTO contacts (name, phone, email, upiId, tag, createdAt) VALUES (?, ?, ?, ?, ?, ?);',
        ['Priya Verma', '+91 91234 56789', 'priya@college.edu', 'priya@okicici', 'Friend', new Date().toISOString()]
      );
      const c3 = await db.runAsync(
        'INSERT INTO contacts (name, phone, email, upiId, tag, createdAt) VALUES (?, ?, ?, ?, ?, ?);',
        ['Amit Patel', '+91 99887 76655', 'amit@college.edu', 'amit@ybl', 'Classmate', new Date().toISOString()]
      );

      await db.runAsync(
        `INSERT INTO split_expenses (title, totalAmount, category, date, paidBy, splitType, notes, participantsJson, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          'Hostel Pizza Night',
          1200,
          'Food',
          `${year}-${monthStr}-18`,
          'You',
          'equal',
          'Dominoz group order',
          JSON.stringify([
            { contactId: 'you', name: 'You', shareAmount: 400, isPaid: true },
            { contactId: String(c1.lastInsertRowId), name: 'Rahul Sharma', shareAmount: 400, isPaid: false },
            { contactId: String(c2.lastInsertRowId), name: 'Priya Verma', shareAmount: 400, isPaid: true },
          ]),
          new Date().toISOString(),
        ]
      );

      await db.runAsync(
        `INSERT INTO split_expenses (title, totalAmount, category, date, paidBy, splitType, notes, participantsJson, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
        [
          'Cab to Tech Fest',
          600,
          'Travel',
          `${year}-${monthStr}-22`,
          'Rahul Sharma',
          'equal',
          'Shared Uber ride',
          JSON.stringify([
            { contactId: 'you', name: 'You', shareAmount: 200, isPaid: false },
            { contactId: String(c1.lastInsertRowId), name: 'Rahul Sharma', shareAmount: 200, isPaid: true },
            { contactId: String(c3.lastInsertRowId), name: 'Amit Patel', shareAmount: 200, isPaid: false },
          ]),
          new Date().toISOString(),
        ]
      );
    }
  );
};
