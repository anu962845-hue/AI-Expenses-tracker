import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useApp } from '../context/AppContext';
import { getAllTransactions, updateTransaction, deleteTransaction } from '../database/db';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT_METHODS, COLORS } from '../constants/theme';

export default function EditTransactionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const id = params.id;

  const { theme, isDark, currency, refreshData } = useApp();

  const [loading, setLoading] = useState(true);
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const fetchTransaction = async () => {
      try {
        const transactions = await getAllTransactions();
        const found = transactions.find((t) => String(t.id ?? t._id) === String(id));
        if (found) {
          setType(found.type);
          setAmount(String(found.amount));
          setTitle(found.title);
          setCategory(found.category);
          setDate(found.date);
          setPaymentMethod(found.paymentMethod || 'UPI');
          setDescription(found.description || '');
        } else {
          Alert.alert('Not Found', 'Transaction not found in records.');
          router.back();
        }
      } catch (err) {
        console.error('Error fetching transaction', err);
      } finally {
        setLoading(false);
      }
    };
    if (id) {
      fetchTransaction();
    }
  }, [id, router]);

  const handleUpdate = async () => {
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount greater than 0.');
      return;
    }

    if (!title.trim()) {
      Alert.alert('Title Required', 'Please provide a title for this transaction.');
      return;
    }

    setIsSubmitting(true);
    try {
      await updateTransaction(id, {
        type,
        title: title.trim(),
        amount: parsedAmount,
        category,
        date: date.trim(),
        paymentMethod,
        description: description.trim(),
      });

      await refreshData();
      if (Platform.OS === 'web') {
        router.back();
      } else {
        Alert.alert('Updated', 'Transaction updated successfully.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (e) {
      console.error('Update error', e);
      Alert.alert('Error', 'Failed to update transaction.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDeleteAction = async () => {
    setShowDeleteConfirm(false);
    await deleteTransaction(id);
    await refreshData();
    router.back();
  };

  if (loading) {
    return (
      <View style={[styles.centerLoading, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </View>
    );
  }

  const categoryOptions = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const isIncome = type === 'income';

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Amount Input Box */}
        <View style={[styles.amountCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.amountLabel, { color: theme.textSecondary }]}>
            Transaction Amount ({type.toUpperCase()})
          </Text>
          <View style={styles.amountInputRow}>
            <Text
              style={[
                styles.currencyPrefix,
                { color: isIncome ? COLORS.success : COLORS.expense },
              ]}
            >
              {currency}
            </Text>
            <TextInput
              style={[styles.amountInput, { color: theme.text }]}
              placeholder="0.00"
              placeholderTextColor={theme.textMuted}
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />
          </View>
        </View>

        {/* Title Input */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>Title *</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        {/* Category Selector */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>Category *</Text>
          <View style={styles.categoryGrid}>
            {categoryOptions.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catBox,
                    {
                      backgroundColor: isSelected ? cat.color : theme.card,
                      borderColor: isSelected ? cat.color : theme.border,
                    },
                  ]}
                  onPress={() => setCategory(cat.id)}
                >
                  <Ionicons
                    name={cat.icon}
                    size={18}
                    color={isSelected ? '#FFFFFF' : cat.color}
                  />
                  <Text
                    style={[
                      styles.catBoxText,
                      { color: isSelected ? '#FFFFFF' : theme.text },
                    ]}
                    numberOfLines={1}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Date Row */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.card, borderColor: theme.border, color: theme.text }]}
            value={date}
            onChangeText={setDate}
          />
        </View>

        {/* Payment Method Selector */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>Payment Method</Text>
          <View style={styles.methodRow}>
            {PAYMENT_METHODS.map((method) => {
              const isSelected = paymentMethod === method.id;
              return (
                <TouchableOpacity
                  key={method.id}
                  style={[
                    styles.methodChip,
                    {
                      backgroundColor: isSelected ? COLORS.secondary : theme.card,
                      borderColor: isSelected ? COLORS.secondary : theme.border,
                    },
                  ]}
                  onPress={() => setPaymentMethod(method.id)}
                >
                  <Ionicons
                    name={method.icon}
                    size={16}
                    color={isSelected ? '#FFFFFF' : theme.textSecondary}
                  />
                  <Text
                    style={[
                      styles.methodChipText,
                      { color: isSelected ? '#FFFFFF' : theme.text },
                    ]}
                  >
                    {method.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Notes */}
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.text }]}>Notes / Description</Text>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              { backgroundColor: theme.card, borderColor: theme.border, color: theme.text },
            ]}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Save and Delete Action Buttons */}
        <TouchableOpacity
          style={[styles.saveBtn, { opacity: isSubmitting ? 0.7 : 1 }]}
          onPress={handleUpdate}
          disabled={isSubmitting}
        >
          <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
          <Text style={styles.btnText}>Save Changes</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.deleteBtn}
          onPress={handleDelete}
        >
          <Ionicons name="trash-outline" size={20} color={COLORS.expense} />
          <Text style={styles.deleteBtnText}>Delete Transaction</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal visible={showDeleteConfirm} transparent animationType="fade" onRequestClose={() => setShowDeleteConfirm(false)}>
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowDeleteConfirm(false)}
        >
          <TouchableOpacity activeOpacity={1} style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Delete Transaction?</Text>
            <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>
              Are you sure you want to permanently delete "{title}"?
            </Text>
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={[styles.modalBtn, { borderWidth: 1, borderColor: theme.border }]}
                onPress={() => setShowDeleteConfirm(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: COLORS.expense }]}
                onPress={confirmDeleteAction}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Delete</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scroll: {
    padding: 16,
  },
  amountCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 18,
  },
  amountLabel: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencyPrefix: {
    fontSize: 32,
    fontWeight: '800',
    marginRight: 6,
  },
  amountInput: {
    fontSize: 36,
    fontWeight: '800',
    minWidth: 120,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catBox: {
    width: '31%',
    flexGrow: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 4,
  },
  catBoxText: {
    fontSize: 11,
    fontWeight: '600',
  },
  methodRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  methodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  methodChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: COLORS.secondary,
    borderRadius: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  deleteBtn: {
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: COLORS.expense,
  },
  deleteBtnText: {
    color: COLORS.expense,
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  modalDesc: {
    fontSize: 14,
    marginBottom: 18,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
});
