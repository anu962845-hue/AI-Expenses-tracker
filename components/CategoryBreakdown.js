import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EXPENSE_CATEGORIES, COLORS } from '../constants/theme';
import { formatCurrency } from '../utils/formatters';
import { useApp } from '../context/AppContext';

export const CategoryBreakdown = ({ categories = [], totalExpense = 0 }) => {
  const { theme, currency } = useApp();

  if (!categories || categories.length === 0) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Ionicons name="pie-chart-outline" size={36} color={theme.textMuted} />
        <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
          No expense categories recorded yet
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
      <Text style={[styles.headerTitle, { color: theme.text }]}>Expense by Category</Text>

      {categories.slice(0, 5).map((cat) => {
        const meta = EXPENSE_CATEGORIES.find((c) => c.id === cat.category) || {
          icon: 'pricetag-outline',
          color: COLORS.expense,
          bg: COLORS.expenseLight,
        };

        const pct = parseFloat(cat.percentage) || 0;

        return (
          <View key={cat.category} style={styles.catRow}>
            <View style={styles.catInfo}>
              <View style={[styles.iconWrap, { backgroundColor: meta.bg }]}>
                <Ionicons name={meta.icon} size={16} color={meta.color} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.nameAndAmount}>
                  <Text style={[styles.catName, { color: theme.text }]}>{cat.category}</Text>
                  <Text style={[styles.catAmount, { color: theme.text }]}>
                    {formatCurrency(cat.amount, currency)} ({pct}%)
                  </Text>
                </View>
                {/* Visual Bar */}
                <View style={[styles.barTrack, { backgroundColor: theme.borderLight }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: meta.color,
                        width: `${Math.min(100, Math.max(2, pct))}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 18,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
  },
  emptyCard: {
    borderRadius: 20,
    padding: 24,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: '500',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 16,
  },
  catRow: {
    marginBottom: 14,
  },
  catInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
  },
  nameAndAmount: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  catName: {
    fontSize: 14,
    fontWeight: '600',
  },
  catAmount: {
    fontSize: 13,
    fontWeight: '600',
  },
  barTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
  },
});
