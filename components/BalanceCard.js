import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { formatCurrency } from '../utils/formatters';

export const BalanceCard = ({
  totalBalance = 0,
  totalIncome = 0,
  totalExpenses = 0,
  monthlySavings = 0,
  currency = '₹',
  onAddExpense,
  onAddIncome
}) => {
  const [hideBalance, setHideBalance] = useState(false);

  return (
    <LinearGradient
      colors={['#172554', '#1E3A8A', '#1E40AF']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}
    >
      {/* Card Header */}
      <View style={styles.topRow}>
        <View style={styles.badge}>
          <Ionicons name="shield-checkmark" size={14} color="#60A5FA" />
          <Text style={styles.badgeText}>LifeMate Financial</Text>
        </View>

        <TouchableOpacity
          onPress={() => setHideBalance(!hideBalance)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.eyeBtn}
        >
          <Ionicons
            name={hideBalance ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color="#93C5FD"
          />
        </TouchableOpacity>
      </View>

      {/* Main Balance */}
      <View style={styles.balanceSection}>
        <Text style={styles.balanceLabel}>Total Net Balance</Text>
        <Text style={styles.balanceAmount}>
          {hideBalance ? '••••••••' : formatCurrency(totalBalance, currency)}
        </Text>
      </View>

      {/* Savings Metric Tag */}
      <View style={styles.savingsTag}>
        <Ionicons name="sparkles" size={13} color="#F59E0B" />
        <Text style={styles.savingsText}>
          Monthly Net Savings:{' '}
          <Text style={{ fontWeight: '700', color: monthlySavings >= 0 ? '#86EFAC' : '#FCA5A5' }}>
            {hideBalance ? '••••' : formatCurrency(monthlySavings, currency)}
          </Text>
        </Text>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Income & Expense Two Columns */}
      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <View style={[styles.statIconCircle, { backgroundColor: 'rgba(22, 163, 74, 0.25)' }]}>
            <Ionicons name="arrow-down-outline" size={16} color="#4ADE80" />
          </View>
          <View>
            <Text style={styles.statLabel}>Total Income</Text>
            <Text style={[styles.statValue, { color: '#86EFAC' }]}>
              {hideBalance ? '••••' : formatCurrency(totalIncome, currency)}
            </Text>
          </View>
        </View>

        <View style={styles.statDivider} />

        <View style={styles.statItem}>
          <View style={[styles.statIconCircle, { backgroundColor: 'rgba(220, 38, 38, 0.25)' }]}>
            <Ionicons name="arrow-up-outline" size={16} color="#F87171" />
          </View>
          <View>
            <Text style={styles.statLabel}>Total Expenses</Text>
            <Text style={[styles.statValue, { color: '#FCA5A5' }]}>
              {hideBalance ? '••••' : formatCurrency(totalExpenses, currency)}
            </Text>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
    marginHorizontal: 16,
    marginVertical: 12,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
    elevation: 8,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 6,
  },
  badgeText: {
    color: '#E0F2FE',
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  eyeBtn: {
    padding: 4,
  },
  balanceSection: {
    marginVertical: 4,
  },
  balanceLabel: {
    color: '#93C5FD',
    fontSize: 13,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  balanceAmount: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '800',
    marginTop: 4,
    letterSpacing: -0.5,
  },
  savingsTag: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  savingsText: {
    color: '#E2E8F0',
    fontSize: 12,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginVertical: 16,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  statIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statLabel: {
    color: '#93C5FD',
    fontSize: 11,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 1,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    marginHorizontal: 12,
  },
});
