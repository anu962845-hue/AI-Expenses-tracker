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
      color: COLORS.accent,
      bg: COLORS.accentLight,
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
      <View style={styles.row}>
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
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionBtn: {
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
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
