import React, { useState, useMemo } from 'react';
import { Invoice, ShopSettings, CustomerDueRecord, PaymentMethod } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/formatters';
import { 
  Users, 
  Search, 
  MessageSquare, 
  CreditCard, 
  Printer, 
  AlertCircle, 
  CheckCircle2, 
  Phone, 
  ArrowUpRight,
  Receipt,
  X,
  Share2
} from 'lucide-react';

interface DueLedgerProps {
  invoices: Invoice[];
  shopSettings: ShopSettings;
  onRecordDuePayment: (customerPhone: string, customerName: string, amount: number, paymentMethod: PaymentMethod, note?: string) => void;
}

export const DueLedger: React.FC<DueLedgerProps> = ({
  invoices,
  shopSettings,
  onRecordDuePayment,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  
  // Payment Collection Modal State
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerDueRecord | null>(null);
  const [collectAmount, setCollectAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ক্যাশ (Cash)');
  const [paymentNote, setPaymentNote] = useState('');

  // Voucher modal state after payment
  const [lastPaymentReceipt, setLastPaymentReceipt] = useState<{
    customerName: string;
    customerPhone: string;
    amount: number;
    paymentMethod: string;
    remainingDue: number;
    date: string;
  } | null>(null);

  // Group dues by customer
  const customerDues = useMemo(() => {
    const map = new Map<string, CustomerDueRecord>();

    invoices.forEach((inv) => {
      // Use phone or name as key
      const key = inv.customerPhone?.trim() || inv.customerName.trim();
      if (!key) return;

      const existing = map.get(key) || {
        customerName: inv.customerName,
        customerPhone: inv.customerPhone || 'ফোন নম্বর নেই',
        customerAddress: inv.customerAddress,
        totalInvoiced: 0,
        totalPaid: 0,
        currentDue: 0,
        lastPurchaseDate: inv.date,
        invoicesCount: 0,
        invoiceIds: [],
      };

      existing.totalInvoiced += inv.grandTotal;
      existing.totalPaid += inv.paidAmount;
      existing.currentDue += inv.dueAmount;
      existing.invoicesCount += 1;
      existing.invoiceIds.push(inv.id);
      if (new Date(inv.date) > new Date(existing.lastPurchaseDate)) {
        existing.lastPurchaseDate = inv.date;
      }

      map.set(key, existing);
    });

    // Return only customers with dues, or sorted by due
    return Array.from(map.values()).sort((a, b) => b.currentDue - a.currentDue);
  }, [invoices]);

  // Filtered
  const filteredCustomers = useMemo(() => {
    return customerDues.filter((c) => {
      const match =
        c.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.customerPhone.includes(searchTerm);
      return match;
    });
  }, [customerDues, searchTerm]);

  // Total overall due
  const totalMarketDue = useMemo(() => {
    return customerDues.reduce((sum, c) => sum + c.currentDue, 0);
  }, [customerDues]);

  const activeDueHoldersCount = useMemo(() => {
    return customerDues.filter((c) => c.currentDue > 0).length;
  }, [customerDues]);

  // Handle WhatsApp Reminder
  const handleSendWhatsAppReminder = (c: CustomerDueRecord) => {
    const text = encodeURIComponent(
      `আসসালামু আলাইকুম ${c.customerName} সাহেব,\n` +
      `*${shopSettings.shopName}* থেকে জানানো যাচ্ছে যে, আপনার কাছে মোট বকেয়া রয়েছে: *${formatCurrency(c.currentDue, shopSettings.currency)}*।\n` +
      `সুযোগমতো বকেয়া পরিশোধ করার জন্য অনুরোধ করা হলো।\n` +
      `যোগাযোগ: ${shopSettings.phone}\nধন্যবাদ!`
    );
    const cleanPhone = c.customerPhone.replace(/[^0-9]/g, '');
    const url = cleanPhone ? `https://wa.me/88${cleanPhone}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank');
  };

  // Submit Due Collection
  const handleSubmitCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    const amount = parseFloat(collectAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('সঠিক টাকার পরিমাণ লিখুন');
      return;
    }

    onRecordDuePayment(
      selectedCustomer.customerPhone,
      selectedCustomer.customerName,
      amount,
      paymentMethod,
      paymentNote
    );

    const remaining = Math.max(0, selectedCustomer.currentDue - amount);
    setLastPaymentReceipt({
      customerName: selectedCustomer.customerName,
      customerPhone: selectedCustomer.customerPhone,
      amount,
      paymentMethod,
      remainingDue: remaining,
      date: new Date().toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
    });

    setSelectedCustomer(null);
    setCollectAmount('');
    setPaymentNote('');
  };

  return (
    <div id="due-ledger-view" className="space-y-5">
      
      {/* Top Header Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">মোট পাওনা বাকি (Market Due)</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-rose-600 font-mono block mt-1">
            {formatCurrency(totalMarketDue, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">সব কাস্টমারের নিকট মোট বকেয়া</span>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">বাকি খাতার মোট গ্রাহক</span>
          <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-mono block mt-1">
            {activeDueHoldersCount} জন
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">যাদের কাছে টাকা পাওনা রয়েছে</span>
        </div>

        <div className="bg-emerald-900 text-white p-4 rounded-2xl shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-xs text-emerald-200 font-medium block">বাকি আদায় সুবিধা</span>
            <p className="text-xs text-emerald-100 mt-1 leading-snug">
              ১ ক্লিকে গ্রাহকের হোয়াটসঅ্যাপে তাগাদা মেসেজ পাঠান এবং নগদ জমা নিয়ে রিসিপ্ট দিন।
            </p>
          </div>
          <span className="text-[10px] text-emerald-300 font-mono mt-2">100% সুরক্ষিত খাতা</span>
        </div>

      </div>

      {/* Main Customers Due Table */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 space-y-4">
        
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">গ্রাহক বাকি খাতা (Customer Due Ledger)</h3>
            <p className="text-xs text-slate-500">গ্রাহকভিত্তিক বকেয়া হিসাব, তাগাদা প্রেরণ ও জমা গ্রহণ</p>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="গ্রাহকের নাম বা মোবাইল..."
              className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3.5 font-semibold">গ্রাহকের নাম ও মোবাইল</th>
                <th className="py-3 px-3 font-semibold text-right">মোট ক্রয়</th>
                <th className="py-3 px-3 font-semibold text-right">মোট পরিশোধ</th>
                <th className="py-3 px-3 font-semibold text-right">বর্তমান বাকি (Due)</th>
                <th className="py-3 px-3 font-semibold text-center">সর্বশেষ কেনাকাটা</th>
                <th className="py-3 px-3.5 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    কোনো গ্রাহকের বাকি হিসাব পাওয়া যায়নি।
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <tr key={c.customerPhone + c.customerName} className="hover:bg-slate-50/70 transition-colors">
                    {/* Name & Phone */}
                    <td className="py-3 px-3.5">
                      <div className="font-bold text-slate-900 text-sm">{c.customerName}</div>
                      <div className="text-[11px] font-mono text-slate-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {c.customerPhone}
                      </div>
                      {c.customerAddress && (
                        <div className="text-[10px] text-slate-400 mt-0.5">{c.customerAddress}</div>
                      )}
                    </td>

                    {/* Total Purchases */}
                    <td className="py-3 px-3 text-right font-mono text-slate-700">
                      {formatCurrency(c.totalInvoiced, shopSettings.currency)}
                    </td>

                    {/* Total Paid */}
                    <td className="py-3 px-3 text-right font-mono text-emerald-700 font-medium">
                      {formatCurrency(c.totalPaid, shopSettings.currency)}
                    </td>

                    {/* Current Due */}
                    <td className="py-3 px-3 text-right font-mono">
                      {c.currentDue > 0 ? (
                        <span className="font-bold text-rose-600 text-sm bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          {formatCurrency(c.currentDue, shopSettings.currency)}
                        </span>
                      ) : (
                        <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded text-[11px]">
                          পরিশোধিত
                        </span>
                      )}
                    </td>

                    {/* Last Purchase */}
                    <td className="py-3 px-3 text-center text-slate-500 text-[11px]">
                      {c.lastPurchaseDate} ({c.invoicesCount} টি মেমো)
                    </td>

                    {/* Actions */}
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        
                        {/* Record Payment Button */}
                        {c.currentDue > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomer(c);
                              setCollectAmount(String(c.currentDue));
                            }}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-2xs"
                          >
                            জমা নিন
                          </button>
                        )}

                        {/* Send WhatsApp Reminder */}
                        {c.currentDue > 0 && c.customerPhone && (
                          <button
                            type="button"
                            onClick={() => handleSendWhatsAppReminder(c)}
                            className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                            title="হোয়াটসঅ্যাপে তাগাদা পাঠান"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                            তাগাদা
                          </button>
                        )}

                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Collect Due Payment Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-4">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-slate-900 text-base">বাকি টাকা জমা ভাউচার</h3>
                <p className="text-xs text-slate-500 font-medium">গ্রাহক: {selectedCustomer.customerName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitCollection} className="space-y-3.5 pt-4">
              
              <div className="p-3 bg-rose-50 rounded-xl border border-rose-100 flex items-center justify-between">
                <span className="text-xs text-rose-800 font-medium">বর্তমান মোট বাকি:</span>
                <span className="text-lg font-bold text-rose-700 font-mono">
                  {formatCurrency(selectedCustomer.currentDue, shopSettings.currency)}
                </span>
              </div>

              {/* Amount Input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">জমার পরিমাণ (৳) *</label>
                <input
                  type="number"
                  required
                  min="1"
                  max={selectedCustomer.currentDue}
                  step="any"
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm font-mono font-bold focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                  autoFocus
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">পেমেন্ট মাধ্যম</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                >
                  <option value="ক্যাশ (Cash)">ক্যাশ (Cash)</option>
                  <option value="বিকাশ (bKash)">বিকাশ (bKash)</option>
                  <option value="নগদ (Nagad)">নগদ (Nagad)</option>
                  <option value="রকেট (Rocket)">রকেট (Rocket)</option>
                  <option value="কার্ড (Card)">কার্ড (Card)</option>
                  <option value="ব্যাংক (Bank)">ব্যাংক (Bank)</option>
                </select>
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">মন্তব্য (ঐচ্ছিক)</label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="যেমন: আগস্ট মাসের আংশিক পরিশোধ"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer"
                >
                  জমা নিশ্চিত করুন
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Payment Receipt / Voucher Modal */}
      {lastPaymentReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-4">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-slate-200 text-center space-y-3">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <h3 className="font-bold text-slate-900 text-base">টাকা জমা সফল হয়েছে!</h3>
            
            <div className="p-3 bg-slate-50 rounded-xl text-xs text-left space-y-1.5 border border-slate-200 font-mono">
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">গ্রাহক:</span>
                <span className="font-bold text-slate-900 font-sans">{lastPaymentReceipt.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">জমা পরিমাণ:</span>
                <span className="font-bold text-emerald-700">{formatCurrency(lastPaymentReceipt.amount, shopSettings.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 font-sans">পেমেন্ট মাধ্যম:</span>
                <span className="text-slate-800 font-sans">{lastPaymentReceipt.paymentMethod}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-1">
                <span className="text-slate-500 font-sans">অবশিষ্ট বকেয়া:</span>
                <span className="font-bold text-rose-600">{formatCurrency(lastPaymentReceipt.remainingDue, shopSettings.currency)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLastPaymentReceipt(null)}
                className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-lg transition-colors"
              >
                বন্ধ করুন
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center justify-center gap-1 transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                রিসিপ্ট প্রিন্ট
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
