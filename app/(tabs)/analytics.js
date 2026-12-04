import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  RefreshControl
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { getAllTransactions, getCategoryExpenseBreakdown } from '../../database/db';
import { exportFinancialReportPDF } from '../../services/pdfService';
import { formatCurrency } from '../../utils/formatters';
import { EXPENSE_CATEGORIES, COLORS } from '../../constants/theme';

export default function AnalyticsScreen() {
  const { theme, isDark, currency, metrics } = useApp();

  const [timeRange, setTimeRange] = useState('month'); // 'month' | '30days' | 'year' | 'all'
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    const today = new Date();
    const currentMonth = today.getMonth() + 1;
    const currentYear = today.getFullYear();

    let catData = [];
    let txList = [];

    if (timeRange === 'month') {
      catData = await getCategoryExpenseBreakdown(currentMonth, currentYear);
      const monthPrefix = `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`;
      txList = await getAllTransactions({ startDate: monthPrefix });
    } else if (timeRange === '30days') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      const start = d.toISOString().split('T')[0];
      txList = await getAllTransactions({ startDate: start });
      catData = await getCategoryExpenseBreakdown(); // overall
    } else if (timeRange === 'year') {
      const start = `${currentYear}-01-01`;
      txList = await getAllTransactions({ startDate: start });
      catData = await getCategoryExpenseBreakdown();
    } else {
      catData = await getCategoryExpenseBreakdown();
      txList = await getAllTransactions();
    }

    setCategories(catData);
    setTransactions(txList);
  }, [timeRange]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  // Compute stats for the current time range
  const totalIncomeInRange = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpenseInRange = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const netSavingsInRange = totalIncomeInRange - totalExpenseInRange;
  const savingsRate = totalIncomeInRange > 0 ? (netSavingsInRange / totalIncomeInRange) * 100 : 0;

  const topCategory = categories.length > 0 ? categories[0] : null;

  // Comparison bar calculation
  const maxComparison = Math.max(totalIncomeInRange, totalExpenseInRange, 1);
  const incomeBarWidth = (totalIncomeInRange / maxComparison) * 100;
  const expenseBarWidth = (totalExpenseInRange / maxComparison) * 100;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.secondary]} />
        }
      >
        {/* Time Range Selector */}
        <View style={[styles.rangeTabs, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {[
            { id: 'month', label: 'This Month' },
            { id: '30days', label: '30 Days' },
            { id: 'year', label: 'This Year' },
            { id: 'all', label: 'All Time' },
          ].map((tab) => {
            const isSelected = timeRange === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[
                  styles.rangeTab,
                  {
                    backgroundColor: isSelected ? COLORS.secondary : 'transparent',
                  },
                ]}
                onPress={() => setTimeRange(tab.id)}
              >
                <Text
                  style={[
                    styles.rangeTabText,
                    {
                      color: isSelected ? '#FFFFFF' : theme.textSecondary,
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Income vs Expense Comparison Card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Income vs Expenses</Text>

          {/* Income Bar */}
          <View style={styles.compItem}>
            <View style={styles.compLabelRow}>
              <View style={styles.dotAndName}>
                <View style={[styles.colorDot, { backgroundColor: COLORS.success }]} />
                <Text style={[styles.compName, { color: theme.text }]}>Income</Text>
              </View>
              <Text style={[styles.compAmount, { color: COLORS.success }]}>
                {formatCurrency(totalIncomeInRange, currency)}
              </Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: theme.borderLight }]}>
              <View
                style={[
                  styles.barFill,
                  { backgroundColor: COLORS.success, width: `${incomeBarWidth}%` },
                ]}
              />
            </View>
          </View>

          {/* Expense Bar */}
          <View style={styles.compItem}>
            <View style={styles.compLabelRow}>
              <View style={styles.dotAndName}>
                <View style={[styles.colorDot, { backgroundColor: COLORS.expense }]} />
                <Text style={[styles.compName, { color: theme.text }]}>Expenses</Text>
              </View>
              <Text style={[styles.compAmount, { color: COLORS.expense }]}>
                {formatCurrency(totalExpenseInRange, currency)}
              </Text>
            </View>
            <View style={[styles.barTrack, { backgroundColor: theme.borderLight }]}>
              <View
                style={[
                  styles.barFill,
                  { backgroundColor: COLORS.expense, width: `${expenseBarWidth}%` },
                ]}
              />
            </View>
          </View>

          {/* Net Margin Row */}
          <View style={[styles.netMarginRow, { borderTopColor: theme.border }]}>
            <Text style={[styles.netLabel, { color: theme.textSecondary }]}>Net Savings Margin</Text>
            <Text
              style={[
                styles.netValue,
                { color: netSavingsInRange >= 0 ? COLORS.success : COLORS.expense },
              ]}
            >
              {formatCurrency(netSavingsInRange, currency)} ({savingsRate.toFixed(1)}%)
            </Text>
          </View>
        </View>

        {/* Highest Spending Category Insight Banner */}
        {topCategory && (
          <View style={[styles.insightCard, { backgroundColor: isDark ? '#1E293B' : '#FEF3C7', borderColor: '#F59E0B' }]}>
            <Ionicons name="bulb" size={24} color="#D97706" />
            <View style={{ flex: 1 }}>
              <Text style={styles.insightTitle}>Highest Spending: {topCategory.category}</Text>
              <Text style={styles.insightDesc}>
                {topCategory.category} represents {topCategory.percentage}% of your expenses ({formatCurrency(topCategory.amount, currency)}).
              </Text>
            </View>
          </View>
        )}

        {/* Category-Wise Expense Distribution */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Category Breakdown</Text>

          {categories.length === 0 ? (
            <Text style={[styles.noDataText, { color: theme.textMuted }]}>
              No expense transactions logged in this timeframe.
            </Text>
          ) : (
            categories.map((cat) => {
              const meta = EXPENSE_CATEGORIES.find((c) => c.id === cat.category) || {
                color: COLORS.secondary,
                icon: 'pricetag-outline',
                bg: COLORS.secondary + '20',
              };
              const pct = parseFloat(cat.percentage) || 0;

              return (
                <View key={cat.category} style={styles.categoryRow}>
                  <View style={styles.catLeftCol}>
                    <View style={[styles.catIconCircle, { backgroundColor: meta.bg }]}>
                      <Ionicons name={meta.icon} size={16} color={meta.color} />
                    </View>
                    <View>
                      <Text style={[styles.catTitleText, { color: theme.text }]}>{cat.category}</Text>
                      <Text style={[styles.catPctText, { color: theme.textMuted }]}>{pct}% of total</Text>
                    </View>
                  </View>

                  <View style={{ alignItems: 'flex-end', flex: 1, marginLeft: 12 }}>
                    <Text style={[styles.catAmountText, { color: theme.text }]}>
                      {formatCurrency(cat.amount, currency)}
                    </Text>
                    <View style={[styles.miniBarTrack, { backgroundColor: theme.borderLight }]}>
                      <View
                        style={[
                          styles.miniBarFill,
                          { backgroundColor: meta.color, width: `${Math.min(100, Math.max(3, pct))}%` },
                        ]}
                      />
                    </View>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Financial Summary Table */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>Financial Performance Summary</Text>

          <View style={styles.summaryItem}>
            <Text style={[styles.sumLabel, { color: theme.textSecondary }]}>Total Transactions</Text>
            <Text style={[styles.sumVal, { color: theme.text }]}>{transactions.length}</Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={[styles.sumLabel, { color: theme.textSecondary }]}>Total Income</Text>
            <Text style={[styles.sumVal, { color: COLORS.success }]}>
              {formatCurrency(totalIncomeInRange, currency)}
            </Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={[styles.sumLabel, { color: theme.textSecondary }]}>Total Expenses</Text>
            <Text style={[styles.sumVal, { color: COLORS.expense }]}>
              {formatCurrency(totalExpenseInRange, currency)}
            </Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={[styles.sumLabel, { color: theme.textSecondary }]}>Savings Rate</Text>
            <Text
              style={[
                styles.sumVal,
                { color: savingsRate >= 20 ? COLORS.success : COLORS.warning },
              ]}
            >
              {savingsRate.toFixed(1)}%
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.pdfBtn, { backgroundColor: COLORS.primary }]}
          onPress={exportFinancialReportPDF}
          activeOpacity={0.85}
        >
          <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />
          <Text style={styles.pdfBtnText}>Download / Export PDF Report</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scroll: {
    padding: 16,
  },
  rangeTabs: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    marginBottom: 16,
  },
  rangeTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
  },
  rangeTabText: {
    fontSize: 12,
  },
  card: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  compItem: {
    marginBottom: 12,
  },
  compLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  dotAndName: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  colorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  compName: {
    fontSize: 13,
    fontWeight: '600',
  },
  compAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  netMarginRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: 12,
    marginTop: 6,
  },
  netLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  netValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  insightCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  insightTitle: {
    color: '#92400E',
    fontSize: 13,
    fontWeight: '700',
  },
  insightDesc: {
    color: '#B45309',
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  noDataText: {
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 12,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  catLeftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catTitleText: {
    fontSize: 13,
    fontWeight: '600',
  },
  catPctText: {
    fontSize: 11,
  },
  catAmountText: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  miniBarTrack: {
    width: 100,
    height: 5,
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  miniBarFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  summaryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  sumLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  sumVal: {
    fontSize: 14,
    fontWeight: '700',
  },
  pdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    marginBottom: 8,
  },
  pdfBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
