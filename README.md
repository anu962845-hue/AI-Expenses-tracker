# LifeMate AI – Smart Personal Expense Manager
> **"Manage Money. Build Your Future."**

[![React Native](https://img.shields.io/badge/React%20Native-0.88.1-blue.svg)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo%20SDK-58-black.svg)](https://expo.dev/)
[![SQLite](https://img.shields.io/badge/Database-Expo%20SQLite%20(Offline%20First)-003B57.svg)](https://docs.expo.dev/versions/latest/sdk/sqlite/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

**Author:** Anurag Gupta

**LifeMate AI** is a complete, modern, professional Android Personal Expense Manager mobile application built with **React Native**, **Expo**, and **Expo Router**.

Designed specifically as a real-world **B.Tech Computer Science & Engineering (CSE) Capstone / Final Year College Project**, it also serves as a production-grade personal finance tool and a standout portfolio project for software developer interviews and resumes.

---

## 📱 Key Highlights & Features

### 1. 🌟 Luxury Fintech Dashboard
- **Dynamic Greetings & Date**: Contextual time-based greeting (*"Good Morning / Afternoon / Evening"*) with current date formatting.
- **Total Balance Luxury Card**: Navy Blue gradient card featuring:
  - Total Net Balance with an eye toggle to hide/show balances for privacy.
  - Monthly Net Savings metric indicator.
  - Total Income pill (with green up-arrow) and Total Expenses pill (with red down-arrow).
- **Quick Action Bar**: One-tap access to *Add Expense*, *Add Income*, *Budget*, *Savings Goals*, and *LifeMate AI Insights*.
- **Monthly Budget Progress Card**: Live visual bar depicting budget utilized, remaining amount, and status badge (*On Track*, *Warning 80%+*, *Budget Exceeded*).
- **Category Expense Breakdown**: Top 5 spending categories with proportional colored bars and percentages.
- **Recent Transactions Feed**: Real-time list from SQLite with category badges, amounts, and quick actions.

### 2. 💸 Income & Expense Management
- **Add Expense Screen**:
  - Validated numeric input (> 0).
  - 10 predefined categories: *Food, Shopping, Travel, Education, Entertainment, Bills, Healthcare, Recharge, Personal Care, Other*.
  - Payment methods: *Cash, UPI, Debit/Credit Card, Net Banking, Other*.
  - Date (YYYY-MM-DD), time tag, and optional notes/receipt details.
  - Automatic persistent save into SQLite with immediate dashboard synchronization.
  - Automatically checks budget thresholds and triggers warning notifications when 80% or 100% is breached.
- **Add Income Screen**:
  - Validated amount entry.
  - 7 income sources: *Salary, Pocket Money, Freelancing, Business, Gift, Scholarship, Other*.
  - Payment method received into, date, and description.
- **Edit & Delete Transactions**:
  - Tap any transaction to view details or edit title, category, date, payment method, or amount.
  - Safe deletion with native confirmation dialog.

### 3. 🔍 Complete Transaction History
- **Search & Discovery**: Live search filtering by title, category, or notes.
- **Transaction Type Filters**: Switch between *All*, *Expenses*, and *Income*.
- **Date Range Filters**: Filter by *Today*, *Past 7 Days*, *This Month*, or *All Dates*.
- **Category Horizontal Pills**: One-tap category filtering with active state indicators.
- **Multi-criteria Sorting**: Sort by *Newest First*, *Oldest First*, *Highest Amount*, or *Lowest Amount*.

### 4. 🎯 Budget Manager
- **Overall Monthly Budget**: Set maximum monthly spending target.
- **Category-Wise Spending Limits**: Set individual budget caps for high-spend categories (e.g., Food, Shopping, Travel).
- **Visual Progress Bars**: Dynamic colors:
  - 🟢 Green: On Track (< 80%)
  - 🟠 Amber: Warning (80% - 99%)
  - 🔴 Red: Exceeded (100%+)
- **Remaining Amount Calculations**: Real-time delta between set limit and actual money spent.

### 5. 🏆 Savings Tracker
- **Total Savings in Goals**: Sum of all funds allocated to personal goals.
- **Savings Goals**: Set goals with target amount, current saved amount, and target deadline.
- **Goal Deposit Modal**: Deposit extra savings towards any active goal anytime.
- **Completion Celebrations**: Visual *Achieved 🎉* badge upon reaching 100%.

### 6. 📊 Analytics & Interactive Reports
- **Time Range Selector**: View reports for *This Month*, *Past 30 Days*, *This Year*, or *All Time*.
- **Income vs Expense Comparison**: Proportional side-by-side comparison bars with net savings margin and savings rate percentage.
- **Highest Spending Category Highlight**: Smart insight card highlighting the top expense area.
- **Category Expense Distribution**: Breakdown of every expense category with amounts, percentages, and mini visual bars.
- **Financial Performance Summary Table**: Total transaction count, total income, total expenses, and savings rate.

### 7. 🤖 LifeMate AI Assistant & Insights
- **Financial Health Score (0 - 100)**: Computed based on savings rate, budget discipline, and spending ratios.
- **Smart Spending Insights**: Automated rule-based observations:
  - Super Saver alerts when savings rate > 30%.
  - High category spending warnings (e.g., Food > 35%).
  - Budget pacing alerts.
- **Ask Financial Assistant Q&A**:
  - Quick query chips (*"Where am I spending the most?"*, *"What is my monthly summary?"*, *"How are my savings goals?"*, *"Am I within my budget?"*).
  - Instant, context-aware answers generated directly from actual SQLite database records without leaking private data or requiring unsafe API keys on the client.

### 8. ⚙️ Profile, Preferences & Data Export
- **User Profile**: Customizable user name, email, and avatar initial.
- **Currency Selection**: Support for **INR (₹)** [default], **USD ($)**, **EUR (€)**, and **GBP (£)**.
- **Dark Mode / Light Mode**: Beautiful fintech theme with instant toggle and persistent state.
- **Push & Local Reminders**: Daily 8:00 PM expense reminder toggle and budget threshold alerts.
- **Export to CSV**: Export all transactions to a structured `.csv` file and share via WhatsApp, Google Drive, Gmail, or save locally.
- **Load Sample Demo Data**: One-tap demo seeder that creates realistic college student & freelance transactions, budgets, and savings goals for instant evaluation.
- **Clear All Data**: Safe reset with confirmation dialog.

---

## 🏗️ Project Architecture & Folder Structure

```
LifeMateAI/
├── app/                           # Expo Router file-based routes
│   ├── (tabs)/                    # 5-Tab Bottom Navigation
│   │   ├── _layout.js             # Bottom tab bar styling & tab definitions
│   │   ├── index.js               # Home Dashboard
│   │   ├── transactions.js        # Transaction History with search/filters/sort
│   │   ├── add.js                 # Quick selector (Add Expense / Add Income)
│   │   ├── analytics.js           # Analytics & Reports
│   │   └── profile.js             # Profile, Preferences & Settings
│   ├── _layout.js                 # Root Stack navigator, Theme & Splash Screen
│   ├── add-expense.js             # Add Expense modal screen
│   ├── add-income.js              # Add Income modal screen
│   ├── edit-transaction.js        # Edit Transaction modal screen
│   ├── budget.js                  # Budget Manager screen
│   ├── savings.js                 # Savings Tracker screen
│   └── ai-insights.js             # LifeMate AI Insights & Assistant
├── components/                    # Reusable UI components
│   ├── BalanceCard.js             # Gradient luxury card with eye toggle
│   ├── BudgetProgressCard.js      # Monthly budget progress card
│   ├── TransactionItem.js         # Transaction list row item
│   ├── QuickActions.js            # Quick action circular buttons
│   ├── CategoryBreakdown.js       # Category bar breakdown
│   └── SplashScreen.js            # Animated startup splash screen
├── database/                      # Offline SQLite Database Layer
│   └── db.js                      # Table definitions, CRUD operations, calculations
├── services/                      # Application Services
│   ├── notificationService.js     # Expo Notifications & scheduling
│   ├── exportService.js           # CSV file creation & native share
│   └── aiService.js               # Financial Health scoring & AI Assistant
├── context/                       # Global State Management
│   └── AppContext.js              # Theme, User Profile, Currency, Refresh triggers
├── utils/                         # Helper Utilities
│   └── formatters.js              # Currency formatters (₹ Lakhs/Crores), dates
├── constants/                     # Design System & Theme
│   └── theme.js                   # Color palette, categories, payment methods
├── assets/                        # App icons, splash images
├── app.json                       # Expo configuration & plugins
├── metro.config.js                # Metro bundler config
├── eas.json                       # EAS Build Android APK configuration
└── package.json                   # Dependencies & scripts
```

---

## 💾 SQLite Database Schema

The application uses **Expo SQLite** (`lifemateai.db`) for 100% offline-first structured persistence:

### 1. `users` Table
```sql
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT,
  currency TEXT DEFAULT '₹',
  createdAt TEXT
);
```

### 2. `transactions` Table
```sql
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,           -- 'income' or 'expense'
  title TEXT NOT NULL,
  amount REAL NOT NULL,
  category TEXT NOT NULL,
  date TEXT NOT NULL,           -- 'YYYY-MM-DD'
  paymentMethod TEXT,           -- 'Cash', 'UPI', 'Card', etc.
  description TEXT,
  createdAt TEXT
);
```

### 3. `budgets` Table
```sql
CREATE TABLE IF NOT EXISTS budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  month INTEGER NOT NULL,
  year INTEGER NOT NULL,
  totalBudget REAL NOT NULL,
  category TEXT,                -- 'ALL' or specific category
  categoryBudget REAL
);
```

### 4. `savings_goals` Table
```sql
CREATE TABLE IF NOT EXISTS savings_goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  targetAmount REAL NOT NULL,
  savedAmount REAL DEFAULT 0,
  deadline TEXT,
  createdAt TEXT
);
```

---

## 🧮 Financial Calculation Formulas

All metrics are computed dynamically from real transactions in SQLite:

1. **Total Net Balance** = $\sum \text{Income} - \sum \text{Expenses}$
2. **Monthly Net Savings** = $\text{Monthly Income} - \text{Monthly Expenses}$
3. **Remaining Monthly Budget** = $\text{Monthly Budget Limit} - \text{Monthly Expenses}$
4. **Budget Utilization Percentage** = $\left(\frac{\text{Monthly Expenses}}{\text{Monthly Budget Limit}}\right) \times 100$
5. **Category Budget Utilization** = $\left(\frac{\text{Category Spent}}{\text{Category Limit}}\right) \times 100$
6. **Savings Goal Progress** = $\left(\frac{\text{Saved Amount}}{\text{Target Amount}}\right) \times 100$
7. **Savings Rate Percentage** = $\left(\frac{\text{Net Monthly Savings}}{\text{Monthly Income}}\right) \times 100$

---

## 🚀 Getting Started & Installation

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- [Expo Go App](https://play.google.com/store/apps/details?id=host.exp.exponent) installed on your Android smartphone (for live testing)
- Android Studio / Emulator (optional, if testing on PC)

### Step 1: Open the Project Directory
```bash
cd LifeMateAI
```

### Step 2: Install Dependencies
```bash
npm install
```

### Step 3: Start the Development Server
```bash
npx expo start
```

### Step 4: Run on Android
1. Open the **Expo Go** app on your Android phone.
2. Scan the **QR Code** displayed in your terminal or browser.
3. The app will build and load immediately on your phone with live Fast Refresh!

---

## 📦 How to Build Standalone Android APK (EAS Build)

You can build an installable Android `.apk` file using **Expo Application Services (EAS)**:

### 1. Install EAS CLI globally
```bash
npm install -g eas-cli
```

### 2. Log in to your Expo account
```bash
eas login
```
*(If you don't have an Expo account, create a free account at [expo.dev](https://expo.dev/))*

### 3. Configure the project with EAS
```bash
cd LifeMateAI
eas build:configure
```

### 4. Build the Android APK
Run the preview profile configured in `eas.json`:
```bash
eas build -p android --profile preview
```

### 5. Download and Install
- EAS will build the `.apk` in the cloud.
- Once finished, a direct download link and QR code will appear in the terminal.
- Download the `.apk` directly to your Android device and tap to install!

---

## 🧪 Testing & College Project Demonstration Guide

When presenting this project to college professors, examiners, or technical interviewers:

1. **Demonstrate First Launch & Splash Screen**:
   - Show the smooth pulse logo animation, application name, and tagline: *"Manage Money. Build Your Future."*
2. **Load Sample Demo Data**:
   - Go to **Profile** tab → Tap **"Load Sample Demo Data"**.
   - Show how the dashboard instantly populates realistic college stipends, mess bills, metro card recharges, book purchases, and savings goals.
3. **Record a Live Expense**:
   - Tap **"Add Expense"** → Enter `₹ 450` under `Food` for *"College Cafe Lunch"* using `UPI`.
   - Tap **Save** → Show that the dashboard total balance and food category update instantly.
4. **Demonstrate Budget Manager & Alerts**:
   - Navigate to **Budget** → View the overall budget and category-wise spending limits.
   - Show the color transitions from green (*On Track*) to orange (*Warning 80%+*) to red (*Exceeded*).
5. **Demonstrate Savings Tracker**:
   - Navigate to **Savings** → Tap **Deposit** on *"M2 MacBook Pro for Development"* and add `₹ 2,000`.
   - Show the progress bar advance.
6. **Demonstrate Filter & Search**:
   - Go to **Transactions** tab → Type *"Metro"* in the search bar or tap the *"Education"* category pill.
   - Change sort order to *"Highest Amount"*.
7. **Demonstrate Analytics & Charts**:
   - Go to **Analytics** tab → Switch between *This Month*, *30 Days*, and *This Year*.
   - Point out the Income vs Expense visual comparison and top spending category insights.
8. **Demonstrate LifeMate AI Assistant**:
   - Tap **"LifeMate AI"** chip on Home or in Quick Actions.
   - Tap the prompt chip *"Where am I spending the most?"* or *"What is my monthly summary?"*.
   - Show the intelligent, data-backed advice computed directly from their SQLite records.
9. **Demonstrate CSV Export**:
   - Go to **Profile** → Tap **"Export Transactions to CSV"**.
   - Show the native share sheet offering to send the spreadsheet to Google Drive, WhatsApp, or Gmail.
10. **Demonstrate Dark / Light Mode**:
    - Toggle the **Dark Mode** switch in Profile to showcase the high-contrast fintech dark aesthetic.

---

## 📄 License
This project is open-source under the [MIT License](LICENSE).
Feel free to use it for educational purposes, college submissions, and personal finance management!
