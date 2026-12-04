import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { useApp } from '../context/AppContext';
import { addTransaction } from '../database/db';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS, COLORS } from '../constants/theme';
import { getTodayDateString } from '../utils/formatters';

const SAMPLE_RECEIPT_TEXT = `DOMINOS PIZZA EXPRESS
Order #4821 - Date: ${getTodayDateString()}
2x Farm House Pizza      Rs. 598.00
Garlic Bread + Pepsi     Rs. 180.00
GST & Charges            Rs.  38.90
GRAND TOTAL              ₹ 816.90
Paid via UPI`;

const parseReceiptText = (rawText) => {
  const text = (rawText || '').trim();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  // 1. Extract Merchant / Title
  let title = 'Scanned Receipt Expense';
  for (const line of lines) {
    if (!/^(date|total|gst|tax|invoice|bill|order|paid|amount)/i.test(line) && line.length >= 3) {
      title = line.slice(0, 40);
      break;
    }
  }

  // 2. Extract Amount (prioritize Total / Grand Total / Paid lines, else largest currency match)
  let amount = '';
  const totalMatch = text.match(
    /(?:grand\s*total|net\s*amount|total\s*payable|total|amount\s*paid|paid)\s*[:\-]?\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d{1,2})?)/i
  );
  if (totalMatch && totalMatch[1]) {
    amount = totalMatch[1].replace(/,/g, '');
  } else {
    const currencyMatches = [...text.matchAll(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/gi)];
    if (currencyMatches.length > 0) {
      const nums = currencyMatches.map((m) => parseFloat(m[1].replace(/,/g, ''))).filter((n) => !isNaN(n));
      if (nums.length > 0) amount = String(Math.max(...nums));
    }
  }

  // 3. Extract Date
  let date = getTodayDateString();
  const isoDate = text.match(/(\d{4}-\d{2}-\d{2})/);
  const dmyDate = text.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (isoDate) {
    date = isoDate[1];
  } else if (dmyDate) {
    date = `${dmyDate[3]}-${dmyDate[2]}-${dmyDate[1]}`;
  }

  // 4. Suggest Category
  const lower = text.toLowerCase();
  let category = 'Other';
  if (/(pizza|cafe|coffee|zomato|swiggy|restaurant|food|canteen|burger|tea|biryani)/.test(lower)) {
    category = 'Food';
  } else if (/(uber|ola|metro|cab|petrol|fuel|irctc|train|flight|bus|parking)/.test(lower)) {
    category = 'Travel';
  } else if (/(amazon|flipkart|myntra|mall|mart|store|sneakers|shirt|shopping)/.test(lower)) {
    category = 'Shopping';
  } else if (/(pharmacy|medical|apollo|clinic|hospital|tablet|medicine)/.test(lower)) {
    category = 'Healthcare';
  } else if (/(jio|airtel|vi|recharge|broadband|wifi|electricity|water|bill)/.test(lower)) {
    category = 'Bills';
  } else if (/(book|course|udemy|tuition|college|exam|stationery)/.test(lower)) {
    category = 'Education';
  } else if (/(movie|cinema|pvr|inox|netflix|spotify)/.test(lower)) {
    category = 'Entertainment';
  }

  // 5. Payment Method
  let paymentMethod = 'UPI';
  if (/\bcash\b/i.test(text)) paymentMethod = 'Cash';
  else if (/\b(card|visa|mastercard|debit|credit)\b/i.test(text)) paymentMethod = 'Card';
  else if (/\b(neft|imps|bank)\b/i.test(text)) paymentMethod = 'Bank Transfer';

  return { title, amount, date, category, paymentMethod };
};

