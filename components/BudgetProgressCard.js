import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { formatCurrency } from '../utils/formatters';
import { COLORS } from '../constants/theme';
import { useApp } from '../context/AppContext';

export const BudgetProgressCard = ({
  budget = 0,
  spent = 0,
  remaining = 0,
  percentage = 0
}) => {
  const router = useRouter();
  const { theme, isDark, currency } = useApp();

  const isExceeded = percentage >= 100;
  const isWarning = percentage >= 80 && percentage < 100;

  const barColor = isExceeded
    ? COLORS.expense
    : isWarning
    ? COLORS.warning
    : COLORS.secondary;

  const statusLabel = isExceeded
    ? 'Budget Exceeded'
    : isWarning
    ? 'Approaching Limit'
    : 'On Track';

  const statusBg = isExceeded
    ? COLORS.expenseLight
    : isWarning
    ? COLORS.warningLight
    : COLORS.successLight;

  const statusTextColor = isExceeded
    ? COLORS.expense
    : isWarning
    ? COLORS.warning
    : COLORS.success;

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={[styles.iconWrap, { backgroundColor: COLORS.secondary + '15' }]}>
            <Ionicons name="pie-chart" size={18} color={COLORS.secondary} />
          </View>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Monthly Budget</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {spent > 0 ? `${percentage.toFixed(0)}% utilized` : 'No expenses logged'}
            </Text>
          </View>
        </View>

        <View style={[styles.badge, { backgroundColor: statusBg }]}>
          <Text style={[styles.badgeText, { color: statusTextColor }]}>{statusLabel}</Text>
        </View>
      </View>

      {/* Progress Bar */}
      <View style={[styles.progressTrack, { backgroundColor: isDark ? '#334155' : '#E2E8F0' }]}>
        <View
          style={[
            styles.progressFill,
            {
              backgroundColor: barColor,
              width: `${Math.min(100, Math.max(0, percentage))}%`,
            },
          ]}
        />
      </View>

      {/* Budget Breakdown Numbers */}
      <View style={styles.statsRow}>
        <View>
          <Text style={[styles.statSub, { color: theme.textSecondary }]}>Spent</Text>
          <Text style={[styles.statVal, { color: theme.text }]}>
            {formatCurrency(spent, currency)}
          </Text>
        </View>

        <View style={{ alignItems: 'center' }}>
          <Text style={[styles.statSub, { color: theme.textSecondary }]}>Total Limit</Text>
          <Text style={[styles.statVal, { color: theme.text }]}>
            {formatCurrency(budget, currency)}
          </Text>
        </View>

        <View style={{ alignItems: 'flex-end' }}>
          <Text style={[styles.statSub, { color: theme.textSecondary }]}>Remaining</Text>
          <Text
            style={[
              styles.statVal,
              { color: remaining < 0 ? COLORS.expense : COLORS.success, fontWeight: '700' },
            ]}
          >
            {formatCurrency(remaining, currency)}
          </Text>
        </View>
      </View>

      {/* Action Footer */}
      <TouchableOpacity
        style={[styles.manageBtn, { borderTopColor: theme.border }]}
        onPress={() => router.push('/budget')}
        activeOpacity={0.7}
      >
        <Text style={[styles.manageBtnText, { color: COLORS.secondary }]}>
          Manage Monthly & Category Budgets
        </Text>
        <Ionicons name="chevron-forward" size={16} color={COLORS.secondary} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 6,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 1,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    marginBottom: 8,
  },
  statSub: {
    fontSize: 11,
    fontWeight: '500',
  },
  statVal: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  manageBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 10,
    marginTop: 8,
    borderTopWidth: 1,
    gap: 4,
  },
  manageBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
