import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Platform,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useApp } from '../context/AppContext';
import {
  getAllSplitExpenses,
  addSplitExpense,
  toggleSplitParticipantPaid,
  deleteSplitExpense,
  getAllContacts,
  addTransaction
} from '../database/db';
import { formatCurrency, formatDateFriendly, getTodayDateString } from '../utils/formatters';
import { EXPENSE_CATEGORIES, COLORS } from '../constants/theme';

export default function SplitExpensesScreen() {
  const router = useRouter();
  const { theme, currency, refreshData } = useApp();

  const [splits, setSplits] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [filter, setFilter] = useState('all'); // 'all' | 'pending' | 'settled'

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [totalAmount, setTotalAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(getTodayDateString());
  const [paidBy, setPaidBy] = useState('You');
  const [selectedContactIds, setSelectedContactIds] = useState([]);
  const [includeYou, setIncludeYou] = useState(true);
  const [logPersonalExpense, setLogPersonalExpense] = useState(true);
  const [notes, setNotes] = useState('');

  const loadData = useCallback(async () => {
    const [splitList, contactList] = await Promise.all([
      getAllSplitExpenses(),
      getAllContacts(),
    ]);
    setSplits(splitList || []);
    setContacts(contactList || []);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  // Calculate net owed/owing balances
  let totalOwedToYou = 0;
  let totalYouOwe = 0;

  splits.forEach((s) => {
    const parts = s.participants || [];
    if (s.paidBy === 'You') {
      parts.forEach((p) => {
        if (p.name !== 'You' && !p.isPaid) {
          totalOwedToYou += Number(p.shareAmount || 0);
        }
      });
    } else {
      const yourPart = parts.find((p) => p.name === 'You');
      if (yourPart && !yourPart.isPaid) {
        totalYouOwe += Number(yourPart.shareAmount || 0);
      }
    }
  });

  const toggleContactSelect = (cid) => {
    setSelectedContactIds((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  const handleCreateSplit = async () => {
    const parsedTotal = parseFloat(totalAmount);
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a title for the split expense.');
      return;
    }
    if (!totalAmount || isNaN(parsedTotal) || parsedTotal <= 0) {
      Alert.alert('Invalid Amount', 'Please enter an amount greater than 0.');
      return;
    }
    if (selectedContactIds.length === 0) {
      Alert.alert('Select Contacts', 'Select at least one contact to split this bill with.');
      return;
    }

    const chosenContacts = contacts.filter((c) =>
      selectedContactIds.includes(String(c.id ?? c._id))
    );

    const participantPool = [];
    if (includeYou) {
      participantPool.push({ contactId: 'you', name: 'You' });
    }
    chosenContacts.forEach((c) => {
      participantPool.push({
        contactId: String(c.id ?? c._id),
        name: c.name,
      });
    });

    const count = participantPool.length;
    const perHead = Number((parsedTotal / count).toFixed(2));

    const participants = participantPool.map((p, idx) => {
      // Adjust rounding difference on last participant
      const share =
        idx === count - 1
          ? Number((parsedTotal - perHead * (count - 1)).toFixed(2))
          : perHead;
      return {
        ...p,
        shareAmount: share,
        isPaid: p.name === paidBy,
      };
    });

    await addSplitExpense({
      title: title.trim(),
      totalAmount: parsedTotal,
      category,
      date: date.trim() || getTodayDateString(),
      paidBy,
      splitType: 'equal',
      notes: notes.trim(),
      participants,
    });

    // Optionally record user's share or full paid amount in personal Transactions
    if (logPersonalExpense) {
      const expenseAmt = paidBy === 'You' ? parsedTotal : includeYou ? perHead : 0;
      if (expenseAmt > 0) {
        await addTransaction({
          type: 'expense',
          title: `${title.trim()} (Split)`,
          amount: expenseAmt,
          category,
          date: date.trim() || getTodayDateString(),
          paymentMethod: 'UPI',
          description: `Split with ${chosenContacts.map((c) => c.name).join(', ')}`,
        });
        await refreshData();
      }
    }

    setShowModal(false);
    setTitle('');
    setTotalAmount('');
    setSelectedContactIds([]);
    setNotes('');
    await loadData();
  };

  const handleTogglePaid = async (split, idx) => {
    const splitId = split.id ?? split._id;
    const current = split.participants[idx]?.isPaid;
    await toggleSplitParticipantPaid(splitId, idx, !current);
    await loadData();
  };

  const handleDeleteSplit = async (split) => {
    const id = split.id ?? split._id;
    if (Platform.OS === 'web') {
      if (window.confirm(`Delete split bill "${split.title}"?`)) {
        await deleteSplitExpense(id);
        await loadData();
      }
      return;
    }
    Alert.alert('Delete Split Bill', `Delete "${split.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteSplitExpense(id);
          await loadData();
        },
      },
    ]);
  };

  const filteredSplits = splits.filter((s) => {
    const allSettled = (s.participants || []).every((p) => p.isPaid);
    if (filter === 'pending') return !allSettled;
    if (filter === 'settled') return allSettled;
    return true;
  });

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.sumBadge, { backgroundColor: COLORS.successLight }]}>
              <Ionicons name="arrow-down" size={16} color={COLORS.success} />
            </View>
            <Text style={[styles.sumLabel, { color: theme.textSecondary }]}>You Are Owed</Text>
            <Text style={[styles.sumValue, { color: COLORS.success }]}>
              {formatCurrency(totalOwedToYou, currency)}
            </Text>
          </View>

          <View style={[styles.summaryCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <View style={[styles.sumBadge, { backgroundColor: COLORS.expenseLight }]}>
              <Ionicons name="arrow-up" size={16} color={COLORS.expense} />
            </View>
            <Text style={[styles.sumLabel, { color: theme.textSecondary }]}>You Owe</Text>
            <Text style={[styles.sumValue, { color: COLORS.expense }]}>
              {formatCurrency(totalYouOwe, currency)}
            </Text>
          </View>
        </View>

        {/* Actions Bar */}
        <View style={styles.actionRow}>
          <TouchableOpacity
            style={[styles.newSplitBtn, { backgroundColor: COLORS.secondary }]}
            onPress={() => setShowModal(true)}
          >
            <Ionicons name="git-branch" size={16} color="#FFFFFF" />
            <Text style={styles.newSplitBtnText}>New Split Expense</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.contactsBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push('/contacts')}
          >
            <Ionicons name="people-outline" size={18} color={COLORS.secondary} />
            <Text style={[styles.contactsBtnText, { color: COLORS.secondary }]}>
              Contacts ({contacts.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {[
            { id: 'all', label: 'All Bills' },
            { id: 'pending', label: 'Pending' },
            { id: 'settled', label: 'Settled' },
          ].map((f) => {
            const active = filter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? COLORS.secondary : theme.card,
                    borderColor: active ? COLORS.secondary : theme.border,
                  },
                ]}
                onPress={() => setFilter(f.id)}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : theme.textSecondary }}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Split Bills List */}
        {filteredSplits.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="receipt-outline" size={44} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No split expenses yet</Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Split dinner bills, hostel groceries, or trip cabs fairly with your contacts.
            </Text>
          </View>
        ) : (
          filteredSplits.map((s) => {
            const sid = String(s.id ?? s._id);
            const participants = s.participants || [];
            const isAllSettled = participants.every((p) => p.isPaid);

            return (
              <View
                key={sid}
                style={[
                  styles.splitCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: isAllSettled ? COLORS.success + '60' : theme.border,
                  },
                ]}
              >
                <View style={styles.splitTop}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={[styles.splitTitle, { color: theme.text }]}>{s.title}</Text>
                      <View
                        style={[
                          styles.statusTag,
                          { backgroundColor: isAllSettled ? COLORS.successLight : COLORS.warningLight },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            { color: isAllSettled ? COLORS.success : COLORS.warning },
                          ]}
                        >
                          {isAllSettled ? 'Settled' : 'Pending'}
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.splitMeta, { color: theme.textSecondary }]}>
                      {s.category} • {formatDateFriendly(s.date)} • Paid by{' '}
                      <Text style={{ fontWeight: '700', color: theme.text }}>{s.paidBy}</Text>
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <Text style={[styles.splitTotal, { color: theme.text }]}>
                      {formatCurrency(s.totalAmount, currency)}
                    </Text>
                    <TouchableOpacity onPress={() => handleDeleteSplit(s)}>
                      <Ionicons name="trash-outline" size={16} color={theme.textMuted} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Participant Shares */}
                <View style={[styles.partsBox, { borderTopColor: theme.border }]}>
                  {participants.map((p, idx) => (
                    <View key={`${sid}-${idx}`} style={styles.partRow}>
                      <View style={styles.partLeft}>
                        <Ionicons
                          name={p.isPaid ? 'checkmark-circle' : 'time-outline'}
                          size={16}
                          color={p.isPaid ? COLORS.success : COLORS.warning}
                        />
                        <Text style={[styles.partName, { color: theme.text }]}>{p.name}</Text>
                      </View>

                      <View style={styles.partRight}>
                        <Text style={[styles.partShare, { color: theme.text }]}>
                          {formatCurrency(p.shareAmount, currency)}
                        </Text>
                        <TouchableOpacity
                          style={[
                            styles.settleBtn,
                            {
                              backgroundColor: p.isPaid ? COLORS.successLight : COLORS.secondary + '15',
                            },
                          ]}
                          onPress={() => handleTogglePaid(s, idx)}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              color: p.isPaid ? COLORS.success : COLORS.secondary,
                            }}
                          >
                            {p.isPaid ? 'Paid ✓' : 'Mark Paid'}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* New Split Expense Modal */}
      <Modal visible={showModal} transparent animationType="slide" onRequestClose={() => setShowModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>Create Split Expense</Text>

              <Text style={[styles.label, { color: theme.text }]}>Bill Title *</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="e.g. Group Dinner, Hostel WiFi, Cab"
                placeholderTextColor={theme.textMuted}
                value={title}
                onChangeText={setTitle}
              />

              <Text style={[styles.label, { color: theme.text }]}>Total Amount ({currency}) *</Text>
              <TextInput
                style={[styles.input, { borderColor: theme.border, color: theme.text }]}
                placeholder="e.g. 1200"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                value={totalAmount}
                onChangeText={setTotalAmount}
              />

              <Text style={[styles.label, { color: theme.text }]}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
                {EXPENSE_CATEGORIES.slice(0, 6).map((c) => (
                  <TouchableOpacity
                    key={c.id}
                    style={[
                      styles.miniChip,
                      { backgroundColor: category === c.id ? c.color : theme.borderLight },
                    ]}
                    onPress={() => setCategory(c.id)}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: category === c.id ? '#FFFFFF' : theme.text }}>
                      {c.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={[styles.label, { color: theme.text }]}>Who Paid?</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
                {['You', ...contacts.map((c) => c.name)].map((payer) => (
                  <TouchableOpacity
                    key={payer}
                    style={[
                      styles.miniChip,
                      { backgroundColor: paidBy === payer ? COLORS.secondary : theme.borderLight },
                    ]}
                    onPress={() => setPaidBy(payer)}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: paidBy === payer ? '#FFFFFF' : theme.text }}>
                      {payer}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.labelWithLink}>
                <Text style={[styles.label, { color: theme.text, marginTop: 0 }]}>Split With Contacts *</Text>
                <TouchableOpacity
                  onPress={() => {
                    setShowModal(false);
                    router.push('/contacts');
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.secondary }}>+ Manage Contacts</Text>
                </TouchableOpacity>
              </View>

              {contacts.length === 0 ? (
                <Text style={{ fontSize: 12, color: COLORS.warning, marginBottom: 8 }}>
                  No contacts saved yet. Tap "+ Manage Contacts" to add friends first.
                </Text>
              ) : (
                <View style={styles.contactsWrap}>
                  {contacts.map((c) => {
                    const cid = String(c.id ?? c._id);
                    const selected = selectedContactIds.includes(cid);
                    return (
                      <TouchableOpacity
                        key={cid}
                        style={[
                          styles.contactSelectChip,
                          {
                            backgroundColor: selected ? COLORS.secondary : theme.background,
                            borderColor: selected ? COLORS.secondary : theme.border,
                          },
                        ]}
                        onPress={() => toggleContactSelect(cid)}
                      >
                        <Ionicons
                          name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                          size={14}
                          color={selected ? '#FFFFFF' : theme.textMuted}
                        />
                        <Text style={{ fontSize: 12, fontWeight: '600', color: selected ? '#FFFFFF' : theme.text }}>
                          {c.name}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* Live Split Preview */}
              {totalAmount > 0 && selectedContactIds.length > 0 && (
                <View style={[styles.previewBox, { backgroundColor: COLORS.secondary + '12', borderColor: COLORS.secondary + '30' }]}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.secondary }}>
                    Equal Split Preview: {formatCurrency(parseFloat(totalAmount) / (selectedContactIds.length + (includeYou ? 1 : 0)), currency)} / person ({selectedContactIds.length + (includeYou ? 1 : 0)} people)
                  </Text>
                </View>
              )}

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>Include "You" in split</Text>
                <Switch value={includeYou} onValueChange={setIncludeYou} />
              </View>

              <View style={styles.switchRow}>
                <Text style={[styles.switchLabel, { color: theme.text }]}>Also record in My Expenses</Text>
                <Switch value={logPersonalExpense} onValueChange={setLogPersonalExpense} />
              </View>

              <View style={styles.modalButtons}>
                <TouchableOpacity
                  style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                  onPress={() => setShowModal(false)}
                >
                  <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalSaveBtn, { backgroundColor: COLORS.secondary }]}
                  onPress={handleCreateSplit}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Create Split</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16 },
  summaryRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  summaryCard: {
    flex: 1,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
  },
  sumBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  sumLabel: { fontSize: 11, fontWeight: '600' },
  sumValue: { fontSize: 18, fontWeight: '800', marginTop: 2 },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  newSplitBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  newSplitBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  contactsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  contactsBtnText: { fontSize: 13, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  filterPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  emptyCard: {
    borderRadius: 20,
    padding: 28,
    borderWidth: 1,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  splitCard: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  splitTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  splitTitle: { fontSize: 16, fontWeight: '700' },
  statusTag: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  statusTagText: { fontSize: 10, fontWeight: '700' },
  splitMeta: { fontSize: 12, marginTop: 3 },
  splitTotal: { fontSize: 16, fontWeight: '800' },
  partsBox: { borderTopWidth: 1, paddingTop: 10, gap: 8 },
  partRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  partLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  partName: { fontSize: 13, fontWeight: '600' },
  partRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  partShare: { fontSize: 13, fontWeight: '700' },
  settleBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 16,
  },
  modalBox: { borderRadius: 20, padding: 20, maxHeight: '90%' },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: 10 },
  label: { fontSize: 13, fontWeight: '600', marginTop: 10, marginBottom: 4 },
  labelWithLink: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  miniChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  contactsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  contactSelectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  previewBox: {
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginVertical: 8,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  switchLabel: { fontSize: 13, fontWeight: '600' },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 18 },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
});
