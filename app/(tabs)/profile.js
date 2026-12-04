import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Modal,
  TextInput,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useApp } from '../../context/AppContext';
import { exportTransactionsToCSV } from '../../services/exportService';
import { exportFinancialReportPDF } from '../../services/pdfService';
import {
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermission
} from '../../services/notificationService';
import { CURRENCIES, COLORS } from '../../constants/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const {
    theme,
    isDark,
    themeMode,
    updateTheme,
    user,
    dbMode,
    updateProfile,
    loadDemoData,
    clearData
  } = useApp();

  const [notifSettings, setNotifSettings] = useState({
    dailyReminder: true,
    budgetAlerts: true,
    savingsReminder: true,
  });

  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [nameInput, setNameInput] = useState(user.name);
  const [emailInput, setEmailInput] = useState(user.email);
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const loadNotifs = async () => {
      const settings = await getNotificationSettings();
      setNotifSettings(settings);
    };
    loadNotifs();
  }, []);

  const handleToggleDailyReminder = async (val) => {
    if (val) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert('Permission Required', 'Please enable notifications in system settings to receive daily reminders.');
        return;
      }
    }
    const updated = { ...notifSettings, dailyReminder: val };
    setNotifSettings(updated);
    await saveNotificationSettings(updated);
  };

  const handleToggleBudgetAlerts = async (val) => {
    const updated = { ...notifSettings, budgetAlerts: val };
    setNotifSettings(updated);
    await saveNotificationSettings(updated);
  };

  const handleSaveProfile = async () => {
    if (!nameInput.trim()) {
      Alert.alert('Name Required', 'Please enter your name.');
      return;
    }
    await updateProfile({
      ...user,
      name: nameInput.trim(),
      email: emailInput.trim(),
    });
    setShowEditProfileModal(false);
    Alert.alert('Profile Updated', 'Your profile details have been saved.');
  };

  const handleSelectCurrency = async (curr) => {
    await updateProfile({
      ...user,
      currency: curr.symbol,
    });
    setShowCurrencyModal(false);
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    await exportTransactionsToCSV();
    setIsExporting(false);
  };

  const handleConfirmClearData = async () => {
    if (Platform.OS === 'web') {
      const ok = window.confirm('This action will permanently delete all transactions, budgets, and savings goals. Continue?');
      if (ok) {
        await clearData();
        window.alert('All financial records have been reset.');
      }
      return;
    }
    Alert.alert(
      '⚠️ Clear All Data?',
      'This action will permanently delete all transactions, budgets, and savings goals from your device. Are you sure you want to proceed?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Everything',
          style: 'destructive',
          onPress: async () => {
            await clearData();
            Alert.alert('Data Cleared', 'All financial records have been reset.');
          },
        },
      ]
    );
  };

  const handleLoadDemo = async () => {
    if (Platform.OS === 'web') {
      const ok = window.confirm('Populate realistic college and personal transactions, budgets, and savings goals for testing?');
      if (ok) {
        await loadDemoData();
        window.alert('Sample financial records populated!');
      }
      return;
    }
    Alert.alert(
      'Load Demo Data',
      'This will populate realistic college and personal transactions, budgets, and savings goals for testing and demonstration.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Load Demo Data',
          onPress: async () => {
            await loadDemoData();
            Alert.alert('Success', 'Sample financial records populated!');
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* User Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>
              {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>

          <View style={styles.profileTextCol}>
            <Text style={[styles.profileName, { color: theme.text }]}>{user.name || 'User'}</Text>
            <Text style={[styles.profileEmail, { color: theme.textSecondary }]}>
              {user.email || 'No email provided'}
            </Text>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
              <View style={[styles.currencyBadge, { marginTop: 0 }]}>
                <Text style={styles.currencyBadgeText}>Currency: {user.currency || '₹'}</Text>
              </View>
              <View
                style={[
                  styles.currencyBadge,
                  {
                    marginTop: 0,
                    backgroundColor: dbMode === 'mongodb' ? '#DCFCE7' : '#FEF3C7',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.currencyBadgeText,
                    { color: dbMode === 'mongodb' ? COLORS.success : '#B45309' },
                  ]}
                >
                  {dbMode === 'mongodb' ? '● MongoDB Atlas' : '● Offline SQLite'}
                </Text>
              </View>
            </View>
          </View>

          <TouchableOpacity
            style={[styles.editIconBtn, { borderColor: theme.border }]}
            onPress={() => {
              setNameInput(user.name);
              setEmailInput(user.email);
              setShowEditProfileModal(true);
            }}
          >
            <Ionicons name="create-outline" size={18} color={COLORS.secondary} />
          </TouchableOpacity>
        </View>

        {/* Section: Preferences */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Preferences</Text>
        <View style={[styles.settingsGroup, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Currency Selection */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={() => setShowCurrencyModal(true)}
            activeOpacity={0.7}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#DBEAFE' }]}>
                <Ionicons name="cash-outline" size={18} color={COLORS.secondary} />
              </View>
              <Text style={[styles.settingLabel, { color: theme.text }]}>Selected Currency</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={[styles.settingValue, { color: COLORS.secondary }]}>
                {user.currency || '₹'}
              </Text>
              <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
            </View>
          </TouchableOpacity>

          {/* Theme Mode Toggle (Light / Dark) */}
          <View style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}>
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#EDE9FE' }]}>
                <Ionicons name="moon-outline" size={18} color="#8B5CF6" />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Dark Mode</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>
                  {themeMode === 'system' ? 'System Default' : isDark ? 'Dark Theme' : 'Light Theme'}
                </Text>
              </View>
            </View>
            <Switch
              value={isDark}
              onValueChange={(val) => updateTheme(val ? 'dark' : 'light')}
              thumbColor={isDark ? COLORS.secondary : '#FFFFFF'}
              trackColor={{ false: '#CBD5E1', true: COLORS.secondary + '80' }}
            />
          </View>
        </View>

        {/* Section: Smart Features */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Tools & Social Finance</Text>
        <View style={[styles.settingsGroup, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TouchableOpacity style={styles.settingRow} onPress={() => router.push('/contacts')}>
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#D1FAE5' }]}>
                <Ionicons name="people-outline" size={18} color={COLORS.success} />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Contacts</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>Manage friends & UPI IDs for splitting</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}
            onPress={() => router.push('/split-expenses')}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="git-branch-outline" size={18} color="#D97706" />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Split Expenses</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>Track shared bills & pending settlements</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}
            onPress={() => router.push('/receipt-scanner')}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="scan-outline" size={18} color="#0284C7" />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Receipt Scanner</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>Scan photo or parse bill SMS text</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}
            onPress={() => router.push('/notifications')}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="notifications-outline" size={18} color={COLORS.expense} />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Notification Center</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>View live alerts & test push reminders</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Section: Notifications */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Notifications & Reminders</Text>
        <View style={[styles.settingsGroup, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="alarm-outline" size={18} color={COLORS.accent} />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Daily Expense Reminder</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>
                  Prompts you at 8:00 PM to track daily spends
                </Text>
              </View>
            </View>
            <Switch
              value={notifSettings.dailyReminder}
              onValueChange={handleToggleDailyReminder}
              thumbColor={notifSettings.dailyReminder ? COLORS.secondary : '#FFFFFF'}
              trackColor={{ false: '#CBD5E1', true: COLORS.secondary + '80' }}
            />
          </View>

          <View style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}>
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="notifications-outline" size={18} color={COLORS.expense} />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Budget Alerts</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>
                  Alert when spending crosses 80% or 100%
                </Text>
              </View>
            </View>
            <Switch
              value={notifSettings.budgetAlerts}
              onValueChange={handleToggleBudgetAlerts}
              thumbColor={notifSettings.budgetAlerts ? COLORS.secondary : '#FFFFFF'}
              trackColor={{ false: '#CBD5E1', true: COLORS.secondary + '80' }}
            />
          </View>
        </View>

        {/* Section: Data Management */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>Data & Testing</Text>
        <View style={[styles.settingsGroup, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {/* Export to CSV */}
          <TouchableOpacity
            style={styles.settingRow}
            onPress={handleExportCSV}
            disabled={isExporting}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="download-outline" size={18} color={COLORS.success} />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Export Transactions to CSV</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>
                  Save spreadsheet backup or share file
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          {/* Export Financial Statement PDF */}
          <TouchableOpacity
            style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}
            onPress={exportFinancialReportPDF}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#DBEAFE' }]}>
                <Ionicons name="document-text-outline" size={18} color={COLORS.secondary} />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Export PDF Statement</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>
                  Generate printable PDF financial report
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          {/* Seed Demo Data */}
          <TouchableOpacity
            style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}
            onPress={handleLoadDemo}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#E0E7FF' }]}>
                <Ionicons name="sparkles-outline" size={18} color="#4F46E5" />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: theme.text }]}>Load Sample Demo Data</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>
                  Populate mock student & freelance data
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
          </TouchableOpacity>

          {/* Clear All Data */}
          <TouchableOpacity
            style={[styles.settingRow, { borderTopWidth: 1, borderTopColor: theme.border }]}
            onPress={handleConfirmClearData}
          >
            <View style={styles.settingLeft}>
              <View style={[styles.settingIcon, { backgroundColor: '#FEE2E2' }]}>
                <Ionicons name="trash-outline" size={18} color={COLORS.expense} />
              </View>
              <View>
                <Text style={[styles.settingLabel, { color: COLORS.expense }]}>Clear All Data</Text>
                <Text style={[styles.settingSub, { color: theme.textSecondary }]}>
                  Permanently erase SQLite transactions & goals
                </Text>
              </View>
            </View>
            <Ionicons name="alert-circle-outline" size={18} color={COLORS.expense} />
          </TouchableOpacity>
        </View>

        {/* About App Banner */}
        <View style={[styles.aboutCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.aboutHeader}>
            <Ionicons name="wallet" size={24} color={COLORS.secondary} />
            <Text style={[styles.aboutTitle, { color: theme.text }]}>LifeMate AI</Text>
          </View>
          <Text style={styles.aboutTagline}>"Manage Money. Build Your Future."</Text>
          <Text style={[styles.aboutDesc, { color: theme.textSecondary }]}>
            Final Year B.Tech CSE Project • Built with React Native, Expo, SQLite & Expo Router. Designed for modern personal finance tracking.
          </Text>
          <Text style={[styles.aboutVersion, { color: theme.textMuted }]}>Version 1.0.0 (Production Release)</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showEditProfileModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Edit Profile</Text>

            <Text style={[styles.inputLabel, { color: theme.text }]}>Full Name</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              value={nameInput}
              onChangeText={setNameInput}
              placeholder="Your Name"
              placeholderTextColor={theme.textMuted}
            />

            <Text style={[styles.inputLabel, { color: theme.text }]}>Email Address</Text>
            <TextInput
              style={[styles.input, { borderColor: theme.border, color: theme.text }]}
              value={emailInput}
              onChangeText={setEmailInput}
              placeholder="email@example.com"
              placeholderTextColor={theme.textMuted}
              keyboardType="email-address"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { borderColor: theme.border }]}
                onPress={() => setShowEditProfileModal(false)}
              >
                <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, { backgroundColor: COLORS.secondary }]}
                onPress={handleSaveProfile}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Select Currency Modal */}
      <Modal visible={showCurrencyModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: theme.card }]}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>Choose Default Currency</Text>
            {CURRENCIES.map((c) => {
              const isSelected = (user.currency || '₹') === c.symbol;
              return (
                <TouchableOpacity
                  key={c.code}
                  style={styles.currencyOption}
                  onPress={() => handleSelectCurrency(c)}
                >
                  <Text style={[styles.currencyLabel, { color: isSelected ? COLORS.secondary : theme.text }]}>
                    {c.label}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={20} color={COLORS.secondary} />
                  )}
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={[styles.modalCancelBtn, { borderColor: theme.border, marginTop: 10 }]}
              onPress={() => setShowCurrencyModal(false)}
            >
              <Text style={{ color: theme.textSecondary, fontWeight: '600', textAlign: 'center' }}>
                Cancel
              </Text>
            </TouchableOpacity>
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 20,
  },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.secondary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
  },
  profileTextCol: {
    flex: 1,
  },
  profileName: {
    fontSize: 17,
    fontWeight: '700',
  },
  profileEmail: {
    fontSize: 12,
    marginTop: 2,
  },
  currencyBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 6,
  },
  currencyBadgeText: {
    color: COLORS.secondary,
    fontSize: 10,
    fontWeight: '700',
  },
  editIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  settingsGroup: {
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 20,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 8,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  settingSub: {
    fontSize: 11,
    marginTop: 1,
  },
  settingValue: {
    fontSize: 14,
    fontWeight: '700',
  },
  aboutCard: {
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    alignItems: 'center',
    marginBottom: 20,
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  aboutTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  aboutTagline: {
    color: COLORS.secondary,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  aboutDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 8,
  },
  aboutVersion: {
    fontSize: 11,
    fontWeight: '500',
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
  modalButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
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
  currencyOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.05)',
  },
  currencyLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
});
