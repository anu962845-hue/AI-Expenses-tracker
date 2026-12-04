require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const User = require('./models/User');
const Transaction = require('./models/Transaction');
const Budget = require('./models/Budget');
const SavingsGoal = require('./models/SavingsGoal');
const Contact = require('./models/Contact');
const SplitExpense = require('./models/SplitExpense');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

let lastDbError = null;
let isConnecting = false;

const sanitizeErrorMessage = (msg) =>
  String(msg || 'Unknown error').replace(/mongodb(\+srv)?:\/\/[^@]+@/gi, 'mongodb$1://<credentials>@');

// Connect to MongoDB Atlas
const connectDB = async () => {
  if (isConnecting || mongoose.connection.readyState === 1) return;

  const rawUri = process.env.MONGODB_URI || '';
  const uri = rawUri.trim().replace(/^["']|["']$/g, '');

  if (!uri || uri.includes('<db_username>')) {
    lastDbError = 'MONGODB_URI is missing or still contains <db_username> placeholder.';
    console.warn('⚠️  ' + lastDbError);
    return;
  }

  isConnecting = true;
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    lastDbError = null;
    console.log('✅ Connected to MongoDB Atlas successfully');
    await ensureDefaults();
  } catch (err) {
    lastDbError = sanitizeErrorMessage(err.message);
    console.error('❌ MongoDB Atlas connection error:', lastDbError);
    setTimeout(connectDB, 15000);
  } finally {
    isConnecting = false;
  }
};

// Seed default user and monthly budget if database is empty
const ensureDefaults = async () => {
  const userCount = await User.countDocuments();
  if (userCount === 0) {
    await User.create({
      name: 'Alex Kumar',
      email: 'alex.kumar@college.edu',
      currency: '₹',
    });
    const today = new Date();
    await Budget.create({
      month: today.getMonth() + 1,
      year: today.getFullYear(),
      totalBudget: 25000,
      category: 'ALL',
      categoryBudget: 25000,
    });
  }
};

// Middleware: check DB readiness
const requireDB = (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: lastDbError || 'Database not connected. Check MONGODB_URI and Atlas Network Access.',
    });
  }
  next();
};

// Health Check
app.get('/api/health', async (req, res) => {
  if (mongoose.connection.readyState === 0 && !isConnecting) {
    await connectDB();
  }
  const connected = mongoose.connection.readyState === 1;
  res.json({
    ok: true,
    dbConnected: connected,
    ...(connected ? {} : { dbError: lastDbError || 'Connecting to MongoDB...' }),
    timestamp: new Date().toISOString(),
  });
});

// ==========================================
// USER PROFILE
// ==========================================

