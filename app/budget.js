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
  getBudgetDetails,
  setOverallMonthlyBudget,
  setCategoryBudget,
  deleteCategoryBudget
} from '../database/db';
import { formatCurrency, formatMonthYear } from '../utils/formatters';
import { EXPENSE_CATEGORIES, COLORS } from '../constants/theme';
import { triggerBudgetWarningNotification } from '../services/notificationService';

export default function BudgetScreen() {
  const { theme, isDark, currency, refreshData } = useApp();

  const now = new Date();
  const [currentMonth, setCurrentMonth] = useState(now.getMonth() + 1);
  const [currentYear, setCurrentYear] = useState(now.getFullYear());
  const [budgetInfo, setBudgetInfo] = useState({
    overallBudget: 0,
    overallSpent: 0,
    overallRemaining: 0,
    overallUsagePercent: 0,
    categoryBudgets: [],
  });

  // Modal states
  const [showOverallModal, setShowOverallModal] = useState(false);
  const [overallInput, setOverallInput] = useState('');

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [selectedCat, setSelectedCat] = useState('Food');
  const [categoryInput, setCategoryInput] = useState('');

  const loadBudgetData = useCallback(async () => {
    const data = await getBudgetDetails(currentMonth, currentYear);
    setBudgetInfo(data);
  }, [currentMonth, currentYear]);

  useEffect(() => {
    loadBudgetData();
  }, [loadBudgetData]);

  const handleSaveOverall = async () => {
    const parsed = parseFloat(overallInput);
    if (!overallInput || isNaN(parsed) || parsed < 0) {
      Alert.alert('Invalid Budget', 'Please enter a valid non-negative budget amount.');
      return;
    }
    await setOverallMonthlyBudget(currentMonth, currentYear, parsed);
    setShowOverallModal(false);
    setOverallInput('');
    await loadBudgetData();
    await refreshData();
  };

  const handleSaveCategoryBudget = async () => {
    const parsed = parseFloat(categoryInput);
    if (!categoryInput || isNaN(parsed) || parsed < 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid budget limit.');
      return;
    }
    await setCategoryBudget(currentMonth, currentYear, selectedCat, parsed);
    setShowCategoryModal(false);
    setCategoryInput('');
    await loadBudgetData();
    await refreshData();
  };

  const handleDeleteCategoryBudget = async (id, catName) => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Are you sure you want to remove the budget limit for ${catName}?`)) {
        await deleteCategoryBudget(id);
        await loadBudgetData();
      }
      return;
    }
    Alert.alert(
      'Remove Category Budget',
      `Are you sure you want to remove the specific budget limit for ${catName}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await deleteCategoryBudget(id);
            await loadBudgetData();
          },
        },
      ]
    );
  };

  const {
    overallBudget,
    overallSpent,
    overallRemaining,
    overallUsagePercent,
    categoryBudgets,
  } = budgetInfo;

  const isExceeded = overallUsagePercent >= 100;
  const isWarning = overallUsagePercent >= 80 && overallUsagePercent < 100;

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Month Selector Banner */}
        <View style={[styles.monthBanner, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.monthText, { color: theme.text }]}>
            {formatMonthYear(currentMonth, currentYear)}
          </Text>
          <TouchableOpacity
            style={[styles.editOverallBtn, { backgroundColor: COLORS.secondary }]}
            onPress={() => {
              setOverallInput(overallBudget > 0 ? String(overallBudget) : '');
              setShowOverallModal(true);
            }}
          >
            <Ionicons name="create-outline" size={15} color="#FFFFFF" />
            <Text style={styles.editOverallBtnText}>Set Budget</Text>
          </TouchableOpacity>
        </View>

        {/* Overall Budget Hero Card */}
        <View
          style={[
            styles.heroCard,
            {
              backgroundColor: theme.card,
              borderColor: isExceeded ? COLORS.expense : theme.border,
            },
          ]}
        >
          <View style={styles.heroTop}>
            <View>
              <Text style={[styles.heroSub, { color: theme.textSecondary }]}>
                Monthly Budget Limit
              </Text>
              <Text style={[styles.heroAmount, { color: theme.text }]}>
                {formatCurrency(overallBudget, currency)}
              </Text>
            </View>

            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: isExceeded
                    ? COLORS.expenseLight
                    : isWarning
                    ? COLORS.warningLight
                    : COLORS.successLight,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  {
                    color: isExceeded
                      ? COLORS.expense
                      : isWarning
                      ? COLORS.warning
                      : COLORS.success,
                  },
                ]}
              >
                {isExceeded ? 'Exceeded!' : isWarning ? 'Warning 80%+' : 'On Track'}
              </Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={[styles.progressTrack, { backgroundColor: theme.borderLight }]}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: isExceeded
                    ? COLORS.expense
                    : isWarning
                    ? COLORS.warning
                    : COLORS.secondary,
                  width: `${Math.min(100, Math.max(0, overallUsagePercent))}%`,
                },
              ]}
            />
          </View>

          {/* Spent vs Remaining */}
          <View style={styles.heroFooter}>
            <View>
              <Text style={[styles.footLabel, { color: theme.textSecondary }]}>Total Spent</Text>
              <Text style={[styles.footVal, { color: COLORS.expense }]}>
                {formatCurrency(overallSpent, currency)}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.footLabel, { color: theme.textSecondary }]}>Remaining</Text>
              <Text
                style={[
                  styles.footVal,
                  { color: overallRemaining < 0 ? COLORS.expense : COLORS.success },
                ]}
              >
                {formatCurrency(overallRemaining, currency)}
              </Text>
            </View>
          </View>
        </View>

        {/* Category-Wise Budgets Section */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Category Budgets</Text>
          <TouchableOpacity
            style={[styles.addCatBtn, { borderColor: COLORS.secondary }]}
            onPress={() => setShowCategoryModal(true)}
          >
            <Ionicons name="add" size={16} color={COLORS.secondary} />
            <Text style={[styles.addCatBtnText, { color: COLORS.secondary }]}>Add Limit</Text>
          </TouchableOpacity>
        </View>

        {categoryBudgets.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="shield-outline" size={36} color={theme.textMuted} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No category limits defined</Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              Set limits for Food, Shopping, or Travel to keep category spending controlled.
            </Text>
          </View>
        ) : (
          categoryBudgets.map((cb) => {
            const meta = EXPENSE_CATEGORIES.find((c) => c.id === cb.category) || {
              icon: 'pricetag-outline',
              color: COLORS.secondary,
              bg: COLORS.secondary + '20',
            };
            const catExceeded = cb.usagePercent >= 100;
            const catWarning = cb.usagePercent >= 80 && cb.usagePercent < 100;

            return (
              <View
                key={String(cb.id ?? cb._id)}
                style={[styles.catCard, { backgroundColor: theme.card, borderColor: theme.border }]}
              >
                <View style={styles.catHeader}>
                  <View style={styles.catLeft}>
                    <View style={[styles.catIconWrap, { backgroundColor: meta.bg }]}>
                      <Ionicons name={meta.icon} size={18} color={meta.color} />
                    </View>
                    <View>
                      <Text style={[styles.catTitle, { color: theme.text }]}>{cb.category}</Text>
                      <Text style={[styles.catSub, { color: theme.textSecondary }]}>
                        Limit: {formatCurrency(cb.categoryBudget, currency)}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => handleDeleteCategoryBudget(cb.id ?? cb._id, cb.category)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="trash-outline" size={18} color={theme.textMuted} />
                  </TouchableOpacity>
                </View>

                {/* Progress Bar */}
                <View style={[styles.catBarTrack, { backgroundColor: theme.borderLight }]}>
                  <View
                    style={[
                      styles.catBarFill,
                      {
                        backgroundColor: catExceeded
                          ? COLORS.expense
                          : catWarning
                          ? COLORS.warning
                          : meta.color,
                        width: `${Math.min(100, Math.max(0, cb.usagePercent))}%`,
                      },
                    ]}
                  />
                </View>

                {/* Numbers */}
                <View style={styles.catFooter}>
                  <Text style={[styles.catFootText, { color: theme.textSecondary }]}>
                    Spent: <Text style={{ color: theme.text, fontWeight: '700' }}>{formatCurrency(cb.spent, currency)}</Text>
                  </Text>
                  <Text
                    style={[
                      styles.catFootText,
                      { color: cb.remaining < 0 ? COLORS.expense : COLORS.success, fontWeight: '700' },
                    ]}
                  >
                    {cb.remaining < 0 ? 'Over: ' : 'Left: '}
                    {formatCurrency(Math.abs(cb.remaining), currency)}
                  </Text>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Set Overall Monthly Budget Modal */}
      <Modal visible={showOverallModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Set Monthly Budget</Text>
            <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
              Enter your maximum target expense for {formatMonthYear(currentMonth, currentYear)}.
            </Text>

            <View style={[styles.modalInputWrap, { borderColor: theme.border }]}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.secondary }}>
                {currency}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: theme.text }]}
                placeholder="e.g. 25000"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                value={overallInput}
                onChangeText={setOverallInput}
                autoFocus
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                onPress={() => setShowOverallModal(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: COLORS.secondary }]}
                onPress={handleSaveOverall}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save Budget</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Set Category Budget Modal */}
      <Modal visible={showCategoryModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Add Category Limit</Text>
            <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
              Select category and enter monthly budget limit.
            </Text>

            {/* Category Chips in Modal */}
            <View style={styles.modalCatGrid}>
              {EXPENSE_CATEGORIES.map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[
                    styles.modalCatChip,
                    {
                      backgroundColor: selectedCat === c.id ? c.color : theme.borderLight,
                    },
                  ]}
                  onPress={() => setSelectedCat(c.id)}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: selectedCat === c.id ? '#FFFFFF' : theme.text,
                    }}
                  >
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={[styles.modalInputWrap, { borderColor: theme.border, marginTop: 12 }]}>
              <Text style={{ fontSize: 20, fontWeight: '700', color: COLORS.secondary }}>
                {currency}
              </Text>
              <TextInput
                style={[styles.modalInput, { color: theme.text }]}
                placeholder="e.g. 8000"
                placeholderTextColor={theme.textMuted}
                keyboardType="numeric"
                value={categoryInput}
                onChangeText={setCategoryInput}
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                onPress={() => setShowCategoryModal(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: COLORS.secondary }]}
                onPress={handleSaveCategoryBudget}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Add Limit</Text>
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
  monthBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  monthText: {
    fontSize: 16,
    fontWeight: '700',
  },
  editOverallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  editOverallBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    marginBottom: 20,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  heroSub: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  heroAmount: {
    fontSize: 26,
    fontWeight: '800',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    overflow: 'hidden',
    marginVertical: 10,
  },
  progressFill: {
    height: '100%',
    borderRadius: 5,
  },
  heroFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  footLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  footVal: {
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
  addCatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  addCatBtnText: {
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
  catCard: {
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
  },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  catTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  catSub: {
    fontSize: 11,
  },
  catBarTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginVertical: 6,
  },
  catBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  catFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  catFootText: {
    fontSize: 12,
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
    marginBottom: 4,
  },
  modalSub: {
    fontSize: 13,
    marginBottom: 14,
  },
  modalCatGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  modalCatChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  modalInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 16,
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
