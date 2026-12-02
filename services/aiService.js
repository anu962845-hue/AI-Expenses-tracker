import { getFinancialMetrics, getCategoryExpenseBreakdown, getAllTransactions, getAllSavingsGoals } from '../database/db';

/**
 * Analyzes current financial health and spending patterns
 */
export const generateFinancialInsights = async () => {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const metrics = await getFinancialMetrics(currentMonth, currentYear);
  const categories = await getCategoryExpenseBreakdown(currentMonth, currentYear);
  const goals = await getAllSavingsGoals();

  const insights = [];
  let score = 75; // Default baseline score

  const {
    monthlyIncome,
    monthlyExpenses,
    monthlySavings,
    monthlyBudget,
    budgetUsagePercent
  } = metrics;

  // 1. Savings Rate Analysis
  const savingsRate = monthlyIncome > 0 ? (monthlySavings / monthlyIncome) * 100 : 0;

  if (monthlyIncome === 0 && monthlyExpenses > 0) {
    insights.push({
      type: 'warning',
      title: 'No Income Recorded',
      description: 'You have expenses logged this month without any income recorded. Remember to log your salary, stipend, or pocket money.',
      icon: 'alert-circle-outline'
    });
    score -= 15;
  } else if (savingsRate >= 30) {
    insights.push({
      type: 'success',
      title: 'Super Saver! 🌟',
      description: `Impressive! You are saving ${savingsRate.toFixed(1)}% of your monthly income, exceeding the recommended 20% benchmark.`,
      icon: 'trophy-outline'
    });
    score += 15;
  } else if (savingsRate >= 15) {
    insights.push({
      type: 'info',
      title: 'Healthy Savings Rate',
      description: `You are currently saving ${savingsRate.toFixed(1)}% of your income. Increasing it towards 25% will fast-track your goals.`,
      icon: 'shield-checkmark-outline'
    });
    score += 5;
  } else if (savingsRate > 0) {
    insights.push({
      type: 'warning',
      title: 'Low Savings Margin',
      description: `You are saving only ${savingsRate.toFixed(1)}% of your income. Consider curbing non-essential spending.`,
      icon: 'trending-down-outline'
    });
    score -= 10;
  } else if (monthlyIncome > 0 && monthlyExpenses > monthlyIncome) {
    insights.push({
      type: 'danger',
      title: 'Expenses Exceed Income! ⚠️',
      description: `You have spent more than you earned this month (Deficit: ₹${Math.abs(monthlySavings).toFixed(2)}). Immediate reduction in discretionary spends is advised.`,
      icon: 'warning-outline'
    });
    score -= 25;
  }

  // 2. Budget Discipline
  if (monthlyBudget > 0) {
    if (budgetUsagePercent > 100) {
      insights.push({
        type: 'danger',
        title: 'Budget Limit Exceeded',
        description: `You have exhausted ${budgetUsagePercent.toFixed(0)}% of your total monthly budget. Try freezing non-urgent purchases.`,
        icon: 'flame-outline'
      });
      score -= 15;
    } else if (budgetUsagePercent >= 80) {
      insights.push({
        type: 'warning',
        title: 'Approaching Budget Cap',
        description: `You have consumed ${budgetUsagePercent.toFixed(0)}% of your monthly budget. Pacing your expenses will prevent overspending.`,
        icon: 'speedometer-outline'
      });
      score -= 5;
    } else {
      insights.push({
        type: 'success',
        title: 'Budget Under Control',
        description: `Great discipline! Only ${budgetUsagePercent.toFixed(0)}% of your monthly budget has been utilized.`,
        icon: 'checkmark-circle-outline'
      });
      score += 10;
    }
  }

  // 3. Category Concentration Analysis
  if (categories && categories.length > 0) {
    const topCategory = categories[0];
    if (Number(topCategory.percentage) >= 35) {
      insights.push({
        type: 'info',
        title: `High ${topCategory.category} Spending`,
        description: `${topCategory.category} accounts for ${topCategory.percentage}% of your expenses. Reviewing recurring subscriptions or eating out can yield high savings.`,
        icon: 'pie-chart-outline'
      });
    }
  }

  // 4. Savings Goals Progress
  if (goals && goals.length > 0) {
    const totalTarget = goals.reduce((acc, g) => acc + (g.targetAmount || 0), 0);
    const totalSaved = goals.reduce((acc, g) => acc + (g.savedAmount || 0), 0);
    const goalRatio = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

    insights.push({
      type: 'info',
      title: `${goals.length} Active Financial Goals`,
      description: `You have saved ₹${totalSaved.toLocaleString()} towards your combined target of ₹${totalTarget.toLocaleString()} (${goalRatio.toFixed(0)}% achieved).`,
      icon: 'flag-outline'
    });
  }

  // Clamp score between 10 and 100
  const normalizedScore = Math.max(10, Math.min(100, score));

  return {
    score: normalizedScore,
    status: normalizedScore >= 80 ? 'Excellent' : normalizedScore >= 60 ? 'Good' : 'Needs Attention',
    insights,
    metrics,
    categories
  };
};

