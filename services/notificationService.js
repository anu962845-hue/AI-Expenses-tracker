import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform, Alert } from 'react-native';
import {
  getBudgetDetails,
  getAllSplitExpenses,
  getAllSavingsGoals,
  getRecentTransactions
} from '../database/db';
import { formatCurrency } from '../utils/formatters';

const NOTIF_SETTINGS_KEY = '@lifemate_notif_settings';

// Configure notification behavior
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const getNotificationSettings = async () => {
  try {
    const saved = await AsyncStorage.getItem(NOTIF_SETTINGS_KEY);
    if (saved) {
      return {
        dailyReminder: true,
        budgetAlerts: true,
        savingsReminder: true,
        splitReminder: true,
        ...JSON.parse(saved),
      };
    }
  } catch (e) {
    console.error('Error reading notif settings', e);
  }
  return {
    dailyReminder: true,
    budgetAlerts: true,
    savingsReminder: true,
    splitReminder: true,
  };
};

export const saveNotificationSettings = async (settings) => {
  try {
    await AsyncStorage.setItem(NOTIF_SETTINGS_KEY, JSON.stringify(settings));
    if (settings.dailyReminder) {
      await scheduleDailyReminder();
    } else {
      await cancelDailyReminder();
    }
  } catch (e) {
    console.error('Error saving notif settings', e);
  }
};

export const requestNotificationPermission = async () => {
  if (Platform.OS === 'web') return true;
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    return finalStatus === 'granted';
  } catch (e) {
    console.warn('Notification permission error', e);
    return false;
  }
};

export const scheduleDailyReminder = async () => {
  try {
    await cancelDailyReminder();
    if (Platform.OS === 'web') return;

    await Notifications.scheduleNotificationAsync({
      identifier: 'daily-expense-reminder',
      content: {
        title: '💰 LifeMate AI Daily Reminder',
        body: 'Did you make any purchases today? Take 30 seconds to track your expenses!',
        sound: true,
      },
      trigger: {
        type: 'daily',
        hour: 20,
        minute: 0,
      },
    });
  } catch (e) {
    console.warn('Could not schedule reminder', e);
  }
};

export const cancelDailyReminder = async () => {
  try {
    await Notifications.cancelScheduledNotificationAsync('daily-expense-reminder');
  } catch {
    // Ignore error
  }
};

export const triggerBudgetWarningNotification = async (category, percentage) => {
  try {
    const settings = await getNotificationSettings();
    if (!settings.budgetAlerts || Platform.OS === 'web') return;

    let title = '⚠️ Budget Warning';
    let body = `You have used ${percentage.toFixed(0)}% of your ${category} budget. Consider cutting back!`;

    if (percentage >= 100) {
      title = '🚨 Budget Exceeded Alert!';
      body = `Alert: You have exceeded 100% of your ${category} budget!`;
    }

    await Notifications.scheduleNotificationAsync({
      content: { title, body, sound: true },
      trigger: null,
    });
  } catch (e) {
    console.warn('Error firing budget alert', e);
  }
};

export const sendTestNotification = async () => {
  if (Platform.OS === 'web') {
    window.alert('🔔 LifeMate AI Notification: Daily expense reminders & budget alerts are active!');
    return true;
  }
  const granted = await requestNotificationPermission();
  if (!granted) {
    Alert.alert('Permission Required', 'Please enable notifications in device settings.');
    return false;
  }
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🔔 LifeMate AI Alert Test',
      body: 'Your budget warnings, split reminders, and daily reminders are working!',
      sound: true,
    },
    trigger: null,
  });
  return true;
};

/**
 * Generates live actionable notifications based on Budget, Split Expenses, and Savings Goals
 */
