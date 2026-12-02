import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { formatCurrency, formatDateFriendly } from '../utils/formatters';
import { useApp } from '../context/AppContext';

export const TransactionActionModal = ({
  visible,
  mode = 'details', // 'details' | 'confirm-delete'
  transaction,
  onClose,
  onEdit,
  onConfirmDelete,
  onSwitchToDelete
}) => {
  const { theme, currency } = useApp();

  if (!transaction) return null;

  const isIncome = transaction.type === 'income';
  const isDeleteMode = mode === 'confirm-delete';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}
        >
          {isDeleteMode ? (
            <>
              <View style={[styles.iconHeader, { backgroundColor: COLORS.expenseLight }]}>
                <Ionicons name="trash" size={28} color={COLORS.expense} />
              </View>
              <Text style={[styles.title, { color: theme.text, textAlign: 'center' }]}>
                Delete Transaction?
              </Text>
              <Text style={[styles.subtitle, { color: theme.textSecondary, textAlign: 'center' }]}>
                Are you sure you want to delete "{transaction.title}" (
                {formatCurrency(transaction.amount, currency)})? This cannot be undone.
              </Text>

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={[styles.btn, styles.cancelBtn, { borderColor: theme.border }]}
                  onPress={onClose}
                >
                  <Text style={[styles.btnText, { color: theme.textSecondary }]}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: COLORS.expense }]}
                  onPress={() => onConfirmDelete(transaction)}
                >
                  <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                  <Text style={[styles.btnText, { color: '#FFFFFF' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <>
              <View style={styles.detailHeader}>
                <View>
                  <View
                    style={[
                      styles.typeBadge,
                      { backgroundColor: isIncome ? COLORS.successLight : COLORS.expenseLight },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeText,
                        { color: isIncome ? COLORS.success : COLORS.expense },
                      ]}
                    >
                      {isIncome ? 'INCOME' : 'EXPENSE'}
                    </Text>
                  </View>
                  <Text style={[styles.title, { color: theme.text, marginTop: 6 }]}>
                    {transaction.title}
                  </Text>
                </View>

                <TouchableOpacity onPress={onClose} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close" size={22} color={theme.textMuted} />
                </TouchableOpacity>
              </View>

              <Text
                style={[
                  styles.bigAmount,
                  { color: isIncome ? COLORS.success : COLORS.expense },
                ]}
              >
                {isIncome ? '+' : '-'}{formatCurrency(transaction.amount, currency)}
              </Text>

              <View style={[styles.metaBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
                <View style={styles.metaRow}>
                  <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Category</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>{transaction.category}</Text>
                </View>
                <View style={styles.metaRow}>
                  <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Date</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>
                    {formatDateFriendly(transaction.date)} ({transaction.date})
                  </Text>
                </View>
                <View style={styles.metaRow}>
                  <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Payment Method</Text>
                  <Text style={[styles.metaVal, { color: theme.text }]}>
                    {transaction.paymentMethod || 'N/A'}
                  </Text>
                </View>
                {transaction.description ? (
                  <View style={[styles.metaRow, { flexDirection: 'column', alignItems: 'flex-start', gap: 4 }]}>
                    <Text style={[styles.metaLabel, { color: theme.textSecondary }]}>Notes</Text>
                    <Text style={[styles.metaVal, { color: theme.text }]}>{transaction.description}</Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: COLORS.secondary }]}
                  onPress={() => onEdit(transaction)}
                >
                  <Ionicons name="create-outline" size={16} color="#FFFFFF" />
                  <Text style={[styles.btnText, { color: '#FFFFFF' }]}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.btn, { backgroundColor: COLORS.expense }]}
                  onPress={onSwitchToDelete}
                >
                  <Ionicons name="trash-outline" size={16} color="#FFFFFF" />
                  <Text style={[styles.btnText, { color: '#FFFFFF' }]}>Delete</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
  },
  iconHeader: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 12,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  typeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  typeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 18,
  },
  bigAmount: {
    fontSize: 28,
    fontWeight: '800',
    marginVertical: 8,
  },
  metaBox: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
    marginVertical: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metaVal: {
    fontSize: 13,
    fontWeight: '600',
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  cancelBtn: {
    borderWidth: 1,
  },
  btnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
