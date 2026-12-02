import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  Alert,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import {
  getAllSavingsGoals,
  addSavingsGoal,
  adjustSavingsGoalAmount,
  deleteSavingsGoal
} from '../database/db';
import { formatCurrency, formatDateFriendly } from '../utils/formatters';
import { COLORS } from '../constants/theme';

export default function SavingsScreen() {
  const { theme, isDark, currency, metrics } = useApp();

  const [goals, setGoals] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [initialSaved, setInitialSaved] = useState('');
  const [deadline, setDeadline] = useState('');

  // Deposit/adjust funds modal
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState(null);
  const [depositAmount, setDepositAmount] = useState('');

  const loadGoals = useCallback(async () => {
    const list = await getAllSavingsGoals();
    setGoals(list);
  }, []);

  useEffect(() => {
    loadGoals();
  }, [loadGoals]);

  const handleCreateGoal = async () => {
    const parsedTarget = parseFloat(targetAmount);
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a goal title (e.g., Emergency Fund).');
      return;
    }
    if (!targetAmount || isNaN(parsedTarget) || parsedTarget <= 0) {
      Alert.alert('Invalid Target', 'Please enter a valid target savings amount.');
      return;
    }

    const parsedSaved = parseFloat(initialSaved) || 0;

    await addSavingsGoal({
      title: title.trim(),
      targetAmount: parsedTarget,
      savedAmount: parsedSaved,
      deadline: deadline.trim(),
    });

    setShowAddModal(false);
    setTitle('');
    setTargetAmount('');
    setInitialSaved('');
    setDeadline('');
    await loadGoals();
  };

  const handleDeposit = async () => {
    const parsed = parseFloat(depositAmount);
    if (!depositAmount || isNaN(parsed) || parsed <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount to deposit.');
      return;
    }
    await adjustSavingsGoalAmount(selectedGoal.id ?? selectedGoal._id, parsed);
    setShowDepositModal(false);
    setDepositAmount('');
    setSelectedGoal(null);
    await loadGoals();
  };

  const handleDeleteGoal = async (g) => {
    const goalId = g.id ?? g._id;
    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to remove the goal "${g.title}"?`)) {
        await deleteSavingsGoal(goalId);
        await loadGoals();
      }
      return;
    }
    Alert.alert(
      'Delete Savings Goal',
      `Are you sure you want to remove the goal "${g.title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteSavingsGoal(goalId);
            await loadGoals();
          },
        },
      ]
    );
  };

  const totalSavedAcrossGoals = goals.reduce((acc, g) => acc + (g.savedAmount || 0), 0);
  const totalTargetAcrossGoals = goals.reduce((acc, g) => acc + (g.targetAmount || 0), 0);
  const overallGoalProgress = totalTargetAcrossGoals > 0 ? (totalSavedAcrossGoals / totalTargetAcrossGoals) * 100 : 0;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Total Savings Overview Card */}
        <View style={[styles.overviewCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.overviewHeader}>
            <View>
              <Text style={[styles.overviewSub, { color: theme.textSecondary }]}>
                Total Saved in Goals
              </Text>
              <Text style={[styles.overviewAmount, { color: COLORS.secondary }]}>
                {formatCurrency(totalSavedAcrossGoals, currency)}
              </Text>
            </View>

            <View style={[styles.progressCircleBadge, { backgroundColor: COLORS.accentLight }]}>
              <Ionicons name="trophy" size={20} color={COLORS.accent} />
              <Text style={[styles.progressBadgeText, { color: COLORS.accent }]}>
                {overallGoalProgress.toFixed(0)}%
              </Text>
            </View>
          </View>

          <View style={styles.metricsRow}>
            <View>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                Monthly Savings Rate
              </Text>
              <Text
                style={[
                  styles.metricValue,
                  { color: metrics.monthlySavings >= 0 ? COLORS.success : COLORS.expense },
                ]}
              >
                {formatCurrency(metrics.monthlySavings, currency)}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.metricLabel, { color: theme.textSecondary }]}>
                Total Target Goals
              </Text>
              <Text style={[styles.metricValue, { color: theme.text }]}>
                {formatCurrency(totalTargetAcrossGoals, currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* Goals List Header */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Savings Goals ({goals.length})</Text>
          <TouchableOpacity
            style={[styles.newGoalBtn, { backgroundColor: COLORS.secondary }]}
            onPress={() => setShowAddModal(true)}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.newGoalBtnText}>New Goal</Text>
          </TouchableOpacity>
        </View>

        {goals.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="flag-outline" size={44} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No savings goals yet</Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Set a target for an emergency reserve, dream gadget, or semester trip!
            </Text>
          </View>
        ) : (
          goals.map((g) => {
            const target = g.targetAmount || 1;
            const saved = g.savedAmount || 0;
            const pct = Math.min(100, Math.max(0, (saved / target) * 100));
            const isCompleted = pct >= 100;

            return (
              <View
                key={String(g.id ?? g._id)}
                style={[
                  styles.goalCard,
                  {
                    backgroundColor: theme.card,
                    borderColor: isCompleted ? COLORS.success : theme.border,
                  },
                ]}
              >
                <View style={styles.goalTopRow}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={[styles.goalTitle, { color: theme.text }]}>{g.title}</Text>
                      {isCompleted && (
                        <View style={[styles.doneTag, { backgroundColor: COLORS.successLight }]}>
                          <Text style={[styles.doneTagText, { color: COLORS.success }]}>Achieved 🎉</Text>
                        </View>
                      )}
                    </View>
                    {g.deadline ? (
                      <Text style={[styles.deadlineText, { color: theme.textMuted }]}>
                        Target Deadline: {formatDateFriendly(g.deadline)}
                      </Text>
                    ) : null}
                  </View>

                  <TouchableOpacity
                    onPress={() => handleDeleteGoal(g)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>

                {/* Progress Bar */}
                <View style={[styles.barTrack, { backgroundColor: theme.borderLight }]}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        backgroundColor: isCompleted ? COLORS.success : COLORS.secondary,
                        width: `${pct}%`,
                      },
                    ]}
                  />
                </View>

                {/* Goal Stats & Action Row */}
                <View style={styles.goalStatsRow}>
                  <View>
                    <Text style={[styles.savedRatio, { color: theme.text }]}>
                      {formatCurrency(saved, currency)}{' '}
                      <Text style={{ fontSize: 12, color: theme.textSecondary, fontWeight: '400' }}>
                        / {formatCurrency(target, currency)} ({pct.toFixed(0)}%)
                      </Text>
                    </Text>
                  </View>

                  <TouchableOpacity
                    style={[styles.depositBtn, { backgroundColor: COLORS.secondary + '15' }]}
                    onPress={() => {
                      setSelectedGoal(g);
                      setShowDepositModal(true);
                    }}
                  >
                    <Ionicons name="add-circle-outline" size={16} color={COLORS.secondary} />
                    <Text style={[styles.depositBtnText, { color: COLORS.secondary }]}>Deposit</Text>
                  </TouchableOpacity>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add New Goal Modal */}
      <Modal visible={showAddModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Create Savings Goal</Text>

            <Text style={[styles.inputLabel, { color: theme.text }]}>Goal Name *</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="e.g. New Laptop, Emergency Fund"
              placeholderTextColor={theme.textMuted}
              value={title}
              onChangeText={setTitle}
            />

            <Text style={[styles.inputLabel, { color: theme.text }]}>Target Amount *</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="e.g. 50000"
              placeholderTextColor={theme.textMuted}
              keyboardType="numeric"
              value={targetAmount}
              onChangeText={setTargetAmount}
            />

            <Text style={[styles.inputLabel, { color: theme.text }]}>Initial Saved Amount (Optional)</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="e.g. 10000"
              placeholderTextColor={theme.textMuted}
              keyboardType="numeric"
              value={initialSaved}
              onChangeText={setInitialSaved}
            />

            <Text style={[styles.inputLabel, { color: theme.text }]}>Deadline (YYYY-MM-DD)</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              placeholder="YYYY-MM-DD"
              placeholderTextColor={theme.textMuted}
              value={deadline}
              onChangeText={setDeadline}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: COLORS.secondary }]}
                onPress={handleCreateGoal}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Create Goal</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Deposit to Goal Modal */}
      <Modal visible={showDepositModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Add to "{selectedGoal?.title}"
            </Text>
            <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
              Enter how much money you are adding to this savings goal.
            </Text>

            <View style={[styles.modalInputWrap, { borderColor: theme.border }]}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.secondary }}>
                {currency}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: theme.text }]}
                placeholder="e.g. 2500"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                value={depositAmount}
                onChangeText={setDepositAmount}
                autoFocus
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                onPress={() => setShowDepositModal(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: COLORS.secondary }]}
                onPress={handleDeposit}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Add Funds</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  overviewCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    marginBottom: 20,
  },
  overviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  overviewSub: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  overviewAmount: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  progressCircleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  progressBadgeText: {
    fontSize: 14,
    fontWeight: '800',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
    paddingTop: 12,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  newGoalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  newGoalBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 4,
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
  goalCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  goalTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  goalTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  doneTag: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  doneTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  deadlineText: {
    fontSize: 11,
    marginTop: 2,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginVertical: 8,
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
  },
  goalStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  savedRatio: {
    fontSize: 14,
    fontWeight: '700',
  },
  depositBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  depositBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    borderRadius: 20,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
  },
  modalSub: {
    fontSize: 13,
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 4,
    marginTop: 8,
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  modalInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginVertical: 14,
  },
  modalInput: {
    flex: 1,
    paddingVertical: 12,
    paddingLeft: 8,
    fontSize: 18,
    fontWeight: '700',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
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