export const getSmartNotifications = async (currency = '₹') => {
  const settings = await getNotificationSettings();
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();

  const [budgetInfo, splits, goals, recent] = await Promise.all([
    getBudgetDetails(month, year),
    getAllSplitExpenses(),
    getAllSavingsGoals(),
    getRecentTransactions(3),
  ]);

  const items = [];

  // 1. Overall & Category Budget Alerts
  if (settings.budgetAlerts && budgetInfo) {
    if (budgetInfo.overallBudget > 0 && budgetInfo.overallUsagePercent >= 100) {
      items.push({
        id: 'budget-over',
        type: 'danger',
        title: 'Monthly Budget Exceeded!',
        message: `You have spent ${formatCurrency(budgetInfo.overallSpent, currency)} against your ${formatCurrency(budgetInfo.overallBudget, currency)} budget (${budgetInfo.overallUsagePercent.toFixed(0)}%).`,
        route: '/budget',
        icon: 'alert-circle',
      });
    } else if (budgetInfo.overallBudget > 0 && budgetInfo.overallUsagePercent >= 80) {
      items.push({
        id: 'budget-warn',
        type: 'warning',
        title: 'Approaching Monthly Budget',
        message: `${budgetInfo.overallUsagePercent.toFixed(0)}% of your monthly budget has been used.`,
        route: '/budget',
        icon: 'warning',
      });
    }

    (budgetInfo.categoryBudgets || []).forEach((cb) => {
      if (cb.usagePercent >= 100) {
        items.push({
          id: `cat-over-${cb.category}`,
          type: 'danger',
          title: `${cb.category} Budget Exceeded`,
          message: `Spent ${formatCurrency(cb.spent, currency)} of ${formatCurrency(cb.categoryBudget, currency)} limit.`,
          route: '/budget',
          icon: 'flame',
        });
      }
    });
  }

  // 2. Split Expense Pending Settlements
  if (settings.splitReminder && Array.isArray(splits)) {
    splits.forEach((s) => {
      const sid = String(s.id ?? s._id);
      const pendingOthers = (s.participants || []).filter((p) => p.name !== 'You' && !p.isPaid);
      const youOwePart = (s.participants || []).find((p) => p.name === 'You' && !p.isPaid);

      if (s.paidBy === 'You' && pendingOthers.length > 0) {
        const sumPending = pendingOthers.reduce((acc, p) => acc + Number(p.shareAmount || 0), 0);
        items.push({
          id: `split-owed-${sid}`,
          type: 'info',
          title: `Pending Split Settlement: ${s.title}`,
          message: `${pendingOthers.map((p) => p.name).join(', ')} owe you ${formatCurrency(sumPending, currency)}.`,
          route: '/split-expenses',
          icon: 'git-branch',
        });
      } else if (s.paidBy !== 'You' && youOwePart) {
        items.push({
          id: `split-owe-${sid}`,
          type: 'warning',
          title: `Payment Due to ${s.paidBy}`,
          message: `You owe ${formatCurrency(youOwePart.shareAmount, currency)} for "${s.title}".`,
          route: '/split-expenses',
          icon: 'cash',
        });
      }
    });
  }

  // 3. Savings Goal Milestones
  if (settings.savingsReminder && Array.isArray(goals)) {
    goals.forEach((g) => {
      const gid = String(g.id ?? g._id);
      const pct = g.targetAmount > 0 ? (g.savedAmount / g.targetAmount) * 100 : 0;
      if (pct >= 100) {
        items.push({
          id: `goal-done-${gid}`,
          type: 'success',
          title: `Goal Achieved: ${g.title} 🎉`,
          message: `You reached ${formatCurrency(g.targetAmount, currency)}!`,
          route: '/savings',
          icon: 'trophy',
        });
      } else if (pct >= 75) {
        items.push({
          id: `goal-near-${gid}`,
          type: 'info',
          title: `Almost There: ${g.title}`,
          message: `You have saved ${pct.toFixed(0)}% of your ${formatCurrency(g.targetAmount, currency)} target.`,
          route: '/savings',
          icon: 'flag',
        });
      }
    });
  }

  // 4. Daily Expense Tracking Reminder
  if (settings.dailyReminder) {
    const todayStr = now.toISOString().split('T')[0];
    const loggedToday = (recent || []).some((t) => t.date === todayStr);
    if (!loggedToday) {
      items.push({
        id: 'daily-log',
        type: 'info',
        title: 'Daily Expense Reminder',
        message: 'No expenses logged today yet. Remember to record today’s spending before 8:00 PM!',
        route: '/add-expense',
        icon: 'alarm',
      });
    }
  }

  return items;
};