export default function ReceiptScannerScreen() {
  const router = useRouter();
  const { theme, currency, refreshData } = useApp();

  const [imageUri, setImageUri] = useState(null);
  const [receiptText, setReceiptText] = useState('');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [date, setDate] = useState(getTodayDateString());
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const applyParsedData = (textValue) => {
    const parsed = parseReceiptText(textValue);
    if (parsed.title) setTitle(parsed.title);
    if (parsed.amount) setAmount(parsed.amount);
    if (parsed.date) setDate(parsed.date);
    if (parsed.category) setCategory(parsed.category);
    if (parsed.paymentMethod) setPaymentMethod(parsed.paymentMethod);
    setNotes(textValue.slice(0, 140));
  };

  const handlePickImage = async (useCamera = false) => {
    try {
      if (useCamera) {
        if (Platform.OS === 'web') {
          window.alert('Camera capture is available on mobile devices. Use "Upload Receipt Photo" on Web.');
          return;
        }
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Camera access is needed to scan receipts.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
        if (!res.canceled && res.assets?.[0]) {
          setImageUri(res.assets[0].uri);
          if (!title) setTitle('Camera Receipt Expense');
        }
      } else {
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.7,
        });
        if (!res.canceled && res.assets?.[0]) {
          const asset = res.assets[0];
          setImageUri(asset.uri);
          if (!title) setTitle(asset.fileName ? asset.fileName.replace(/\.[^.]+$/, '') : 'Uploaded Receipt');
        }
      }
    } catch (e) {
      Alert.alert('Picker Error', 'Could not open image selector.');
    }
  };

  const handleTrySample = () => {
    setReceiptText(SAMPLE_RECEIPT_TEXT);
    applyParsedData(SAMPLE_RECEIPT_TEXT);
  };

  const handleSaveExpense = async () => {
    const parsedAmount = parseFloat(amount);
    if (!amount || isNaN(parsedAmount) || parsedAmount <= 0) {
      Alert.alert('Amount Required', 'Please enter or extract a valid amount greater than 0.');
      return;
    }
    if (!title.trim()) {
      Alert.alert('Title Required', 'Please enter a merchant or receipt title.');
      return;
    }

    setSaving(true);
    try {
      await addTransaction({
        type: 'expense',
        title: title.trim(),
        amount: parsedAmount,
        category,
        date: date.trim() || getTodayDateString(),
        paymentMethod,
        description: notes.trim() || (imageUri ? 'Scanned Receipt Attached' : 'Receipt Entry'),
      });
      await refreshData();
      if (Platform.OS === 'web') {
        router.back();
      } else {
        Alert.alert('Expense Saved', 'Scanned receipt saved as an expense.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      }
    } catch (e) {
      Alert.alert('Error', 'Could not save scanned receipt.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Capture / Upload Card */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>1. Capture or Upload Receipt</Text>
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={[styles.scanBtn, { backgroundColor: COLORS.secondary }]}
              onPress={() => handlePickImage(true)}
            >
              <Ionicons name="camera" size={18} color="#FFFFFF" />
              <Text style={styles.scanBtnText}>Take Photo</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.scanBtn, { backgroundColor: theme.background, borderWidth: 1, borderColor: theme.border }]}
              onPress={() => handlePickImage(false)}
            >
              <Ionicons name="image-outline" size={18} color={COLORS.secondary} />
              <Text style={[styles.scanBtnText, { color: COLORS.secondary }]}>Upload Photo</Text>
            </TouchableOpacity>
          </View>

          {imageUri && (
            <View style={styles.previewWrap}>
              <Image source={{ uri: imageUri }} style={styles.previewImg} resizeMode="cover" />
              <TouchableOpacity style={styles.removeImgBtn} onPress={() => setImageUri(null)}>
                <Ionicons name="close-circle" size={24} color={COLORS.expense} />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Smart Text Extraction */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.extractHeader}>
            <Text style={[styles.cardTitle, { color: theme.text, marginBottom: 0 }]}>
              2. Smart Bill / SMS Extractor
            </Text>
            <TouchableOpacity onPress={handleTrySample}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.secondary }}>
                Try Sample Receipt
              </Text>
            </TouchableOpacity>
          </View>
          <Text style={[styles.helperText, { color: theme.textSecondary }]}>
            Paste receipt text or bank/UPI SMS below to auto-fill merchant, amount, date, and category.
          </Text>

          <TextInput
            style={[styles.textArea, { borderColor: theme.border, color: theme.text, backgroundColor: theme.background }]}
            placeholder="Paste receipt bill or UPI SMS text here..."
            placeholderTextColor={theme.textMuted}
            multiline
            numberOfLines={4}
            value={receiptText}
            onChangeText={setReceiptText}
          />

          <TouchableOpacity
            style={[styles.extractBtn, { backgroundColor: '#8B5CF6' }]}
            onPress={() => applyParsedData(receiptText)}
          >
            <Ionicons name="sparkles" size={16} color="#FFFFFF" />
            <Text style={styles.scanBtnText}>Auto-Extract Details</Text>
          </TouchableOpacity>
        </View>

        {/* Review & Save Form */}
        <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.text }]}>3. Verify & Save Expense</Text>

          <Text style={[styles.label, { color: theme.text }]}>Merchant / Title *</Text>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            placeholder="e.g. Domino's Pizza"
            placeholderTextColor={theme.textMuted}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={[styles.label, { color: theme.text }]}>Amount ({currency}) *</Text>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            placeholder="0.00"
            placeholderTextColor={theme.textMuted}
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={[styles.label, { color: theme.text }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
            {EXPENSE_CATEGORIES.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.chip, { backgroundColor: category === c.id ? c.color : theme.borderLight }]}
                onPress={() => setCategory(c.id)}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: category === c.id ? '#FFFFFF' : theme.text }}>
                  {c.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: theme.text }]}>Payment Method</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
            {PAYMENT_METHODS.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={[styles.chip, { backgroundColor: paymentMethod === m.id ? COLORS.secondary : theme.borderLight }]}
                onPress={() => setPaymentMethod(m.id)}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: paymentMethod === m.id ? '#FFFFFF' : theme.text }}>
                  {m.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={[styles.label, { color: theme.text }]}>Date (YYYY-MM-DD)</Text>
          <TextInput
            style={[styles.input, { borderColor: theme.border, color: theme.text }]}
            value={date}
            onChangeText={setDate}
          />

          <TouchableOpacity
            style={[styles.saveBtn, { opacity: saving ? 0.7 : 1 }]}
            onPress={handleSaveExpense}
            disabled={saving}
          >
            <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
            <Text style={styles.scanBtnText}>{saving ? 'Saving...' : 'Save Scanned Expense'}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16 },
  card: {
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', marginBottom: 10 },
  btnRow: { flexDirection: 'row', gap: 10 },
  scanBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  scanBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  previewWrap: { marginTop: 12, position: 'relative' },
  previewImg: { width: '100%', height: 180, borderRadius: 12 },
  removeImgBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
  },
  extractHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  helperText: { fontSize: 12, lineHeight: 16, marginBottom: 8 },
  textArea: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 10,
    minHeight: 90,
    fontSize: 13,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  extractBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
  },
  label: { fontSize: 12, fontWeight: '600', marginTop: 10, marginBottom: 4 },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8 },
  saveBtn: {
    backgroundColor: COLORS.expense,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 16,
  },
});