app.get('/api/user', requireDB, async (req, res) => {
  try {
    let user = await User.findOne();
    if (!user) {
      user = await User.create({
        name: 'Alex Kumar',
        email: 'alex.kumar@college.edu',
        currency: '₹',
      });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/user', requireDB, async (req, res) => {
  try {
    const { name, email, currency } = req.body;
    let user = await User.findOne();
    if (user) {
      user.name = name || user.name;
      user.email = email !== undefined ? email : user.email;
      user.currency = currency || user.currency;
      await user.save();
    } else {
      user = await User.create({ name, email, currency });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// TRANSACTIONS
// ==========================================

app.get('/api/transactions', requireDB, async (req, res) => {
  try {
    const { type, category, startDate, endDate, search, sortBy, limit } = req.query;
    const query = {};

    if (type && type !== 'all') {
      query.type = type;
    }
    if (category && category !== 'all') {
      query.category = category;
    }
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }
    if (search && search.trim() !== '') {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    let sortObj = { date: -1, _id: -1 };
    if (sortBy === 'oldest') sortObj = { date: 1, _id: 1 };
    else if (sortBy === 'highest') sortObj = { amount: -1 };
    else if (sortBy === 'lowest') sortObj = { amount: 1 };

    let cursor = Transaction.find(query).sort(sortObj);
    if (limit) {
      cursor = cursor.limit(Number(limit));
    }

    const transactions = await cursor.exec();
    res.json(transactions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/transactions', requireDB, async (req, res) => {
  try {
    const { type, title, amount, category, date, paymentMethod, description } = req.body;
    const tx = await Transaction.create({
      type,
      title,
      amount: Number(amount),
      category,
      date,
      paymentMethod: paymentMethod || 'UPI',
      description: description || '',
    });
    res.status(201).json(tx);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/transactions/:id', requireDB, async (req, res) => {
  try {
    const { type, title, amount, category, date, paymentMethod, description } = req.body;
    const updated = await Transaction.findByIdAndUpdate(
      req.params.id,
      {
        type,
        title,
        amount: Number(amount),
        category,
        date,
        paymentMethod,
        description: description || '',
      },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Transaction not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/transactions/:id', requireDB, async (req, res) => {
  try {
    const deleted = await Transaction.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Transaction not found' });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// METRICS & CATEGORY BREAKDOWN
// ==========================================

app.get('/api/metrics', requireDB, async (req, res) => {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const allTx = await Transaction.find();
    const totalIncome = allTx
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalExpenses = allTx
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalBalance = totalIncome - totalExpenses;

    const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
    const monthlyTx = allTx.filter((t) => t.date && t.date.startsWith(monthPrefix));
    const monthlyIncome = monthlyTx
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const monthlyExpenses = monthlyTx
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    const monthlySavings = monthlyIncome - monthlyExpenses;

    const budgetDoc = await Budget.findOne({
      month,
      year,
      $or: [{ category: 'ALL' }, { category: null }],
    });
    const monthlyBudget = budgetDoc ? budgetDoc.totalBudget : 0;
    const remainingBudget = monthlyBudget > 0 ? monthlyBudget - monthlyExpenses : 0;
    const budgetUsagePercent = monthlyBudget > 0 ? (monthlyExpenses / monthlyBudget) * 100 : 0;

    res.json({
      totalBalance,
      totalIncome,
      totalExpenses,
      monthlyIncome,
      monthlyExpenses,
      monthlySavings,
      monthlyBudget,
      remainingBudget,
      budgetUsagePercent,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/categories/breakdown', requireDB, async (req, res) => {
  try {
    const { month, year } = req.query;
    const query = { type: 'expense' };

    if (month && year) {
      const prefix = `${year}-${String(month).padStart(2, '0')}-`;
      query.date = { $regex: `^${prefix}` };
    }

    const expenses = await Transaction.find(query);
    const grouped = {};
    let totalExpense = 0;

    expenses.forEach((tx) => {
      grouped[tx.category] = (grouped[tx.category] || 0) + tx.amount;
      totalExpense += tx.amount;
    });

    const result = Object.entries(grouped)
      .map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpense > 0 ? ((amount / totalExpense) * 100).toFixed(1) : '0',
      }))
      .sort((a, b) => b.amount - a.amount);

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// BUDGETS
// ==========================================

app.get('/api/budgets', requireDB, async (req, res) => {
  try {
    const now = new Date();
    const month = Number(req.query.month) || now.getMonth() + 1;
    const year = Number(req.query.year) || now.getFullYear();

    const overall = await Budget.findOne({
      month,
      year,
      $or: [{ category: 'ALL' }, { category: null }],
    });
    const categoryBudgets = await Budget.find({
      month,
      year,
      category: { $nin: ['ALL', null] },
    });

    const prefix = `${year}-${String(month).padStart(2, '0')}-`;
    const monthExpenses = await Transaction.find({
      type: 'expense',
      date: { $regex: `^${prefix}` },
    });

    const spentMap = {};
    let totalSpent = 0;
    monthExpenses.forEach((t) => {
      spentMap[t.category] = (spentMap[t.category] || 0) + t.amount;
      totalSpent += t.amount;
    });

    const categoryDetails = categoryBudgets.map((cb) => {
      const obj = cb.toJSON();
      const spent = spentMap[obj.category] || 0;
      const limit = obj.categoryBudget || 0;
      return {
        ...obj,
        spent,
        remaining: limit - spent,
        usagePercent: limit > 0 ? (spent / limit) * 100 : 0,
      };
    });

    const overallBudget = overall ? overall.totalBudget : 0;
    res.json({
      overallBudget,
      overallSpent: totalSpent,
      overallRemaining: overallBudget - totalSpent,
      overallUsagePercent: overallBudget > 0 ? (totalSpent / overallBudget) * 100 : 0,
      categoryBudgets: categoryDetails,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/budgets/overall', requireDB, async (req, res) => {
  try {
    const { month, year, amount } = req.body;
    const existing = await Budget.findOne({
      month,
      year,
      $or: [{ category: 'ALL' }, { category: null }],
    });

    if (existing) {
      existing.totalBudget = Number(amount);
      existing.categoryBudget = Number(amount);
      await existing.save();
      return res.json(existing);
    }

    const created = await Budget.create({
      month,
      year,
      totalBudget: Number(amount),
      category: 'ALL',
      categoryBudget: Number(amount),
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/budgets/category', requireDB, async (req, res) => {
  try {
    const { month, year, category, amount } = req.body;
    const existing = await Budget.findOne({ month, year, category });

    if (existing) {
      existing.categoryBudget = Number(amount);
      await existing.save();
      return res.json(existing);
    }

    const created = await Budget.create({
      month,
      year,
      totalBudget: 0,
      category,
      categoryBudget: Number(amount),
    });
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/budgets/:id', requireDB, async (req, res) => {
  try {
    await Budget.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// SAVINGS GOALS
// ==========================================

app.get('/api/savings', requireDB, async (req, res) => {
  try {
    const goals = await SavingsGoal.find().sort({ _id: -1 });
    res.json(goals);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/savings', requireDB, async (req, res) => {
  try {
    const { title, targetAmount, savedAmount = 0, deadline = '' } = req.body;
    const goal = await SavingsGoal.create({
      title,
      targetAmount: Number(targetAmount),
      savedAmount: Number(savedAmount),
      deadline,
    });
    res.status(201).json(goal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/savings/:id', requireDB, async (req, res) => {
  try {
    const { title, targetAmount, savedAmount, deadline } = req.body;
    const updated = await SavingsGoal.findByIdAndUpdate(
      req.params.id,
      {
        title,
        targetAmount: Number(targetAmount),
        savedAmount: Number(savedAmount),
        deadline: deadline || '',
      },
      { new: true }
    );
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/savings/:id/adjust', requireDB, async (req, res) => {
  try {
    const { deltaAmount } = req.body;
    const goal = await SavingsGoal.findById(req.params.id);
    if (!goal) return res.status(404).json({ error: 'Goal not found' });

    goal.savedAmount = Math.max(0, (goal.savedAmount || 0) + Number(deltaAmount));
    await goal.save();
    res.json(goal);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/savings/:id', requireDB, async (req, res) => {
  try {
    await SavingsGoal.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// CONTACTS
// ==========================================

app.get('/api/contacts', requireDB, async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ name: 1 });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/contacts', requireDB, async (req, res) => {
  try {
    const { name, phone = '', email = '', upiId = '', tag = 'Friend' } = req.body;
    const contact = await Contact.create({ name, phone, email, upiId, tag });
    res.status(201).json(contact);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/contacts/:id', requireDB, async (req, res) => {
  try {
    const { name, phone, email, upiId, tag } = req.body;
    const updated = await Contact.findByIdAndUpdate(
      req.params.id,
      { name, phone: phone || '', email: email || '', upiId: upiId || '', tag: tag || 'Friend' },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Contact not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/contacts/:id', requireDB, async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// SPLIT EXPENSES
// ==========================================

app.get('/api/splits', requireDB, async (req, res) => {
  try {
    const splits = await SplitExpense.find().sort({ date: -1, _id: -1 });
    res.json(splits);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/splits', requireDB, async (req, res) => {
  try {
    const {
      title,
      totalAmount,
      category = 'Food',
      date,
      paidBy = 'You',
      splitType = 'equal',
      notes = '',
      participants = [],
    } = req.body;
    const split = await SplitExpense.create({
      title,
      totalAmount: Number(totalAmount),
      category,
      date,
      paidBy,
      splitType,
      notes,
      participants,
    });
    res.status(201).json(split);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.patch('/api/splits/:id/settle', requireDB, async (req, res) => {
  try {
    const { participantIndex, isPaid } = req.body;
    const split = await SplitExpense.findById(req.params.id);
    if (!split) return res.status(404).json({ error: 'Split expense not found' });

    if (
      participantIndex !== undefined &&
      split.participants[participantIndex]
    ) {
      split.participants[participantIndex].isPaid =
        isPaid !== undefined ? Boolean(isPaid) : !split.participants[participantIndex].isPaid;
      split.markModified('participants');
      await split.save();
    }
    res.json(split);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/splits/:id', requireDB, async (req, res) => {
  try {
    await SplitExpense.findByIdAndDelete(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// ==========================================
// DATA SEED & CLEAR
// ==========================================

app.delete('/api/data/clear', requireDB, async (req, res) => {
  try {
    await Promise.all([
      Transaction.deleteMany({}),
      Budget.deleteMany({}),
      SavingsGoal.deleteMany({}),
      Contact.deleteMany({}),
      SplitExpense.deleteMany({}),
    ]);
    res.json({ cleared: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/data/seed', requireDB, async (req, res) => {
  try {
    await Promise.all([
      Transaction.deleteMany({}),
      Budget.deleteMany({}),
      SavingsGoal.deleteMany({}),
      Contact.deleteMany({}),
      SplitExpense.deleteMany({}),
    ]);

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const monthStr = String(month).padStart(2, '0');

    await Budget.insertMany([
      { month, year, totalBudget: 30000, category: 'ALL', categoryBudget: 30000 },
      { month, year, totalBudget: 0, category: 'Food', categoryBudget: 8000 },
      { month, year, totalBudget: 0, category: 'Shopping', categoryBudget: 6000 },
      { month, year, totalBudget: 0, category: 'Travel', categoryBudget: 4000 },
      { month, year, totalBudget: 0, category: 'Entertainment', categoryBudget: 3500 },
    ]);

    await Transaction.insertMany([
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
    ]);

    await SavingsGoal.insertMany([
      { title: 'M2 MacBook Pro for Development', targetAmount: 95000, savedAmount: 48000, deadline: `${year}-12-31` },
      { title: 'Emergency Reserve Fund', targetAmount: 25000, savedAmount: 18500, deadline: `${year}-09-30` },
      { title: 'Goa College Trip 2027', targetAmount: 15000, savedAmount: 6000, deadline: `${year + 1}-02-15` },
    ]);

    const seededContacts = await Contact.insertMany([
      { name: 'Rahul Sharma', phone: '+91 98765 43210', email: 'rahul@college.edu', upiId: 'rahul@upi', tag: 'Roommate' },
      { name: 'Priya Verma', phone: '+91 91234 56789', email: 'priya@college.edu', upiId: 'priya@okicici', tag: 'Friend' },
      { name: 'Amit Patel', phone: '+91 99887 76655', email: 'amit@college.edu', upiId: 'amit@ybl', tag: 'Classmate' },
    ]);

    await SplitExpense.insertMany([
      {
        title: 'Hostel Pizza Night',
        totalAmount: 1200,
        category: 'Food',
        date: `${year}-${monthStr}-18`,
        paidBy: 'You',
        splitType: 'equal',
        notes: 'Dominoz group order',
        participants: [
          { contactId: 'you', name: 'You', shareAmount: 400, isPaid: true },
          { contactId: seededContacts[0]._id.toString(), name: 'Rahul Sharma', shareAmount: 400, isPaid: false },
          { contactId: seededContacts[1]._id.toString(), name: 'Priya Verma', shareAmount: 400, isPaid: true },
        ],
      },
      {
        title: 'Cab to Tech Fest',
        totalAmount: 600,
        category: 'Travel',
        date: `${year}-${monthStr}-22`,
        paidBy: 'Rahul Sharma',
        splitType: 'equal',
        notes: 'Shared Uber ride',
        participants: [
          { contactId: 'you', name: 'You', shareAmount: 200, isPaid: false },
          { contactId: seededContacts[0]._id.toString(), name: 'Rahul Sharma', shareAmount: 200, isPaid: true },
          { contactId: seededContacts[2]._id.toString(), name: 'Amit Patel', shareAmount: 200, isPaid: false },
        ],
      },
    ]);

    res.json({ seeded: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

connectDB();

app.listen(PORT, () => {
  console.log(`🚀 LifeMate AI Backend API running on http://localhost:${PORT}`);
});
