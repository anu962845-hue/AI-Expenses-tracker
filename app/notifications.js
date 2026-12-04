import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { useApp } from '../context/AppContext';
import {
  getNotificationSettings,
  saveNotificationSettings,
  requestNotificationPermission,
  getSmartNotifications,
  sendTestNotification
} from '../services/notificationService';
import { COLORS } from '../constants/theme';

export default function NotificationsScreen() {
  const router = useRouter();
  const { theme, currency } = useApp();

  const [alerts, setAlerts] = useState([]);
  const [settings, setSettings] = useState({
    dailyReminder: true,
    budgetAlerts: true,
    savingsReminder: true,
    splitReminder: true,
  });

  const loadNotifications = useCallback(async () => {
    const [savedSettings, smartItems] = await Promise.all([
      getNotificationSettings(),
      getSmartNotifications(currency),
    ]);
    setSettings(savedSettings);
    setAlerts(smartItems);
  }, [currency]);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const toggleSetting = async (key, val) => {
    if (key === 'dailyReminder' && val) {
      await requestNotificationPermission();
    }
    const updated = { ...settings, [key]: val };
    setSettings(updated);
    await saveNotificationSettings(updated);
    await loadNotifications();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Test Notification Banner */}
        <TouchableOpacity
          style={[styles.testBanner, { backgroundColor: COLORS.secondary }]}
          onPress={sendTestNotification}
          activeOpacity={0.85}
        >
          <Ionicons name="notifications" size={20} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text style={styles.testTitle}>Send Test Notification</Text>
            <Text style={styles.testSub}>Verify instant budget & reminder alerts</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Smart Alerts Feed */}
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          Active Alerts & Reminders ({alerts.length})
        </Text>

        {alerts.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
            <Ionicons name="checkmark-done-circle-outline" size={44} color={COLORS.success} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>You're all caught up!</Text>
            <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
              No overdue split bills or budget warnings right now.
            </Text>
          </View>
        ) : (
          alerts.map((item) => {
            const color =
              item.type === 'danger'
                ? COLORS.expense
                : item.type === 'warning'
                ? COLORS.warning
                : item.type === 'success'
                ? COLORS.success
                : COLORS.secondary;

            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.alertCard, { backgroundColor: theme.card, borderColor: theme.border }]}
                onPress={() => item.route && router.push(item.route)}
                activeOpacity={0.75}
              >
                <View style={[styles.iconWrap, { backgroundColor: color + '18' }]}>
                  <Ionicons name={item.icon || 'notifications'} size={20} color={color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.alertTitle, { color: theme.text }]}>{item.title}</Text>
                  <Text style={[styles.alertMsg, { color: theme.textSecondary }]}>{item.message}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </TouchableOpacity>
            );
          })
        )}

        {/* Notification Toggles */}
        <Text style={[styles.sectionTitle, { color: theme.text, marginTop: 18 }]}>
          Notification Preferences
        </Text>
        <View style={[styles.prefGroup, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {[
            {
              key: 'dailyReminder',
              title: 'Daily Expense Reminder',
              sub: '8:00 PM prompt if no expenses logged',
              icon: 'alarm-outline',
              color: COLORS.accent,
            },
            {
              key: 'budgetAlerts',
              title: 'Budget Threshold Alerts',
              sub: 'Warn at 80% & alert at 100% spend',
              icon: 'pie-chart-outline',
              color: COLORS.expense,
            },
            {
              key: 'splitReminder',
              title: 'Split Bill Settlement Alerts',
              sub: 'Show pending friends & owed payments',
              icon: 'git-branch-outline',
              color: COLORS.secondary,
            },
            {
              key: 'savingsReminder',
              title: 'Savings Goal Milestones',
              sub: 'Celebrate 75% and 100% goal progress',
              icon: 'trophy-outline',
              color: COLORS.success,
            },
          ].map((pref, index) => (
            <View
              key={pref.key}
              style={[
                styles.prefRow,
                index > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
              ]}
            >
              <View style={styles.prefLeft}>
                <View style={[styles.prefIcon, { backgroundColor: pref.color + '18' }]}>
                  <Ionicons name={pref.icon} size={18} color={pref.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.prefTitle, { color: theme.text }]}>{pref.title}</Text>
                  <Text style={[styles.prefSub, { color: theme.textSecondary }]}>{pref.sub}</Text>
                </View>
              </View>
              <Switch
                value={Boolean(settings[pref.key])}
                onValueChange={(val) => toggleSetting(pref.key, val)}
                thumbColor={settings[pref.key] ? COLORS.secondary : '#FFFFFF'}
                trackColor={{ false: '#CBD5E1', true: COLORS.secondary + '80' }}
              />
            </View>
          ))}
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16 },
  testBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 18,
    marginBottom: 18,
  },
  testTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  testSub: { color: '#DBEAFE', fontSize: 12, marginTop: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: 10 },
  emptyCard: {
    borderRadius: 18,
    padding: 24,
    borderWidth: 1,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700' },
  emptySub: { fontSize: 12, textAlign: 'center' },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertTitle: { fontSize: 14, fontWeight: '700' },
  alertMsg: { fontSize: 12, lineHeight: 16, marginTop: 2 },
  prefGroup: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  prefRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
  },
  prefLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    paddingRight: 8,
  },
  prefIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  prefTitle: { fontSize: 14, fontWeight: '600' },
  prefSub: { fontSize: 11, marginTop: 1 },
});
