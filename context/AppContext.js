import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  initDatabase,
  getUserProfile,
  updateUserProfile,
  getFinancialMetrics,
  getRecentTransactions,
  seedSampleData,
  clearAllData,
  getConnectionMode,
  refreshConnectionMode
} from '../database/db';
import { scheduleDailyReminder } from '../services/notificationService';
import { COLORS } from '../constants/theme';

const THEME_STORAGE_KEY = '@lifemate_theme_mode';

const AppContext = createContext(null);

export const AppProvider = ({ children }) => {
  const systemColorScheme = useColorScheme();
  const [themeMode, setThemeMode] = useState('system'); // 'light' | 'dark' | 'system'
  const [user, setUser] = useState({ name: 'Alex Kumar', email: 'alex.kumar@college.edu', currency: '₹' });
  const [metrics, setMetrics] = useState({
    totalBalance: 0,
    totalIncome: 0,
    totalExpenses: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    monthlySavings: 0,
    monthlyBudget: 0,
    remainingBudget: 0,
    budgetUsagePercent: 0
  });
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [dbMode, setDbMode] = useState('sqlite');
  const [isReady, setIsReady] = useState(false);

  // Determine actual active theme
  const isDark =
    themeMode === 'system'
      ? systemColorScheme === 'dark'
      : themeMode === 'dark';

  const currentTheme = isDark ? COLORS.dark : {
    background: COLORS.background,
    card: COLORS.card,
    cardAlt: COLORS.cardAlt,
    text: COLORS.text,
    textSecondary: COLORS.textSecondary,
    textMuted: COLORS.textMuted,
    border: COLORS.border,
    borderLight: COLORS.borderLight,
  };

  const refreshData = useCallback(async () => {
    try {
      await refreshConnectionMode();
      setDbMode(getConnectionMode());
      const today = new Date();
      const currentMonth = today.getMonth() + 1;
      const currentYear = today.getFullYear();

      const [userData, financialData, recentList] = await Promise.all([
        getUserProfile(),
        getFinancialMetrics(currentMonth, currentYear),
        getRecentTransactions(8)
      ]);

      if (userData) setUser(userData);
      if (financialData) setMetrics(financialData);
      if (recentList) setRecentTransactions(recentList);
      setDbMode(getConnectionMode());
    } catch (err) {
      console.error('Error refreshing app data', err);
    }
  }, []);

  // Initialize DB and settings on startup
  useEffect(() => {
    const startup = async () => {
      try {
        await initDatabase();

        // Load theme mode from storage
        const savedTheme = await AsyncStorage.getItem(THEME_STORAGE_KEY);
        if (savedTheme) {
          setThemeMode(savedTheme);
        }

        await refreshData();
        await scheduleDailyReminder();
      } catch (err) {
        console.error('App startup error', err);
      } finally {
        setIsReady(true);
      }
    };
    startup();
  }, [refreshData]);

  const updateTheme = async (mode) => {
    try {
      setThemeMode(mode);
      await AsyncStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch (e) {
      console.warn('Failed saving theme mode', e);
    }
  };

  const updateProfile = async (newProfile) => {
    await updateUserProfile(newProfile);
    setUser(newProfile);
    await refreshData();
  };

  const handleSeedData = async () => {
    await seedSampleData();
    await refreshData();
  };

  const handleClearData = async () => {
    await clearAllData();
    await refreshData();
  };

  return (
    <AppContext.Provider
      value={{
        isReady,
        themeMode,
        isDark,
        theme: currentTheme,
        colors: COLORS,
        user,
        currency: user.currency || '₹',
        dbMode,
        metrics,
        recentTransactions,
        refreshData,
        updateTheme,
        updateProfile,
        loadDemoData: handleSeedData,
        clearData: handleClearData
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
