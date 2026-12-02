import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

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
      return JSON.parse(saved);
    }
  } catch (e) {
    console.error('Error reading notif settings', e);
  }
  return {
    dailyReminder: true,
    budgetAlerts: true,
    savingsReminder: true,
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
    // Cancel any existing daily reminder first
    await cancelDailyReminder();

    if (Platform.OS === 'web') return;

    await Notifications.scheduleNotificationAsync({
      identifier: 'daily-expense-reminder',
      content: {
        title: '💰 LifeMate AI Daily Reminder',
        body: "Did you make any purchases today? Take 30 seconds to track your expenses!",
        sound: true,
      },
      trigger: {
        type: 'daily',
        hour: 20, // 8:00 PM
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
  } catch (e) {
    // Ignore error
  }
};

export const triggerBudgetWarningNotification = async (category, percentage) => {
  try {
    const settings = await getNotificationSettings();
    if (!settings.budgetAlerts) return;

    let title = '⚠️ Budget Warning';
    let body = `You have used ${percentage.toFixed(0)}% of your ${category} budget. Consider cutting back!`;

    if (percentage >= 100) {
      title = '🚨 Budget Exceeded Alert!';
      body = `Alert: You have exceeded 100% of your ${category} budget!`;
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null, // Send immediately
    });
  } catch (e) {
    console.warn('Error firing budget alert', e);
  }
};
