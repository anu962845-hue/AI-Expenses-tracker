import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS } from '../constants/theme';
import { useApp } from '../context/AppContext';

export const QuickActions = () => {
  const router = useRouter();
  const { theme } = useApp();

  const actions = [
    {
      id: 'add-expense',
      label: 'Add Expense',
      icon: 'remove-circle',
      color: COLORS.expense,
      bg: COLORS.expenseLight,
      onPress: () => router.push('/add-expense'),
    },
    {
      id: 'add-income',
      label: 'Add Income',
      icon: 'add-circle',
      color: COLORS.success,
      bg: COLORS.successLight,
      onPress: () => router.push('/add-income'),
    },
    {
      id: 'receipt-scanner',
      label: 'Scan Receipt',
      icon: 'scan',
      color: '#0284C7',
      bg: '#E0F2FE',
      onPress: () => router.push('/receipt-scanner'),
    },
    {
      id: 'split-expenses',
      label: 'Split Bill',
      icon: 'git-branch',
      color: '#D97706',
      bg: '#FEF3C7',
      onPress: () => router.push('/split-expenses'),
    },
    {
      id: 'contacts',
      label: 'Contacts',
      icon: 'people',
      color: '#059669',
      bg: '#D1FAE5',
      onPress: () => router.push('/contacts'),
    },
    {
      id: 'budget',
      label: 'Budget',
      icon: 'wallet',
      color: COLORS.secondary,
      bg: '#DBEAFE',
      onPress: () => router.push('/budget'),
    },
    {
      id: 'savings',
      label: 'Savings',
      icon: 'flag',
      color: '#EA580C',
      bg: '#FFEDD5',
      onPress: () => router.push('/savings'),
    },
    {
      id: 'ai-insights',
      label: 'AI Insights',
      icon: 'sparkles',
      color: '#8B5CF6',
      bg: '#EDE9FE',
      onPress: () => router.push('/ai-insights'),
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>Quick Actions</Text>
      <View style={styles.grid}>
        {actions.map((act) => (
          <TouchableOpacity
            key={act.id}
            style={styles.actionBtn}
            onPress={act.onPress}
            activeOpacity={0.7}
          >
            <View style={[styles.iconCircle, { backgroundColor: act.bg }]}>
              <Ionicons name={act.icon} size={22} color={act.color} />
            </View>
            <Text style={[styles.actionLabel, { color: theme.textSecondary }]} numberOfLines={1}>
              {act.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    marginVertical: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 14,
  },
  actionBtn: {
    alignItems: 'center',
    width: '24%',
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
