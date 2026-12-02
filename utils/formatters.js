/**
 * Formats a numeric value with currency symbol and Indian numbering format when applicable
 */
export const formatCurrency = (amount, currencySymbol = '₹') => {
  if (amount === undefined || amount === null || isNaN(amount)) {
    return `${currencySymbol} 0.00`;
  }
  const numericAmount = Number(amount);
  const isNegative = numericAmount < 0;
  const absAmount = Math.abs(numericAmount);

  // Format with 2 decimal places
  const parts = absAmount.toFixed(2).split('.');
  let integerPart = parts[0];
  const decimalPart = parts[1];

  // Indian currency numbering formatting (last 3 digits, then pairs of 2)
  if (currencySymbol === '₹') {
    let lastThree = integerPart.substring(integerPart.length - 3);
    const otherNumbers = integerPart.substring(0, integerPart.length - 3);
    if (otherNumbers !== '') {
      lastThree = ',' + lastThree;
    }
    const formattedInteger = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + lastThree;
    return `${isNegative ? '-' : ''}${currencySymbol} ${formattedInteger}.${decimalPart}`;
  } else {
    // Standard international formatting
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return `${isNegative ? '-' : ''}${currencySymbol} ${formattedInteger}.${decimalPart}`;
  }
};

/**
 * Format date string into human friendly format: e.g. "Today", "Yesterday", "30 Nov 2026"
 */
export const formatDateFriendly = (dateStr) => {
  if (!dateStr) return '';
  try {
    const today = new Date();
    const [year, month, day] = dateStr.split('-').map(Number);
    const targetDate = new Date(year, month - 1, day);

    const isToday =
      today.getFullYear() === targetDate.getFullYear() &&
      today.getMonth() === targetDate.getMonth() &&
      today.getDate() === targetDate.getDate();

    if (isToday) return 'Today';

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      yesterday.getFullYear() === targetDate.getFullYear() &&
      yesterday.getMonth() === targetDate.getMonth() &&
      yesterday.getDate() === targetDate.getDate();

    if (isYesterday) return 'Yesterday';

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${day} ${months[month - 1]} ${year}`;
  } catch {
    return dateStr;
  }
};

/**
 * Returns current date formatted as YYYY-MM-DD
 */
export const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Returns current time formatted as HH:MM AM/PM
 */
export const getCurrentTimeString = () => {
  const now = new Date();
  let hours = now.getHours();
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // 0 hour is 12
  return `${hours}:${minutes} ${ampm}`;
};

/**
 * Formats month-year string e.g. "November 2026"
 */
export const formatMonthYear = (month, year) => {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  return `${months[month - 1]} ${year}`;
};
