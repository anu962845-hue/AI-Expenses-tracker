import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { generateFinancialInsights, askFinancialAssistant } from '../services/aiService';
import { formatCurrency } from '../utils/formatters';
import { COLORS } from '../constants/theme';

export default function AIInsightsScreen() {
  const { theme, isDark, currency } = useApp();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ score: 75, status: 'Good', insights: [] });
  const [query, setQuery] = useState('');
  const [chatLog, setChatLog] = useState([
    {
      sender: 'ai',
      text: "Hello! I am **LifeMate AI**, your personal financial assistant. Ask me about your spending patterns, highest expense categories, or tips to optimize your monthly budget!",
    },
  ]);
  const [isAnswering, setIsAnswering] = useState(false);

  useEffect(() => {
    const fetchInsights = async () => {
      try {
        const res = await generateFinancialInsights();
        setData(res);
      } catch (e) {
        console.error('Insights error', e);
      } finally {
        setLoading(false);
      }
    };
    fetchInsights();
  }, []);

  const handleSendQuery = async (customText) => {
    const textToSend = customText || query;
    if (!textToSend.trim() || isAnswering) return;

    const userMsg = { sender: 'user', text: textToSend };
    setChatLog((prev) => [...prev, userMsg]);
    setQuery('');
    setIsAnswering(true);

    try {
      const reply = await askFinancialAssistant(textToSend);
      setChatLog((prev) => [...prev, { sender: 'ai', text: reply }]);
    } catch (err) {
      setChatLog((prev) => [
        ...prev,
        { sender: 'ai', text: 'I encountered an error calculating that. Please try again.' },
      ]);
    } finally {
      setIsAnswering(false);
    }
  };

  const scoreColor =
    data.score >= 80 ? COLORS.success : data.score >= 60 ? COLORS.warning : COLORS.expense;

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
        <Text style={[styles.loadingText, { color: theme.textSecondary }]}>
          Analyzing financial transactions...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Financial Health Score Card */}
        <View style={[styles.scoreCard, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <View style={styles.scoreTop}>
            <View>
              <Text style={[styles.scoreSub, { color: theme.textSecondary }]}>
                LifeMate AI Financial Score
              </Text>
              <Text style={[styles.scoreValue, { color: scoreColor }]}>
                {data.score}
                <Text style={{ fontSize: 16, color: theme.textMuted }}> / 100</Text>
              </Text>
              <Text style={[styles.statusText, { color: scoreColor }]}>Status: {data.status}</Text>
            </View>

            <View style={[styles.scoreIconCircle, { backgroundColor: scoreColor + '18' }]}>
              <Ionicons name="shield-checkmark" size={32} color={scoreColor} />
            </View>
          </View>
          <Text style={[styles.scoreHint, { color: theme.textSecondary }]}>
            Computed using your savings rate, budget discipline, and spending limits.
          </Text>
        </View>

        {/* AI Analyzed Spending Insights */}
        <Text style={[styles.sectionHeading, { color: theme.text }]}>Smart Spending Insights</Text>
        {data.insights.map((ins, index) => {
          const typeColor =
            ins.type === 'success'
              ? COLORS.success
              : ins.type === 'danger'
              ? COLORS.expense
              : ins.type === 'warning'
              ? COLORS.warning
              : COLORS.secondary;

          return (
            <View
              key={index}
              style={[
                styles.insightBox,
                { backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <View style={[styles.insightIconWrap, { backgroundColor: typeColor + '18' }]}>
                <Ionicons name={ins.icon} size={20} color={typeColor} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.insightTitle, { color: theme.text }]}>{ins.title}</Text>
                <Text style={[styles.insightDesc, { color: theme.textSecondary }]}>
                  {ins.description}
                </Text>
              </View>
            </View>
          );
        })}

        {/* Interactive Assistant Section */}
        <Text style={[styles.sectionHeading, { color: theme.text, marginTop: 18 }]}>
          Ask Financial Assistant
        </Text>

        {/* Prompt Chips */}
        <View style={styles.chipsRow}>
          {[
            'Where am I spending the most?',
            'What is my monthly summary?',
            'How are my savings goals?',
            'Am I within my budget?',
          ].map((prompt, idx) => (
            <TouchableOpacity
              key={idx}
              style={[styles.chip, { backgroundColor: theme.card, borderColor: theme.border }]}
              onPress={() => handleSendQuery(prompt)}
            >
              <Ionicons name="chatbubble-ellipses-outline" size={12} color={COLORS.secondary} />
              <Text style={[styles.chipText, { color: theme.text }]}>{prompt}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Chat Log */}
        <View style={[styles.chatBox, { backgroundColor: theme.card, borderColor: theme.border }]}>
          {chatLog.map((msg, i) => {
            const isUser = msg.sender === 'user';
            return (
              <View
                key={i}
                style={[
                  styles.msgRow,
                  { justifyContent: isUser ? 'flex-end' : 'flex-start' },
                ]}
              >
                {!isUser && (
                  <View style={styles.aiAvatarSmall}>
                    <Ionicons name="sparkles" size={14} color="#8B5CF6" />
                  </View>
                )}
                <View
                  style={[
                    styles.msgBubble,
                    {
                      backgroundColor: isUser
                        ? COLORS.secondary
                        : isDark
                        ? '#0F172A'
                        : '#F1F5F9',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.msgText,
                      { color: isUser ? '#FFFFFF' : theme.text },
                    ]}
                  >
                    {msg.text}
                  </Text>
                </View>
              </View>
            );
          })}
          {isAnswering && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginVertical: 6 }}>
              <ActivityIndicator size="small" color={COLORS.secondary} />
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>LifeMate AI thinking...</Text>
            </View>
          )}
        </View>

        {/* Chat Input Field */}
        <View style={[styles.inputRow, { backgroundColor: theme.card, borderColor: theme.border }]}>
          <TextInput
            style={[styles.chatInput, { color: theme.text }]}
            placeholder="Ask about spending, budgets, savings..."
            placeholderTextColor={theme.textMuted}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => handleSendQuery()}
          />
          <TouchableOpacity
            style={[styles.sendBtn, { backgroundColor: COLORS.secondary }]}
            onPress={() => handleSendQuery()}
            disabled={!query.trim() || isAnswering}
          >
            <Ionicons name="send" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
  },
  scroll: {
    padding: 16,
  },
  scoreCard: {
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    marginBottom: 18,
  },
  scoreTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  scoreSub: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  scoreValue: {
    fontSize: 32,
    fontWeight: '800',
    marginTop: 2,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
  },
  scoreIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scoreHint: {
    fontSize: 12,
    lineHeight: 16,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  insightBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  insightIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  insightTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  insightDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chatBox: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    minHeight: 160,
    marginBottom: 12,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 10,
    gap: 8,
  },
  aiAvatarSmall: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#EDE9FE',
    justifyContent: 'center',
    alignItems: 'center',
  },
  msgBubble: {
    maxWidth: '82%',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
  },
  msgText: {
    fontSize: 13,
    lineHeight: 18,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 8,
  },
  chatInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
