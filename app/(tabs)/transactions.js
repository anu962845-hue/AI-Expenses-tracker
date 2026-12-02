import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { TransactionItem } from '../../components/TransactionItem';
import { TransactionActionModal } from '../../components/TransactionActionModal';
import { getAllTransactions, deleteTransaction } from '../../database/db';
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, COLORS } from '../../constants/theme';
import { getTodayDateString } from '../../utils/formatters';

export default function TransactionsScreen() {
  const router = useRouter();
  const { theme, isDark, currency, refreshData } = useApp();

  const [transactions, setTransactions] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('all'); // 'all' | 'expense' | 'income'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [dateFilter, setDateFilter] = useState('all'); // 'all' | 'month' | 'week' | 'today'
  const [sortBy, setSortBy] = useState('newest'); // 'newest' | 'oldest' | 'highest' | 'lowest'
  const [showSortModal, setShowSortModal] = useState(false);
  const [selectedTx, setSelectedTx] = useState(null);
  const [modalMode, setModalMode] = useState('details');
  const [loading, setLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const filters = {
      type: selectedType,
      category: selectedCategory,
      search: searchQuery,
      sortBy: sortBy,
    };

    const todayStr = getTodayDateString();
    if (dateFilter === 'today') {
      filters.startDate = todayStr;
      filters.endDate = todayStr;
    } else if (dateFilter === 'week') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      filters.startDate = d.toISOString().split('T')[0];
    } else if (dateFilter === 'month') {
      const d = new Date();
      const monthPrefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      filters.startDate = monthPrefix;
    }

    const list = await getAllTransactions(filters);
    setTransactions(list);
    setLoading(false);
  }, [selectedType, selectedCategory, searchQuery, sortBy, dateFilter]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleTransactionPress = (t) => {
    setSelectedTx(t);
    setModalMode('details');
  };

  const handleEditTx = (t) => {
    setSelectedTx(null);
    router.push({ pathname: '/edit-transaction', params: { id: t.id ?? t._id } });
  };

  const handleDeletePrompt = (t) => {
    setSelectedTx(t);
    setModalMode('confirm-delete');
  };

  const handleConfirmDelete = async (t) => {
    await deleteTransaction(t.id ?? t._id);
    setSelectedTx(null);
    await refreshData();
    await loadData();
  };

  // Build category filter list based on selected type
  const availableCategories =
    selectedType === 'income'
      ? INCOME_CATEGORIES
      : selectedType === 'expense'
      ? EXPENSE_CATEGORIES
      : [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES];

  // Remove duplicates
  const uniqueCategories = Array.from(new Set(availableCategories.map((c) => c.id)));

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      {/* Search Bar & Sort Button */}
      <View style={styles.searchHeader}>
        <View style={[styles.searchBar, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Ionicons name="search-outline" size={18} color={theme.textMuted} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            placeholder="Search by title, note, or category..."
            placeholderTextColor={theme.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery !== '' && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity
          style={[styles.sortBtn, { backgroundColor: theme.card, borderColor: theme.border }]}
          onPress={() => setShowSortModal(true)}
        >
          <Ionicons name="filter-outline" size={20} color={COLORS.secondary} />
        </TouchableOpacity>
      </View>

      {/* Type Filter Pills (All / Expense / Income) */}
      <View style={styles.typePillsRow}>
        {[
          { id: 'all', label: 'All' },
          { id: 'expense', label: 'Expenses' },
          { id: 'income', label: 'Income' },
        ].map((type) => {
          const isSelected = selectedType === type.id;
          return (
            <TouchableOpacity
              key={type.id}
              style={[
                styles.typePill,
                {
                  backgroundColor: isSelected
                    ? type.id === 'expense'
                      ? COLORS.expense
                      : type.id === 'income'
                      ? COLORS.success
                      : COLORS.secondary
                    : theme.card,
                  borderColor: isSelected ? 'transparent' : theme.border,
                },
              ]}
              onPress={() => {
                setSelectedType(type.id);
                setSelectedCategory('all');
              }}
            >
              <Text
                style={[
                  styles.typePillText,
                  { color: isSelected ? '#FFFFFF' : theme.textSecondary },
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Date Range Chips */}
      <View style={styles.dateFilterRow}>
        {[
          { id: 'all', label: 'All Dates' },
          { id: 'month', label: 'This Month' },
          { id: 'week', label: 'Past 7 Days' },
          { id: 'today', label: 'Today' },
        ].map((d) => {
          const isSelected = dateFilter === d.id;
          return (
            <TouchableOpacity
              key={d.id}
              style={[
                styles.dateChip,
                {
                  backgroundColor: isSelected ? COLORS.secondary + '20' : theme.card,
                  borderColor: isSelected ? COLORS.secondary : theme.border,
                },
              ]}
              onPress={() => setDateFilter(d.id)}
            >
              <Text
                style={[
                  styles.dateChipText,
                  { color: isSelected ? COLORS.secondary : theme.textSecondary },
                ]}
              >
                {d.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Category Pills (Horizontal Scroll) */}
      <View style={{ height: 42, marginBottom: 6 }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          <TouchableOpacity
            style={[
              styles.catChip,
              {
                backgroundColor: selectedCategory === 'all' ? theme.text : theme.card,
                borderColor: selectedCategory === 'all' ? 'transparent' : theme.border,
              },
            ]}
            onPress={() => setSelectedCategory('all')}
          >
            <Text
              style={[
                styles.catChipText,
                { color: selectedCategory === 'all' ? theme.background : theme.textSecondary },
              ]}
            >
              All Categories
            </Text>
          </TouchableOpacity>

          {uniqueCategories.map((catId) => {
            const isSelected = selectedCategory === catId;
            return (
              <TouchableOpacity
                key={catId}
                style={[
                  styles.catChip,
                  {
                    backgroundColor: isSelected ? theme.text : theme.card,
                    borderColor: isSelected ? 'transparent' : theme.border,
                  },
                ]}
                onPress={() => setSelectedCategory(catId)}
              >
                <Text
                  style={[
                    styles.catChipText,
                    { color: isSelected ? theme.background : theme.textSecondary },
                  ]}
                >
                  {catId}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* List of Transactions */}
      <FlatList
        data={transactions}
        keyExtractor={(item) => String(item.id ?? item._id)}
        renderItem={({ item }) => (
          <TransactionItem
            transaction={item}
            onPress={handleTransactionPress}
            onLongPress={handleDeletePrompt}
            onEdit={handleEditTx}
            onDelete={handleDeletePrompt}
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color={theme.textMuted} />
            <Text style={[styles.emptyHeading, { color: theme.text }]}>No transactions found</Text>
            <Text style={[styles.emptySubheading, { color: theme.textSecondary }]}>
              Try adjusting your search query or active filter chips.
            </Text>
          </View>
        }
      />

      <TransactionActionModal
        visible={!!selectedTx}
        mode={modalMode}
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
        onEdit={handleEditTx}
        onSwitchToDelete={() => setModalMode('confirm-delete')}
        onConfirmDelete={handleConfirmDelete}
      />

      {/* Sort Options Modal */}
      <Modal visible={showSortModal} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSortModal(false)}
        >
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Sort Transactions</Text>
            {[
              { id: 'newest', label: 'Newest First' },
              { id: 'oldest', label: 'Oldest First' },
              { id: 'highest', label: 'Highest Amount' },
              { id: 'lowest', label: 'Lowest Amount' },
            ].map((opt) => (
              <TouchableOpacity
                key={opt.id}
                style={styles.modalOption}
                onPress={() => {
                  setSortBy(opt.id);
                  setShowSortModal(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    { color: sortBy === opt.id ? COLORS.secondary : theme.text },
                  ]}
                >
                  {opt.label}
                </Text>
                {sortBy === opt.id && (
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.secondary} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchHeader: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingTop: 12,
    gap: 8,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  sortBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  typePillsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 10,
    gap: 8,
  },
  typePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  typePillText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dateFilterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 8,
    gap: 6,
  },
  dateChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1,
  },
  dateChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  categoryScroll: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    justifyContent: 'center',
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  listContent: {
    paddingTop: 4,
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
    gap: 8,
  },
  emptyHeading: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubheading: {
    fontSize: 13,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  modalBox: {
    borderRadius: 20,
    padding: 20,
    gap: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  modalOptionText: {
    fontSize: 15,
    fontWeight: '600',
  },
});
