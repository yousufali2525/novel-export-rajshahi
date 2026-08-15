import React, { useState, useMemo } from 'react';
import { Invoice, Expense, ShopSettings, PaymentMethod } from '../../types';
import { formatCurrency, formatDateTime, formatDate } from '../../utils/formatters';
import { 
  TrendingUp, 
  Wallet, 
  CreditCard, 
  ArrowDownRight, 
  Receipt, 
  Printer, 
  Eye, 
  Search, 
  Calendar, 
  DollarSign, 
  CheckCircle2, 
  Clock, 
  Trash2,
  Filter,
  Check
} from 'lucide-react';

interface AccountingDashboardProps {
  invoices: Invoice[];
  expenses: Expense[];
  shopSettings: ShopSettings;
  onOpenInvoiceModal: (invoice: Invoice) => void;
  onMarkInvoicePaid: (invoiceId: string, paidAmt: number, paymentMethod?: PaymentMethod, note?: string) => void;
  onDeleteInvoice: (invoiceId: string) => void;
}

export const AccountingDashboard: React.FC<AccountingDashboardProps> = ({
  invoices,
  expenses,
  shopSettings,
  onOpenInvoiceModal,
  onMarkInvoicePaid,
  onDeleteInvoice,
}) => {
  const [timeRange, setTimeRange] = useState<'today' | 'yesterday' | 'week' | 'month' | 'all'>('today');
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'partial' | 'due'>('all');

  // Due Collection Modal
  const [invoiceToCollectDue, setInvoiceToCollectDue] = useState<Invoice | null>(null);
  const [dueCollectAmount, setDueCollectAmount] = useState<string>('');
  const [dueCollectMethod, setDueCollectMethod] = useState<PaymentMethod>('ক্যাশ (Cash)');
  const [dueCollectNote, setDueCollectNote] = useState<string>('বাকি পরিশোধ');
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  const handleOpenDueModal = (inv: Invoice) => {
    setInvoiceToCollectDue(inv);
    setDueCollectAmount(inv.dueAmount.toString());
    setDueCollectMethod('ক্যাশ (Cash)');
    setDueCollectNote('বাকি পরিশোধ');
  };

  const handleConfirmDuePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceToCollectDue) return;
    const amount = parseFloat(dueCollectAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('সঠিক টাকার পরিমাণ লিখুন!');
      return;
    }
    if (amount > invoiceToCollectDue.dueAmount) {
      alert(`সর্বোচ্চ বকেয়া ৳${invoiceToCollectDue.dueAmount} এর বেশি নেওয়া যাবে না!`);
      return;
    }

    onMarkInvoicePaid(invoiceToCollectDue.id, amount, dueCollectMethod, dueCollectNote);
    setInvoiceToCollectDue(null);
  };

  // Dates helpers
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const yesterdayStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().split('T')[0];
  }, []);

  // Filtered Invoices by Time Range
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      // Date filter
      let matchDate = true;
      if (timeRange === 'today') {
        matchDate = inv.date === todayStr;
      } else if (timeRange === 'yesterday') {
        matchDate = inv.date === yesterdayStr;
      } else if (timeRange === 'week') {
        const invTime = new Date(inv.date).getTime();
        const sevenDaysAgo = Date.now() - 7 * 86400000;
        matchDate = invTime >= sevenDaysAgo;
      } else if (timeRange === 'month') {
        const invDate = new Date(inv.date);
        const now = new Date();
        matchDate = invDate.getMonth() === now.getMonth() && invDate.getFullYear() === now.getFullYear();
      }

      // Search
      const matchSearch =
        inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        inv.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (inv.customerPhone && inv.customerPhone.includes(searchTerm));

      // Payment status filter
      const matchPayment = paymentFilter === 'all' || inv.paymentStatus === paymentFilter;

      return matchDate && matchSearch && matchPayment;
    });
  }, [invoices, timeRange, todayStr, yesterdayStr, searchTerm, paymentFilter]);

  // Filtered Expenses by Time Range
  const filteredExpenses = useMemo(() => {
    return expenses.filter((exp) => {
      if (timeRange === 'today') return exp.date === todayStr;
      if (timeRange === 'yesterday') return exp.date === yesterdayStr;
      if (timeRange === 'week') {
        const expTime = new Date(exp.date).getTime();
        return expTime >= Date.now() - 7 * 86400000;
      }
      if (timeRange === 'month') {
        const expDate = new Date(exp.date);
        const now = new Date();
        return expDate.getMonth() === now.getMonth() && expDate.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [expenses, timeRange, todayStr, yesterdayStr]);

  // Key Financial Metrics Calculation
  const metrics = useMemo(() => {
    const totalSales = filteredInvoices.reduce((sum, inv) => sum + inv.grandTotal, 0);
    const totalCashCollected = filteredInvoices.reduce((sum, inv) => sum + inv.paidAmount, 0);
    const totalDue = filteredInvoices.reduce((sum, inv) => sum + inv.dueAmount, 0);
    const totalExpense = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);

    // Calculate cost of goods sold (COGS) to calculate real gross profit
    const totalCostOfGoods = filteredInvoices.reduce((sum, inv) => {
      const invCost = inv.items.reduce((iSum, item) => iSum + (item.buyingPrice || 0) * item.quantity, 0);
      return sum + invCost;
    }, 0);

    const grossProfit = totalSales - totalCostOfGoods;
    const netProfit = grossProfit - totalExpense;

    return {
      totalSales,
      totalCashCollected,
      totalDue,
      totalExpense,
      totalCostOfGoods,
      grossProfit,
      netProfit,
      invoiceCount: filteredInvoices.length,
    };
  }, [filteredInvoices, filteredExpenses]);

  return (
    <div id="accounting-dashboard-view" className="space-y-5">
      
      {/* Time Range Selector Bar */}
      <div className="bg-white p-3 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-slate-900 text-white rounded-lg">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">দৈনিক ও সামগ্রিক হিসাব-নিকাশ (Accounting Ledger)</h3>
            <p className="text-xs text-slate-500">বিক্রি, নগদ জমা, বাকি টাকা, দোকান খরচ এবং নিট লাভের হিসাব</p>
          </div>
        </div>

        {/* Range Buttons */}
        <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1 text-xs">
          <button
            type="button"
            onClick={() => setTimeRange('today')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              timeRange === 'today' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            আজকের হিসাব
          </button>
          <button
            type="button"
            onClick={() => setTimeRange('yesterday')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              timeRange === 'yesterday' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            গতকাল
          </button>
          <button
            type="button"
            onClick={() => setTimeRange('week')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              timeRange === 'week' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            গত ৭ দিন
          </button>
          <button
            type="button"
            onClick={() => setTimeRange('month')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              timeRange === 'month' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            চলতি মাস
          </button>
          <button
            type="button"
            onClick={() => setTimeRange('all')}
            className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
              timeRange === 'all' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            সর্বমোট
          </button>
        </div>
      </div>

      {/* Financial Summary KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
        
        {/* Total Sales */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">মোট বিক্রি (Total Sales)</span>
          <span className="text-xl sm:text-2xl font-bold text-slate-900 font-mono block mt-1">
            {formatCurrency(metrics.totalSales, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">মোট {metrics.invoiceCount} টি ক্যাশ মেমো</span>
        </div>

        {/* Cash Collected */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">নগদ জমা (Cash In)</span>
          <span className="text-xl sm:text-2xl font-bold text-emerald-700 font-mono block mt-1">
            {formatCurrency(metrics.totalCashCollected, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-emerald-600 block mt-1 font-medium">হাতে প্রাপ্ত নগদ ও ডিজিটাল</span>
        </div>

        {/* Total Due */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">মোট বাকি (Due/Receivable)</span>
          <span className="text-xl sm:text-2xl font-bold text-rose-600 font-mono block mt-1">
            {formatCurrency(metrics.totalDue, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-rose-500 block mt-1 font-medium">কাস্টমারদের কাছে পাওনা</span>
        </div>

        {/* Total Expenses */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">দোকান খরচ (Expenses)</span>
          <span className="text-xl sm:text-2xl font-bold text-amber-700 font-mono block mt-1">
            {formatCurrency(metrics.totalExpense, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-slate-500 block mt-1">ভাড়া, বিদ্যুৎ, চা ও অন্যান্য</span>
        </div>

        {/* Net Profit */}
        <div className="col-span-2 md:col-span-1 bg-emerald-900 text-white p-4 rounded-xl shadow-xs">
          <span className="text-xs text-emerald-200 font-medium block">আনুমানিক নিট লাভ (Net Profit)</span>
          <span className="text-xl sm:text-2xl font-bold text-white font-mono block mt-1">
            {formatCurrency(metrics.netProfit, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-emerald-300 block mt-1">বিক্রি - ক্রয়মূল্য - খরচ</span>
        </div>

      </div>

      {/* Sales Invoices List & Slip Management */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 space-y-4">
        
        {/* Table Header & Search */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div>
            <h4 className="font-bold text-slate-900 text-base">বিক্রয় ও ক্যাশ মেমো ইতিহাস</h4>
            <p className="text-xs text-slate-500">যেকোনো মেমো স্লিপ পুনরায় দেখতে ও প্রিন্ট করতে ক্লিক করুন</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="মেমো নং বা ক্রেতার নাম..."
                className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Payment Filter */}
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as any)}
              className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
            >
              <option value="all">সকল অবস্থা</option>
              <option value="paid">পরিশোধিত (Paid)</option>
              <option value="partial">আংশিক জমা (Partial)</option>
              <option value="due">সম্পূর্ণ বাকি (Due)</option>
            </select>
          </div>
        </div>

        {/* Invoice Records Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3.5 font-semibold">মেমো নং ও তারিখ</th>
                <th className="py-3 px-3 font-semibold">ক্রেতার তথ্য</th>
                <th className="py-3 px-3 font-semibold">আইটেমসমূহ</th>
                <th className="py-3 px-3 font-semibold text-right">মোট বিল</th>
                <th className="py-3 px-3 font-semibold text-right">জমা প্রদান</th>
                <th className="py-3 px-3 font-semibold text-right">বাকি</th>
                <th className="py-3 px-3 font-semibold text-center">পেমেন্ট মাধ্যম</th>
                <th className="py-3 px-3.5 font-semibold text-right">স্লিপ অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                    কোনো বিক্রয় রেকর্ড খুঁজে পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Memo & Date */}
                    <td className="py-3 px-3.5">
                      <span className="font-mono font-bold text-slate-900 block text-xs">{inv.invoiceNumber}</span>
                      <span className="text-[11px] text-slate-500">{inv.date} ({inv.time})</span>
                    </td>

                    {/* Customer */}
                    <td className="py-3 px-3">
                      <span className="font-semibold text-slate-900 block">{inv.customerName}</span>
                      {inv.customerPhone && (
                        <span className="text-[11px] font-mono text-slate-500">{inv.customerPhone}</span>
                      )}
                    </td>

                    {/* Items */}
                    <td className="py-3 px-3 max-w-[200px]">
                      <span className="text-slate-700 truncate block text-[11px]">
                        {inv.items.map((i) => `${i.name} (${i.quantity}${i.unit})`).join(', ')}
                      </span>
                      <span className="text-[10px] text-slate-400">{inv.items.length} টি আইটেম</span>
                    </td>

                    {/* Grand Total */}
                    <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 text-sm">
                      {formatCurrency(inv.grandTotal, shopSettings.currency)}
                    </td>

                    {/* Paid */}
                    <td className="py-3 px-3 text-right font-mono font-semibold text-emerald-700">
                      {formatCurrency(inv.paidAmount, shopSettings.currency)}
                    </td>

                    {/* Due */}
                    <td className="py-3 px-3 text-right font-mono">
                      {inv.dueAmount > 0 ? (
                        <span className="text-rose-600 font-bold bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                          {formatCurrency(inv.dueAmount, shopSettings.currency)}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">০.০০</span>
                      )}
                    </td>

                    {/* Method */}
                    <td className="py-3 px-3 text-center">
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap">
                        {inv.paymentMethod}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* Print / View Slip Button */}
                        <button
                          type="button"
                          onClick={() => onOpenInvoiceModal(inv)}
                          className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                          title="ক্যাশ মেমো প্রিন্ট করুন"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          প্রিন্ট স্লিপ
                        </button>

                        {/* If has due, allow collecting */}
                        {inv.dueAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => handleOpenDueModal(inv)}
                            className="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-bold transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                            title="বাকি টাকা আদায় ও পেইড করুন"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            বাকি জমা
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setInvoiceToDelete(inv)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                          title="মেমো মুছে ফেলুন"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Due Collection In-App Modal */}
      {invoiceToCollectDue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">বাকি টাকা আদায় ও পেইড করুন</h4>
                  <p className="text-xs text-slate-500 font-mono">মেমো #{invoiceToCollectDue.invoiceNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceToCollectDue(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-medium">ক্রেতার নাম:</span>
                <span className="font-bold text-slate-900">{invoiceToCollectDue.customerName}</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-amber-200/60 mt-1">
                <div className="text-center bg-white p-1.5 rounded-lg border border-amber-100">
                  <span className="text-[10px] text-slate-500 block">মোট বিল</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">
                    {formatCurrency(invoiceToCollectDue.grandTotal, shopSettings.currency)}
                  </span>
                </div>
                <div className="text-center bg-white p-1.5 rounded-lg border border-amber-100">
                  <span className="text-[10px] text-slate-500 block">পরিশোধিত</span>
                  <span className="font-bold font-mono text-emerald-700 text-xs">
                    {formatCurrency(invoiceToCollectDue.paidAmount, shopSettings.currency)}
                  </span>
                </div>
                <div className="text-center bg-rose-100 p-1.5 rounded-lg border border-rose-200">
                  <span className="text-[10px] text-rose-700 font-bold block">বকেয়া বাকি</span>
                  <span className="font-extrabold font-mono text-rose-700 text-sm">
                    {formatCurrency(invoiceToCollectDue.dueAmount, shopSettings.currency)}
                  </span>
                </div>
              </div>
            </div>

            <form onSubmit={handleConfirmDuePayment} className="space-y-3.5">
              <div className="flex items-center justify-between bg-emerald-50 p-2.5 rounded-xl border border-emerald-200">
                <span className="text-xs font-semibold text-emerald-900">১-ক্লিকে পুরো বাকি পরিশোধ:</span>
                <button
                  type="button"
                  onClick={() => setDueCollectAmount(invoiceToCollectDue.dueAmount.toString())}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-2xs cursor-pointer transition-all active:scale-95"
                >
                  পুরো বাকি ৳{invoiceToCollectDue.dueAmount} Paid
                </button>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  জমা টাকার পরিমাণ (৳):
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-600 text-sm">৳</span>
                  <input
                    type="number"
                    min="1"
                    max={invoiceToCollectDue.dueAmount}
                    step="any"
                    value={dueCollectAmount}
                    onChange={(e) => setDueCollectAmount(e.target.value)}
                    placeholder="টাকার পরিমাণ লিখুন..."
                    required
                    className="w-full pl-8 pr-3 py-2.5 bg-slate-50 border-2 border-emerald-500 rounded-xl text-base font-mono font-bold text-slate-900 focus:bg-white focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">পেমেন্ট মাধ্যম:</label>
                <select
                  value={dueCollectMethod}
                  onChange={(e) => setDueCollectMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                >
                  <option value="ক্যাশ (Cash)">ক্যাশ (Cash)</option>
                  <option value="বিকাশ (bKash)">বিকাশ (bKash)</option>
                  <option value="নগদ (Nagad)">নগদ (Nagad)</option>
                  <option value="রকেট (Rocket)">রকেট (Rocket)</option>
                  <option value="কার্ড (Card)">কার্ড (Card)</option>
                  <option value="ব্যাংক (Bank)">ব্যাংক (Bank)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setInvoiceToCollectDue(null)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/25 flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>জমা নিশ্চিত করুন (Paid)</span>
                </button>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* Delete Invoice Confirmation Modal */}
      {invoiceToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-100 text-rose-600 rounded-2xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-base">মেমোটি মুছে ফেলতে চান?</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{invoiceToDelete.invoiceNumber}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1.5 border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">ক্রেতার নাম:</span>
                <span className="font-semibold text-slate-800">{invoiceToDelete.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">মোট বিল:</span>
                <span className="font-bold font-mono text-slate-900">{formatCurrency(invoiceToDelete.grandTotal, shopSettings.currency)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setInvoiceToDelete(null)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteInvoice(invoiceToDelete.id);
                  setInvoiceToDelete(null);
                }}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-600/25 active:scale-95 transition-all cursor-pointer"
              >
                হ্যাঁ, মুছুন
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
