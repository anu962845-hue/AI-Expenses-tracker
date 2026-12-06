import React, { useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProvider, useApp } from '../context/AppContext';
import { SplashScreen } from '../components/SplashScreen';
import { COLORS } from '../constants/theme';

function RootLayoutContent() {
  const { isDark, isReady } = useApp();
  const [splashFinished, setSplashFinished] = useState(false);

  return (
    <View style={styles.container}>
      <StatusBar
        style={isDark ? 'light' : 'dark'}
        backgroundColor={isDark ? '#0F0D1A' : '#F6F5FB'}
      />

      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: isDark ? '#1A162B' : '#FFFFFF',
          },
          headerTintColor: isDark ? '#F8FAFC' : '#0F172A',
          headerTitleStyle: {
            fontWeight: '700',
          },
          headerShadowVisible: false,
          contentStyle: {
            backgroundColor: isDark ? '#0F0D1A' : '#F6F5FB',
          },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="add-expense"
          options={{
            presentation: 'modal',
            title: 'Add Expense',
            headerBackTitle: 'Cancel',
          }}
        />
        <Stack.Screen
          name="add-income"
          options={{
            presentation: 'modal',
            title: 'Add Income',
            headerBackTitle: 'Cancel',
          }}
        />
        <Stack.Screen
          name="edit-transaction"
          options={{
            presentation: 'modal',
            title: 'Edit Transaction',
          }}
        />
        <Stack.Screen
          name="budget"
          options={{
            title: 'Budget Manager',
          }}
        />
        <Stack.Screen
          name="savings"
          options={{
            title: 'Savings Tracker',
          }}
        />
        <Stack.Screen
          name="ai-insights"
          options={{
            title: 'LifeMate AI Insights',
          }}
        />
        <Stack.Screen
          name="contacts"
          options={{
            title: 'Contacts',
          }}
        />
        <Stack.Screen
          name="split-expenses"
          options={{
            title: 'Split Expenses',
          }}
        />
        <Stack.Screen
          name="receipt-scanner"
          options={{
            title: 'Receipt Scanner',
          }}
        />
        <Stack.Screen
          name="notifications"
          options={{
            title: 'Notifications & Alerts',
          }}
        />
      </Stack>

      {/* Animated Splash Screen Overlay */}
      {(!splashFinished || !isReady) && (
        <SplashScreen onFinish={() => setSplashFinished(true)} />
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <AppProvider>
      <RootLayoutContent />
    </AppProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
