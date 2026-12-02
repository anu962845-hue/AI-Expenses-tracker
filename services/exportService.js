import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getAllTransactions, getUserProfile } from '../database/db';
import { Platform, Alert } from 'react-native';

export const exportTransactionsToCSV = async () => {
  try {
    const transactions = await getAllTransactions({ sortBy: 'newest' });
    const user = await getUserProfile();
    const currency = user.currency || '₹';

    if (!transactions || transactions.length === 0) {
      Alert.alert('No Data', 'There are no transactions recorded yet to export.');
      return false;
    }

    // Prepare CSV header
    let csv = 'ID,Date,Type,Title,Category,Amount (' + currency + '),Payment Method,Description\n';

    // Append rows
    transactions.forEach((t) => {
      const sanitizedTitle = `"${(t.title || '').replace(/"/g, '""')}"`;
      const sanitizedDesc = `"${(t.description || '').replace(/"/g, '""')}"`;
      csv += `${t.id},${t.date},${t.type.toUpperCase()},${sanitizedTitle},${t.category},${t.amount},${t.paymentMethod || 'Other'},${sanitizedDesc}\n`;
    });

    const fileName = `LifeMateAI_Transactions_${new Date().toISOString().split('T')[0]}.csv`;

    if (Platform.OS === 'web') {
      // In web browser, download using blob URL
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return true;
    }

    const fileUri = `${FileSystem.documentDirectory}${fileName}`;
    await FileSystem.writeAsStringAsync(fileUri, csv, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: 'Export LifeMate AI Transactions',
        UTI: 'public.comma-separated-values-text',
      });
      return true;
    } else {
      Alert.alert('File Saved', `CSV file successfully saved at: ${fileUri}`);
      return true;
    }
  } catch (error) {
    console.error('Export CSV error:', error);
    Alert.alert('Export Failed', 'An error occurred while exporting transactions.');
    return false;
  }
};
