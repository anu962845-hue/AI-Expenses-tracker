export const COLORS = {
  primary: '#172554', // Navy Blue
  primaryLight: '#1E3A8A',
  primaryLighter: '#2563EB15',
  secondary: '#2563EB', // Royal Blue
  secondaryLight: '#60A5FA',
  accent: '#F59E0B', // Amber
  accentLight: '#FEF3C7',
  success: '#16A34A', // Green
  successLight: '#DCFCE7',
  expense: '#DC2626', // Red
  expenseLight: '#FEE2E2',
  warning: '#EA580C',
  warningLight: '#FFEDD5',
  info: '#0284C7',
  infoLight: '#E0F2FE',
  
  // Neutral Light Theme
  background: '#F8FAFC',
  card: '#FFFFFF',
  cardAlt: '#F1F5F9',
  text: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',

  // Dark Theme
  dark: {
    background: '#0B1120',
    card: '#1E293B',
    cardAlt: '#0F172A',
    text: '#F8FAFC',
    textSecondary: '#94A3B8',
    textMuted: '#64748B',
    border: '#334155',
    borderLight: '#1E293B',
  }
};

export const EXPENSE_CATEGORIES = [
  { id: 'Food', name: 'Food', icon: 'fast-food-outline', color: '#EF4444', bg: '#FEE2E2' },
  { id: 'Shopping', name: 'Shopping', icon: 'cart-outline', color: '#EC4899', bg: '#FCE7F3' },
  { id: 'Travel', name: 'Travel', icon: 'car-outline', color: '#3B82F6', bg: '#DBEAFE' },
  { id: 'Education', name: 'Education', icon: 'school-outline', color: '#8B5CF6', bg: '#EDE9FE' },
  { id: 'Entertainment', name: 'Entertainment', icon: 'film-outline', color: '#F59E0B', bg: '#FEF3C7' },
  { id: 'Bills', name: 'Bills', icon: 'receipt-outline', color: '#10B981', bg: '#D1FAE5' },
  { id: 'Healthcare', name: 'Healthcare', icon: 'medkit-outline', color: '#14B8A6', bg: '#CCFBF1' },
  { id: 'Recharge', name: 'Recharge', icon: 'phone-portrait-outline', color: '#6366F1', bg: '#E0E7FF' },
  { id: 'Personal Care', name: 'Personal Care', icon: 'sparkles-outline', color: '#F43F5E', bg: '#FFE4E6' },
  { id: 'Other', name: 'Other', icon: 'ellipsis-horizontal-circle-outline', color: '#64748B', bg: '#F1F5F9' },
];

export const INCOME_CATEGORIES = [
  { id: 'Salary', name: 'Salary', icon: 'cash-outline', color: '#16A34A', bg: '#DCFCE7' },
  { id: 'Pocket Money', name: 'Pocket Money', icon: 'wallet-outline', color: '#059669', bg: '#D1FAE5' },
  { id: 'Freelancing', name: 'Freelancing', icon: 'laptop-outline', color: '#2563EB', bg: '#DBEAFE' },
  { id: 'Business', name: 'Business', icon: 'briefcase-outline', color: '#7C3AED', bg: '#EDE9FE' },
  { id: 'Gift', name: 'Gift', icon: 'gift-outline', color: '#DB2777', bg: '#FCE7F3' },
  { id: 'Scholarship', name: 'Scholarship', icon: 'ribbon-outline', color: '#D97706', bg: '#FEF3C7' },
  { id: 'Other', name: 'Other', icon: 'add-circle-outline', color: '#475569', bg: '#F1F5F9' },
];

export const PAYMENT_METHODS = [
  { id: 'Cash', name: 'Cash', icon: 'cash-outline' },
  { id: 'UPI', name: 'UPI', icon: 'flash-outline' },
  { id: 'Card', name: 'Card', icon: 'card-outline' },
  { id: 'Bank Transfer', name: 'Net Banking', icon: 'business-outline' },
  { id: 'Other', name: 'Other', icon: 'swap-horizontal-outline' },
];

export const CURRENCIES = [
  { code: 'INR', symbol: '₹', label: 'Indian Rupee (₹)' },
  { code: 'USD', symbol: '$', label: 'US Dollar ($)' },
  { code: 'EUR', symbol: '€', label: 'Euro (€)' },
  { code: 'GBP', symbol: '£', label: 'British Pound (£)' },
];
