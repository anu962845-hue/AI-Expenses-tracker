import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform, Alert } from 'react-native';
import {
  getAllTransactions,
  getFinancialMetrics,
  getCategoryExpenseBreakdown,
  getAllSplitExpenses,
  getUserProfile
} from '../database/db';
import { formatCurrency } from '../utils/formatters';

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const exportFinancialReportPDF = async () => {
  try {
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const [user, metrics, transactions, categories, splits] = await Promise.all([
      getUserProfile(),
      getFinancialMetrics(month, year),
      getAllTransactions({ sortBy: 'newest' }),
      getCategoryExpenseBreakdown(month, year),
      getAllSplitExpenses(),
    ]);

    const currency = user?.currency || '₹';
    const generatedAt = now.toLocaleString('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const txRowsHtml =
      transactions.length === 0
        ? '<tr><td colspan="6" style="text-align:center;color:#64748B;">No transactions recorded yet.</td></tr>'
        : transactions
            .map((t) => {
              const isInc = t.type === 'income';
              return `
                <tr>
                  <td>${escapeHtml(t.date)}</td>
                  <td><strong>${escapeHtml(t.title)}</strong></td>
                  <td>${escapeHtml(t.category)}</td>
                  <td>${escapeHtml(t.paymentMethod || 'N/A')}</td>
                  <td style="color:${isInc ? '#16A34A' : '#DC2626'};font-weight:700;">
                    ${isInc ? 'INCOME' : 'EXPENSE'}
                  </td>
                  <td style="text-align:right;color:${isInc ? '#16A34A' : '#DC2626'};font-weight:700;">
                    ${isInc ? '+' : '-'}${escapeHtml(formatCurrency(t.amount, currency))}
                  </td>
                </tr>
              `;
            })
            .join('');

    const catRowsHtml =
      categories.length === 0
        ? '<tr><td colspan="3" style="text-align:center;color:#64748B;">No expenses recorded this month.</td></tr>'
        : categories
            .map(
              (c) => `
              <tr>
                <td>${escapeHtml(c.category)}</td>
                <td style="text-align:right;">${escapeHtml(formatCurrency(c.amount, currency))}</td>
                <td style="text-align:right;">${escapeHtml(c.percentage)}%</td>
              </tr>
            `
            )
            .join('');

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>LifeMate AI Financial Statement</title>
          <style>
            body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; padding: 28px; margin: 0; }
            .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #172554; padding-bottom: 14px; margin-bottom: 20px; }
            .brand { font-size: 24px; font-weight: 800; color: #172554; }
            .tagline { font-size: 12px; color: #2563EB; font-weight: 600; margin-top: 2px; }
            .meta { text-align: right; font-size: 12px; color: #475569; }
            .cards { display: flex; gap: 12px; margin-bottom: 24px; }
            .card { flex: 1; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 10px; padding: 12px; }
            .card-label { font-size: 11px; color: #64748B; text-transform: uppercase; font-weight: 700; }
            .card-val { font-size: 18px; font-weight: 800; margin-top: 4px; }
            h2 { font-size: 15px; color: #172554; margin: 20px 0 8px; border-left: 4px solid #2563EB; padding-left: 8px; }
            table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
            th { background: #172554; color: #FFFFFF; text-align: left; padding: 8px 10px; }
            td { border-bottom: 1px solid #E2E8F0; padding: 8px 10px; }
            tr:nth-child(even) td { background: #F8FAFC; }
            .footer { margin-top: 28px; font-size: 11px; color: #94A3B8; text-align: center; border-top: 1px solid #E2E8F0; padding-top: 10px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="brand">LifeMate AI</div>
              <div class="tagline">Manage Money. Build Your Future.</div>
            </div>
            <div class="meta">
              <div><strong>${escapeHtml(user?.name || 'User')}</strong></div>
              <div>${escapeHtml(user?.email || '')}</div>
              <div>Generated: ${escapeHtml(generatedAt)}</div>
            </div>
          </div>

          <div class="cards">
            <div class="card">
              <div class="card-label">Total Net Balance</div>
              <div class="card-val" style="color:#172554;">${escapeHtml(formatCurrency(metrics.totalBalance, currency))}</div>
            </div>
            <div class="card">
              <div class="card-label">Total Income</div>
              <div class="card-val" style="color:#16A34A;">${escapeHtml(formatCurrency(metrics.totalIncome, currency))}</div>
            </div>
            <div class="card">
              <div class="card-label">Total Expenses</div>
              <div class="card-val" style="color:#DC2626;">${escapeHtml(formatCurrency(metrics.totalExpenses, currency))}</div>
            </div>
            <div class="card">
              <div class="card-label">Monthly Savings</div>
              <div class="card-val" style="color:#2563EB;">${escapeHtml(formatCurrency(metrics.monthlySavings, currency))}</div>
            </div>
          </div>

          <h2>This Month Expense Breakdown</h2>
          <table>
            <thead>
              <tr>
                <th>Category</th>
                <th style="text-align:right;">Amount</th>
                <th style="text-align:right;">Share</th>
              </tr>
            </thead>
            <tbody>${catRowsHtml}</tbody>
          </table>

          <h2>Complete Transaction Statement (${transactions.length})</h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Title</th>
                <th>Category</th>
                <th>Method</th>
                <th>Type</th>
                <th style="text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${txRowsHtml}</tbody>
          </table>

          <div class="footer">
            LifeMate AI Financial Statement • Total Split Bills Tracked: ${splits.length}
          </div>
        </body>
      </html>
    `;

    if (Platform.OS === 'web') {
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
        printWindow.focus();
        setTimeout(() => printWindow.print(), 300);
      } else {
        await Print.printAsync({ html });
      }
      return true;
    }

    const { uri } = await Print.printToFileAsync({ html });
    const canShare = await Sharing.isAvailableAsync();
    if (canShare) {
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Export LifeMate AI PDF Statement',
        UTI: 'com.adobe.pdf',
      });
    } else {
      Alert.alert('PDF Saved', `PDF report created at: ${uri}`);
    }
    return true;
  } catch (error) {
    console.error('PDF export error:', error);
    if (Platform.OS === 'web') {
      window.alert('Could not generate PDF report. Please allow popups or try again.');
    } else {
      Alert.alert('PDF Error', 'Failed to generate PDF report.');
    }
    return false;
  }
};
