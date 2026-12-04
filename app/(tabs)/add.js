import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { COLORS } from '../../constants/theme';

export default function AddScreen() {
  const router = useRouter();
  const { theme } = useApp();

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.text }]}>Record Financial Activity</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Choose whether you are logging money spent or money earned.
        </Text>
      </View>

      <View style={styles.cardsWrap}>
        {/* Add Expense Card */}
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: theme.card, borderColor: COLORS.expense + '40' }]}
          onPress={() => router.push('/add-expense')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: COLORS.expenseLight }]}>
            <Ionicons name="trending-down" size={28} color={COLORS.expense} />
          </View>
          <View style={styles.cardTextCol}>
            <Text style={[styles.cardTitle, { color: COLORS.expense }]}>Add Expense</Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Food, shopping, travel, bills, healthcare, entertainment, personal care...
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.expense} />
        </TouchableOpacity>

        {/* Add Income Card */}
        <TouchableOpacity
          style={[styles.actionCard, { backgroundColor: theme.card, borderColor: COLORS.success + '40' }]}
          onPress={() => router.push('/add-income')}
          activeOpacity={0.8}
        >
          <View style={[styles.iconCircle, { backgroundColor: COLORS.successLight }]}>
            <Ionicons name="trending-up" size={28} color={COLORS.success} />
          </View>
          <View style={styles.cardTextCol}>
            <Text style={[styles.cardTitle, { color: COLORS.success }]}>Add Income</Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Salary, stipend, pocket money, freelance projects, gifts, business profits...
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.success} />
        </TouchableOpacity>
      </View>

      {/* Helpful Shortcuts */}
      <View style={[styles.secondarySection, { borderTopColor: theme.border }]}>
        <Text style={[styles.sectionHeading, { color: theme.textSecondary }]}>Smart Tools & Shortcuts</Text>

        <View style={styles.secondaryRow}>
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push('/receipt-scanner')}
          >
            <Ionicons name="scan-outline" size={18} color="#0284C7" />
            <Text style={[styles.smallBtnText, { color: theme.text }]}>Scan Receipt</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push('/split-expenses')}
          >
            <Ionicons name="git-branch-outline" size={18} color="#D97706" />
            <Text style={[styles.smallBtnText, { color: theme.text }]}>Split Expense</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.secondaryRow, { marginTop: 10 }]}>
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push('/budget')}
          >
            <Ionicons name="pie-chart-outline" size={18} color={COLORS.secondary} />
            <Text style={[styles.smallBtnText, { color: theme.text }]}>Manage Budget</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
            onPress={() => router.push('/contacts')}
          >
            <Ionicons name="people-outline" size={18} color={COLORS.success} />
            <Text style={[styles.smallBtnText, { color: theme.text }]}>Contacts</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 24,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  cardsWrap: {
    gap: 16,
  },
  actionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardTextCol: {
    flex: 1,
    paddingRight: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardSub: {
    fontSize: 12,
    lineHeight: 16,
  },
  secondarySection: {
    marginTop: 36,
    paddingTop: 20,
    borderTopWidth: 1,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 12,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 12,
  },
  smallBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  smallBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