/**
 * Intelligent financial assistant query responder
 */
export const askFinancialAssistant = async (queryText) => {
  const q = queryText.toLowerCase();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const metrics = await getFinancialMetrics(month, year);
  const categories = await getCategoryExpenseBreakdown(month, year);
  const goals = await getAllSavingsGoals();

  if (q.includes('spend') || q.includes('expense') || q.includes('where')) {
    if (!categories.length) {
      return "You haven't logged any expenses for this month yet. Tap the '+' button to log your first expense!";
    }
    const top = categories[0];
    return `Your highest spending category this month is **${top.category}**, accounting for **₹${top.amount.toLocaleString()}** (${top.percentage}% of total expenses). Total expenses this month stand at **₹${metrics.monthlyExpenses.toLocaleString()}**.`;
  }

  if (q.includes('save') || q.includes('saving') || q.includes('goal')) {
    if (!goals.length) {
      return "You don't have any savings goals set up yet. Setting a goal (like an emergency fund or new gadget) helps build disciplined financial habits!";
    }
    const goalList = goals.map(g => `• **${g.title}**: ₹${g.savedAmount.toLocaleString()} / ₹${g.targetAmount.toLocaleString()} (${((g.savedAmount / g.targetAmount) * 100).toFixed(0)}%)`).join('\n');
    return `Here is your current savings goal status:\n\n${goalList}\n\nYour monthly savings currently stand at **₹${metrics.monthlySavings.toLocaleString()}**.`;
  }

  if (q.includes('budget') || q.includes('limit')) {
    if (metrics.monthlyBudget === 0) {
      return "You have not set a monthly budget yet! Setting a budget in the **Budget Manager** helps you keep your expenses in check.";
    }
    return `Your monthly budget is **₹${metrics.monthlyBudget.toLocaleString()}**. You have spent **₹${metrics.monthlyExpenses.toLocaleString()}** (${metrics.budgetUsagePercent.toFixed(1)}%), leaving **₹${metrics.remainingBudget.toLocaleString()}** remaining for the rest of this month.`;
  }

  if (q.includes('summary') || q.includes('balance') || q.includes('health') || q.includes('how')) {
    return `📊 **Monthly Financial Summary**:\n• Total Balance: ₹${metrics.totalBalance.toLocaleString()}\n• Income this month: ₹${metrics.monthlyIncome.toLocaleString()}\n• Expenses this month: ₹${metrics.monthlyExpenses.toLocaleString()}\n• Net Monthly Savings: ₹${metrics.monthlySavings.toLocaleString()}\n• Budget Left: ₹${metrics.remainingBudget.toLocaleString()}`;
  }

  // Default smart financial guidance
  return `LifeMate AI suggests following the **50-30-20 rule**: 50% for Needs (food, rent, bills), 30% for Wants (shopping, entertainment), and 20% dedicated to Savings & Investments. You can ask me about your highest spending categories, budget status, or savings goals anytime!`;
};
