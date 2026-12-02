import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatCurrency, formatDateFriendly } from '../utils/formatters';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, COLORS } from '../constants/theme';
import { useApp } from '../context/AppContext';

export const TransactionItem = ({
  transaction,
  onPress,
  onLongPress,
  onEdit,
  onDelete,
  showActions = true
}) => {
  const { theme, currency } = useApp();
  const isIncome = transaction.type === 'income';

  // Find matching category meta
  const categoriesList = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const catMeta = categoriesList.find((c) => c.id === transaction.category) || {
    icon: isIncome ? 'add-circle-outline' : 'pricetag-outline',
    color: isIncome ? COLORS.success : COLORS.expense,
    bg: isIncome ? COLORS.successLight : COLORS.expenseLight,
  };

  const txId = transaction.id ?? transaction._id;

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: theme.card, borderColor: theme.border }]}
      onPress={() => onPress && onPress(transaction)}
      onLongPress={() => onLongPress && onLongPress(transaction)}
      activeOpacity={0.75}
    >
      <View style={[styles.iconWrap, { backgroundColor: catMeta.bg }]}>
        <Ionicons name={catMeta.icon} size={20} color={catMeta.color} />
      </View>

      <View style={styles.centerCol}>
        <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
          {transaction.title}
        </Text>
        <View style={styles.subRow}>
          <Text style={[styles.categoryTag, { color: theme.textSecondary }]}>
            {transaction.category}
          </Text>
          <Text style={[styles.dot, { color: theme.textMuted }]}>•</Text>
          <Text style={[styles.dateText, { color: theme.textMuted }]}>
            {formatDateFriendly(transaction.date)}
          </Text>
          {transaction.paymentMethod ? (
            <>
              <Text style={[styles.dot, { color: theme.textMuted }]}>•</Text>
              <View style={[styles.methodBadge, { backgroundColor: theme.borderLight }]}>
                <Text style={[styles.methodText, { color: theme.textSecondary }]}>
                  {transaction.paymentMethod}
                </Text>
              </View>
            </>
          ) : null}
        </View>
      </View>

      <View style={styles.rightCol}>
        <Text
          style={[
            styles.amount,
            { color: isIncome ? COLORS.success : COLORS.expense },
          ]}
        >
          {isIncome ? '+' : '-'}{formatCurrency(transaction.amount, currency)}
        </Text>

        {showActions && (onEdit || onDelete) && (
          <View style={styles.actionsRow}>
            {onEdit && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: COLORS.secondary + '15' }]}
                onPress={(e) => {
                  e?.stopPropagation?.();
                  onEdit(transaction, txId);
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel="Edit transaction"
              >
                <Ionicons name="create-outline" size={14} color={COLORS.secondary} />
              </TouchableOpacity>
            )}
            {onDelete && (
              <TouchableOpacity
                style={[styles.actionBtn, { backgroundColor: COLORS.expense + '15' }]}
                onPress={(e) => {
                  e?.stopPropagation?.();
                  onDelete(transaction, txId);
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel="Delete transaction"
              >
                <Ionicons name="trash-outline" size={14} color={COLORS.expense} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    marginVertical: 4,
    marginHorizontal: 16,
    borderWidth: 1,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  centerCol: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 3,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  categoryTag: {
    fontSize: 12,
    fontWeight: '500',
  },
  dot: {
    fontSize: 10,
  },
  dateText: {
    fontSize: 12,
  },
  methodBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  methodText: {
    fontSize: 10,
    fontWeight: '600',
  },
  rightCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    marginLeft: 8,
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  actionBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
