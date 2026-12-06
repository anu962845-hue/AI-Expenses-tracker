import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useFocusEffect } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { BalanceCard } from '../../components/BalanceCard';
import { BudgetProgressCard } from '../../components/BudgetProgressCard';
import { QuickActions } from '../../components/QuickActions';
import { TransactionItem } from '../../components/TransactionItem';
import { TransactionActionModal } from '../../components/TransactionActionModal';
import { CategoryBreakdown } from '../../components/CategoryBreakdown';
import { getCategoryExpenseBreakdown, deleteTransaction } from '../../database/db';
import { getSmartNotifications } from '../../services/notificationService';
import { COLORS } from '../../constants/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { theme, isDark, user, currency, metrics, recentTransactions, refreshData } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [categories, setCategories] = useState([]);
  const [notifCount, setNotifCount] = useState(0);
  const [selectedTx, setSelectedTx] = useState(null);
  const [modalMode, setModalMode] = useState('details'); // 'details' | 'confirm-delete'

  // Dynamic greeting based on current time
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  const loadCategoryData = useCallback(async () => {
    const now = new Date();
    const [data, alerts] = await Promise.all([
      getCategoryExpenseBreakdown(now.getMonth() + 1, now.getFullYear()),
      getSmartNotifications(currency),
    ]);
    setCategories(data);
    setNotifCount((alerts || []).length);
  }, [currency]);

  useFocusEffect(
    useCallback(() => {
      refreshData();
      loadCategoryData();
    }, [refreshData, loadCategoryData])
  );

  useEffect(() => {
    loadCategoryData();
  }, [loadCategoryData, recentTransactions]);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshData();
    await loadCategoryData();
    setRefreshing(false);
  };

  const handleTransactionPress = (t) => {
    setSelectedTx(t);
    setModalMode('details');
  };

  const handleEditTx = (t) => {
    setSelectedTx(null);
    router.push({ pathname: '/edit-transaction', params: { id: t.id ?? t._id } });
  };

  const handleDeletePrompt = (t) => {
    setSelectedTx(t);
    setModalMode('confirm-delete');
  };

  const handleConfirmDelete = async (t) => {
    await deleteTransaction(t.id ?? t._id);
    setSelectedTx(null);
    await refreshData();
    await loadCategoryData();
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[COLORS.secondary]}
            tintColor={COLORS.secondary}
          />
        }
      >
        <LinearGradient
          colors={isDark ? ['#2E1065', '#0F0D1A'] : ['#EDE9FE', '#F6F5FB']}
          style={styles.topGradientBackdrop}
        />
        {/* Top Header */}
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.greetingSub, { color: theme.textSecondary }]}>
              {getGreeting()},
            </Text>
            <Text style={[styles.userName, { color: theme.text }]}>
              {user.name || 'User'} 👋
            </Text>
            <Text style={[styles.dateText, { color: theme.textMuted }]}>{formattedDate}</Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              style={[styles.bellBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => router.push('/notifications')}
              activeOpacity={0.7}
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={19} color={theme.text} />
              {notifCount > 0 && (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>{notifCount > 9 ? '9+' : notifCount}</Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.aiChip, { backgroundColor: isDark ? '#1E293B' : '#EDE9FE' }]}
              onPress={() => router.push('/ai-insights')}
              activeOpacity={0.7}
            >
              <Ionicons name="sparkles" size={16} color="#8B5CF6" />
              <Text style={styles.aiChipText}>LifeMate AI</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Total Balance Luxury Card */}
        <BalanceCard
          totalBalance={metrics.totalBalance}
          totalIncome={metrics.totalIncome}
          totalExpenses={metrics.totalExpenses}
          monthlySavings={metrics.monthlySavings}
          currency={currency}
          onAddExpense={() => router.push('/add-expense')}
          onAddIncome={() => router.push('/add-income')}
        />

        {/* Quick Action Buttons */}
        <QuickActions />

        {/* Monthly Budget Progress Card */}
        <BudgetProgressCard
          budget={metrics.monthlyBudget}
          spent={metrics.monthlyExpenses}
          remaining={metrics.remainingBudget}
          percentage={metrics.budgetUsagePercent}
        />

        {/* Category Expense Breakdown */}
        <CategoryBreakdown
          categories={categories}
          totalExpense={metrics.monthlyExpenses}
        />

        {/* Recent Transactions Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Recent Transactions</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/transactions')}>
            <Text style={[styles.viewAllText, { color: COLORS.secondary }]}>View All</Text>
          </TouchableOpacity>
        </View>

        {recentTransactions.length === 0 ? (
          <View style={[styles.emptyBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="receipt-outline" size={40} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No transactions yet</Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Tap the buttons above to record your first expense or income.
            </Text>
          </View>
        ) : (
          recentTransactions.map((item) => (
            <TransactionItem
              key={String(item.id ?? item._id)}
              transaction={item}
              onPress={handleTransactionPress}
              onLongPress={handleDeletePrompt}
              onEdit={handleEditTx}
              onDelete={handleDeletePrompt}
            />
          ))
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      <TransactionActionModal
        visible={!!selectedTx}
        mode={modalMode}
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onEdit={handleEditTx}
        onSwitchToDelete={() => setModalMode('confirm-delete')}
        onConfirmDelete={handleConfirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: StatusBar.currentHeight ? StatusBar.currentHeight + 8 : 16,
    paddingBottom: 20,
    position: 'relative',
  },
  topGradientBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 240,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  greetingSub: {
    fontSize: 13,
    fontWeight: '500',
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  dateText: {
    fontSize: 12,
    marginTop: 2,
  },
  aiChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#C4B5FD',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.expense,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  aiChipText: {
    color: '#7C3AED',
    fontSize: 12,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    marginHorizontal: 16,
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginVertical: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 6,
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
  },
});
