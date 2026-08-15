import React, { useState, useMemo, useEffect } from 'react';
import { Product, InvoiceItem, Invoice, ShopSettings, PaymentMethod, UnitType } from '../../types';
import { formatCurrency, generateInvoiceNumber, getBengaliDay, formatDate } from '../../utils/formatters';
import { 
  Plus, 
  Minus, 
  Trash2, 
  ShoppingCart, 
  User, 
  Phone, 
  Calendar, 
  Clock, 
  Receipt, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle, 
  RotateCcw, 
  Scissors, 
  Search, 
  FileText, 
  ArrowRight,
  Printer,
  History,
  Tag,
  DollarSign,
  Layers,
  ChevronRight,
  Check,
  Flame,
  Download,
  Wallet
} from 'lucide-react';

interface PosBillingProps {
  products: Product[];
  shopSettings: ShopSettings;
  invoices: Invoice[];
  newMemoTrigger?: number;
  onSaveInvoice: (invoice: Invoice) => void;
  onOpenInvoiceModal: (invoice: Invoice) => void;
  onDeleteInvoice?: (invoiceId: string) => void;
  onUpdateInvoicePayment?: (invoiceId: string, additionalPaid: number, paymentMethod?: PaymentMethod, note?: string) => void;
}

export const PosBilling: React.FC<PosBillingProps> = ({
  products,
  shopSettings,
  invoices,
  newMemoTrigger,
  onSaveInvoice,
  onOpenInvoiceModal,
  onDeleteInvoice,
  onUpdateInvoicePayment,
}) => {
  // View mode: 'billing' or 'history'
  const [activeView, setActiveView] = useState<'billing' | 'history'>('billing');
  const [newMemoNotice, setNewMemoNotice] = useState(false);

  // Live Date, Time & Bengali Day
  const [currentTime, setCurrentTime] = useState<string>('');
  const [currentDate, setCurrentDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [currentDay, setCurrentDay] = useState<string>(() => getBengaliDay(new Date()));

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Direct Product Writing Fields - clean and empty for shopkeeper
  const [directName, setDirectName] = useState('');
  const [directSize, setDirectSize] = useState('');
  const [directColor, setDirectColor] = useState('');
  const [directUnit, setDirectUnit] = useState<UnitType>('পিস');
  const [directQty, setDirectQty] = useState('1');
  const [directPrice, setDirectPrice] = useState('');
  const [nameSuggestionsOpen, setNameSuggestionsOpen] = useState(false);

  // Cart State
  const [cart, setCart] = useState<InvoiceItem[]>([]);

  // Customer Information
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);

  // Discount, Delivery & Payment
  const [discountType, setDiscountType] = useState<'flat' | 'percentage'>('flat');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [deliveryCharge, setDeliveryCharge] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ক্যাশ (Cash)');
  const [invoiceNotes, setInvoiceNotes] = useState('');

  // Handle New Memo Trigger from Top Navbar button
  useEffect(() => {
    if (newMemoTrigger && newMemoTrigger > 0) {
      setActiveView('billing');
      setCart([]);
      setDirectName('');
      setDirectSize('');
      setDirectColor('');
      setDirectUnit('পিস');
      setDirectQty('1');
      setDirectPrice('');
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setDiscountValue(0);
      setDeliveryCharge(0);
      setPaidAmount('');
      setInvoiceNotes('');
      setCreatedSuccessInvoice(null);
      setNewMemoNotice(true);

      const timer = setTimeout(() => {
        setNewMemoNotice(false);
      }, 3000);

      setTimeout(() => {
        const input = document.getElementById('direct-product-name-input');
        if (input) {
          input.focus();
          input.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [newMemoTrigger]);

  // History search and filter
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'today' | 'due'>('all');
  const [createdSuccessInvoice, setCreatedSuccessInvoice] = useState<Invoice | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null);

  // Due Collection (Paid) Modal State
  const [invoiceToCollectDue, setInvoiceToCollectDue] = useState<Invoice | null>(null);
  const [dueCollectAmount, setDueCollectAmount] = useState<string>('');
  const [dueCollectMethod, setDueCollectMethod] = useState<PaymentMethod>('ক্যাশ (Cash)');
  const [dueCollectNote, setDueCollectNote] = useState<string>('বাকি পরিশোধ');
  const [duePaymentSuccessInfo, setDuePaymentSuccessInfo] = useState<{
    invoice: Invoice;
    paidNow: number;
    remainingDue: number;
  } | null>(null);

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
      alert('অনুগ্রহ করে সঠিক জমা টাকার পরিমাণ লিখুন!');
      return;
    }
    if (amount > invoiceToCollectDue.dueAmount) {
      alert(`জমা টাকার পরিমাণ মোট বকেয়া ৳${invoiceToCollectDue.dueAmount} এর বেশি হতে পারে না!`);
      return;
    }

    if (onUpdateInvoicePayment) {
      onUpdateInvoicePayment(invoiceToCollectDue.id, amount, dueCollectMethod, dueCollectNote);
    }

    const updatedInv: Invoice = {
      ...invoiceToCollectDue,
      paidAmount: invoiceToCollectDue.paidAmount + amount,
      dueAmount: Math.max(0, invoiceToCollectDue.dueAmount - amount),
      paymentStatus: invoiceToCollectDue.dueAmount - amount <= 0 ? 'paid' : 'partial',
    };

    setDuePaymentSuccessInfo({
      invoice: updatedInv,
      paidNow: amount,
      remainingDue: Math.max(0, invoiceToCollectDue.dueAmount - amount),
    });

    setInvoiceToCollectDue(null);
  };

  // Customer suggestions from past stored invoices
  const pastCustomers = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; address?: string }>();
    invoices.forEach((inv) => {
      if (inv.customerPhone && !map.has(inv.customerPhone)) {
        map.set(inv.customerPhone, {
          name: inv.customerName,
          phone: inv.customerPhone,
          address: inv.customerAddress,
        });
      }
    });
    return Array.from(map.values());
  }, [invoices]);

  const matchedCustomers = useMemo(() => {
    if (!customerPhone && !customerName) return [];
    return pastCustomers.filter((c) =>
      (customerPhone && c.phone.includes(customerPhone)) ||
      (customerName && c.name.toLowerCase().includes(customerName.toLowerCase()))
    ).slice(0, 4);
  }, [pastCustomers, customerPhone, customerName]);

  // Add User-Written Product to Memo/Cart
  const handleAddDirectItem = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const name = directName.trim();
    const price = parseFloat(directPrice);
    
    if (!name) {
      alert('অনুগ্রহ করে পোশাক বা পণ্যের নাম লিখুন!');
      return;
    }

    if (isNaN(price) || price <= 0) {
      alert('অনুগ্রহ করে পণ্যের বিক্রয় মূল্য (দাম) লিখুন!');
      return;
    }
    
    const qty = parseFloat(directQty) || 1;

    // Check if matching saved product exists
    const matched = products.find((p) => p.name.toLowerCase() === name.toLowerCase());
    const buyingPrice = matched ? matched.buyingPrice : Math.round(price * 0.75);

    const newItem: InvoiceItem = {
      id: `item-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      productId: matched?.id,
      name,
      unit: directUnit,
      size: directSize.trim() || undefined,
      color: directColor.trim() || undefined,
      quantity: qty,
      unitPrice: price,
      buyingPrice,
      discount: 0,
      total: price * qty,
    };

    setCart((prev) => [...prev, newItem]);
    
    // Reset product input fields
    setDirectName('');
    setDirectPrice('');
    setDirectQty('1');
    setDirectSize('');
    setDirectColor('');
    setNameSuggestionsOpen(false);
  };

  // Update Cart Item
  const handleUpdateQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const newQty = Math.max(1, item.quantity + delta);
          return {
            ...item,
            quantity: newQty,
            total: newQty * item.unitPrice - item.discount,
          };
        }
        return item;
      })
    );
  };

  const handleUpdateUnitPrice = (itemId: string, newPrice: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === itemId) {
          const validPrice = Math.max(0, newPrice);
          return {
            ...item,
            unitPrice: validPrice,
            total: item.quantity * validPrice - item.discount,
          };
        }
        return item;
      })
    );
  };

  const handleRemoveFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleClearCart = () => {
    if (cart.length === 0) return;
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setDiscountValue(0);
    setDeliveryCharge(0);
    setPaidAmount('');
    setInvoiceNotes('');
  };

  // Calculations for current cart
  const subTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.total, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    if (discountType === 'percentage') {
      return (subTotal * Math.min(100, Math.max(0, discountValue))) / 100;
    }
    return Math.min(subTotal, Math.max(0, discountValue));
  }, [subTotal, discountType, discountValue]);

  const grandTotal = useMemo(() => {
    const total = Math.max(0, subTotal - discountAmount) + (Number(deliveryCharge) || 0);
    return Math.round(total);
  }, [subTotal, discountAmount, deliveryCharge]);

  const numericPaidAmount = useMemo(() => {
    if (paidAmount === '') return grandTotal; // default to full paid
    return Math.max(0, parseFloat(paidAmount) || 0);
  }, [paidAmount, grandTotal]);

  const dueAmount = useMemo(() => {
    return Math.max(0, grandTotal - numericPaidAmount);
  }, [grandTotal, numericPaidAmount]);

  const changeAmount = useMemo(() => {
    return Math.max(0, numericPaidAmount - grandTotal);
  }, [grandTotal, numericPaidAmount]);

  // Submit and Generate Invoice & Slip (SMART & INSTANT)
  const handleGenerateInvoice = () => {
    let finalItems: InvoiceItem[] = [...cart];

    // If cart is empty but user wrote in direct entry input fields:
    if (finalItems.length === 0) {
      const name = directName.trim();
      const priceVal = parseFloat(directPrice);

      if (!name) {
        alert('অনুগ্রহ করে পোশাক বা পণ্যের নাম লিখুন!');
        return;
      }

      if (isNaN(priceVal) || priceVal <= 0) {
        alert('অনুগ্রহ করে পণ্যের বিক্রয় মূল্য (দাম) লিখুন!');
        return;
      }

      const itemQty = parseFloat(directQty) || 1;

      finalItems.push({
        id: `item-${Date.now()}`,
        name,
        unit: directUnit,
        size: directSize.trim() || undefined,
        color: directColor.trim() || undefined,
        quantity: itemQty,
        unitPrice: priceVal,
        buyingPrice: Math.round(priceVal * 0.75),
        discount: 0,
        total: priceVal * itemQty,
      });
    }

    // Recompute exact totals based on final items
    const calculatedSubTotal = finalItems.reduce((s, i) => s + i.total, 0);
    const calculatedDiscountAmount = discountType === 'percentage'
      ? (calculatedSubTotal * Math.min(100, Math.max(0, discountValue))) / 100
      : Math.min(calculatedSubTotal, Math.max(0, discountValue));
    
    const calculatedGrandTotal = Math.round(Math.max(0, calculatedSubTotal - calculatedDiscountAmount) + (Number(deliveryCharge) || 0));
    
    const calculatedPaidAmount = paidAmount === '' 
      ? calculatedGrandTotal 
      : Math.max(0, parseFloat(paidAmount) || 0);
    
    const calculatedDueAmount = Math.max(0, calculatedGrandTotal - calculatedPaidAmount);

    const now = new Date();
    const formattedTime = now.toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit', hour12: true });
    const formattedDate = currentDate || now.toISOString().split('T')[0];
    const formattedDay = currentDay || getBengaliDay(formattedDate);

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: generateInvoiceNumber(invoices.length + 1),
      date: formattedDate,
      time: formattedTime,
      dayName: formattedDay,
      customerName: customerName.trim() || 'খুচরা ক্রেতা (Cash Customer)',
      customerPhone: customerPhone.trim() || undefined,
      customerAddress: customerAddress.trim() || undefined,
      items: finalItems,
      subTotal: calculatedSubTotal,
      discountType,
      discountValue,
      discountAmount: calculatedDiscountAmount,
      taxPercent: 0,
      taxAmount: 0,
      deliveryCharge: Number(deliveryCharge) || 0,
      grandTotal: calculatedGrandTotal,
      paidAmount: calculatedPaidAmount,
      dueAmount: calculatedDueAmount,
      paymentMethod,
      paymentStatus: calculatedDueAmount === 0 ? 'paid' : calculatedPaidAmount > 0 ? 'partial' : 'due',
      notes: invoiceNotes.trim() || undefined,
      createdAt: now.toISOString(),
    };

    // Store in permanent history
    onSaveInvoice(newInvoice);
    setCreatedSuccessInvoice(newInvoice);
    
    // Open printable slip modal immediately
    onOpenInvoiceModal(newInvoice);

    // Reset current form for next sale
    setCart([]);
    setDirectName('');
    setDirectPrice('');
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setDiscountValue(0);
    setDeliveryCharge(0);
    setPaidAmount('');
    setInvoiceNotes('');
  };

  // Stored Records Filtering & Calculation
  const filteredInvoices = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return invoices.filter((inv) => {
      const matchSearch =
        inv.invoiceNumber.toLowerCase().includes(historySearch.toLowerCase()) ||
        inv.customerName.toLowerCase().includes(historySearch.toLowerCase()) ||
        (inv.customerPhone && inv.customerPhone.includes(historySearch)) ||
        inv.date.includes(historySearch) ||
        (inv.dayName && inv.dayName.includes(historySearch));

      let matchFilter = true;
      if (historyFilter === 'today') {
        matchFilter = inv.date === today;
      } else if (historyFilter === 'due') {
        matchFilter = inv.dueAmount > 0;
      }

      return matchSearch && matchFilter;
    });
  }, [invoices, historySearch, historyFilter]);

  const todaySummary = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todayInvs = invoices.filter((i) => i.date === today);
    const totalSales = todayInvs.reduce((s, i) => s + i.grandTotal, 0);
    const totalPaid = todayInvs.reduce((s, i) => s + i.paidAmount, 0);
    const totalDue = todayInvs.reduce((s, i) => s + i.dueAmount, 0);
    return { count: todayInvs.length, totalSales, totalPaid, totalDue };
  }, [invoices]);

  const allTimeSummary = useMemo(() => {
    const totalSales = invoices.reduce((s, i) => s + i.grandTotal, 0);
    const totalPaid = invoices.reduce((s, i) => s + i.paidAmount, 0);
    const totalDue = invoices.reduce((s, i) => s + i.dueAmount, 0);
    return { count: invoices.length, totalSales, totalPaid, totalDue };
  }, [invoices]);

  return (
    <div id="pos-direct-billing" className="max-w-4xl mx-auto space-y-4">
      
      {/* Top Bar: Live Date, Time, Day & Stored Records Switcher */}
      <div className="bg-white rounded-2xl p-4 shadow-xs border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        
        {/* Left: Live Bengali Day, Date & Time Clock */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="p-2.5 bg-emerald-600 text-white rounded-xl shadow-xs flex items-center justify-center font-bold">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 text-sm">{currentDay}</span>
              <span className="text-slate-300">•</span>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 font-mono">
                {currentDate}
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono font-medium mt-0.5">
              লাইভ সময়: {currentTime || '০৩:৪৫ PM'}
            </p>
          </div>
        </div>

        {/* Right: Toggle Between New Sale / Stored Ledger History */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => setActiveView('billing')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === 'billing'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Receipt className="w-4 h-4" />
            নতুন ক্যাশ মেমো
          </button>

          <button
            type="button"
            id="view-stored-history-btn"
            onClick={() => setActiveView('history')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              activeView === 'history'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
            }`}
          >
            <History className="w-4 h-4" />
            <span>সংরক্ষিত হিসাব খাতা</span>
            <span className="bg-emerald-600 text-white text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold">
              {invoices.length}
            </span>
          </button>
        </div>

      </div>

      {/* Success Notification Banner for latest generated invoice */}
      {createdSuccessInvoice && (
        <div className="bg-emerald-50 border-2 border-emerald-300 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-600 text-white rounded-xl">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h4 className="font-bold text-emerald-950 text-sm">
                ক্যাশ মেমো #{createdSuccessInvoice.invoiceNumber} সফলভাবে তৈরি ও সংরক্ষিত হয়েছে!
              </h4>
              <p className="text-xs text-emerald-700">
                মোট বিল: {formatCurrency(createdSuccessInvoice.grandTotal, shopSettings.currency)} • {createdSuccessInvoice.customerName} ({createdSuccessInvoice.dayName || 'আজ'})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={() => onOpenInvoiceModal(createdSuccessInvoice)}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট ও PDF স্লিপ দেখুন</span>
            </button>
            <button
              type="button"
              onClick={() => setCreatedSuccessInvoice(null)}
              className="p-2 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs cursor-pointer"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* New Cash Memo Reset Alert */}
      {newMemoNotice && (
        <div className="bg-emerald-600 text-white rounded-2xl p-3.5 px-4 flex items-center justify-between shadow-lg shadow-emerald-700/20 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-300 animate-spin" />
            <span className="text-xs sm:text-sm font-bold">
              নতুন ক্যাশ মেমো তৈরির জন্য ফর্ম প্রস্তুত! পণ্যের নাম ও দাম লিখুন।
            </span>
          </div>
          <button 
            type="button" 
            onClick={() => setNewMemoNotice(false)} 
            className="text-white/80 hover:text-white text-xs px-2 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800"
          >
            ✕
          </button>
        </div>
      )}

      {/* VIEW 1: BILLING & DIRECT ITEM ENTRY */}
      {activeView === 'billing' ? (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 space-y-4">
          
          {/* Card Header: Cash Memo Title */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2.5">
              <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">ক্যাশ মেমো কার্ট ও বিলিং</h3>
                <p className="text-xs text-slate-500">
                  {cart.length > 0 ? `${cart.length} টি পোশাক/আইটেম কার্টে যোগ করা হয়েছে` : 'পোশাকের নাম ও দাম লিখে সরাসরি ক্যাশ মেমো তৈরি করুন'}
                </p>
              </div>
            </div>

            {cart.length > 0 && (
              <button
                type="button"
                onClick={handleClearCart}
                className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 font-medium cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                মেমো খালি করুন
              </button>
            )}
          </div>

          {/* Section 1: Customer Information & Date/Day Bar */}
          <div className="p-3.5 bg-slate-50/90 rounded-xl border border-slate-200 space-y-2.5 relative">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-500" />
                ক্রেতার তথ্য (Customer Info)
              </span>
              <span className="text-[11px] text-slate-400">ঐচ্ছিক (মেমোতে থাকবে)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="relative">
                <input
                  type="text"
                  id="customer-name-input"
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setShowCustomerSuggestions(true);
                  }}
                  onFocus={() => setShowCustomerSuggestions(true)}
                  placeholder="ক্রেতার নাম (যেমন: তারেকুল ইসলাম)"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:border-emerald-500 focus:outline-hidden font-medium"
                />
              </div>

              <div className="relative">
                <input
                  type="text"
                  id="customer-phone-input"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    setShowCustomerSuggestions(true);
                  }}
                  onFocus={() => setShowCustomerSuggestions(true)}
                  placeholder="মোবাইল নং (017...)"
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono focus:border-emerald-500 focus:outline-hidden"
                />
              </div>
            </div>

            {/* Date & Day Override selector */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
              <div>
                <label className="text-[10px] text-slate-500 block mb-0.5">বিলের দিন (Day):</label>
                <select
                  value={currentDay}
                  onChange={(e) => setCurrentDay(e.target.value)}
                  className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-semibold text-slate-800 focus:outline-hidden"
                >
                  <option value="শুক্রবার">শুক্রবার (Friday)</option>
                  <option value="শনিবার">শনিবার (Saturday)</option>
                  <option value="রবিবার">রবিবার (Sunday)</option>
                  <option value="সোমবার">সোমবার (Monday)</option>
                  <option value="মঙ্গলবার">মঙ্গলবার (Tuesday)</option>
                  <option value="বুধবার">বুধবার (Wednesday)</option>
                  <option value="বৃহস্পতিবার">বৃহস্পতিবার (Thursday)</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-slate-500 block mb-0.5">তারিখ (Date):</label>
                <input
                  type="date"
                  value={currentDate}
                  onChange={(e) => {
                    setCurrentDate(e.target.value);
                    setCurrentDay(getBengaliDay(e.target.value));
                  }}
                  className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-mono font-medium focus:outline-hidden"
                />
              </div>

              <div>
                <label className="text-[10px] text-slate-500 block mb-0.5">সময় (Time):</label>
                <input
                  type="text"
                  value={currentTime}
                  onChange={(e) => setCurrentTime(e.target.value)}
                  placeholder="০৩:৩৫ PM"
                  className="w-full px-2 py-1.5 bg-white border border-slate-200 rounded-md text-xs font-mono font-medium focus:outline-hidden"
                />
              </div>
            </div>

            {/* Past Customer Autocomplete Popup */}
            {showCustomerSuggestions && matchedCustomers.length > 0 && (
              <div className="absolute left-3 right-3 top-full z-30 mt-1 bg-white rounded-xl shadow-xl border border-slate-200 py-1 divide-y divide-slate-100">
                <div className="px-3 py-1.5 text-[11px] text-slate-400 font-medium flex justify-between items-center">
                  <span>পূর্বের সংরক্ষিত কাস্টমার থেকে বেছে নিন:</span>
                  <button
                    type="button"
                    onClick={() => setShowCustomerSuggestions(false)}
                    className="text-slate-400 hover:text-slate-700 text-xs"
                  >
                    বন্ধ
                  </button>
                </div>
                {matchedCustomers.map((c) => (
                  <button
                    key={c.phone}
                    type="button"
                    onClick={() => {
                      setCustomerName(c.name);
                      setCustomerPhone(c.phone);
                      if (c.address) setCustomerAddress(c.address);
                      setShowCustomerSuggestions(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-slate-50 flex items-center justify-between text-xs transition-colors cursor-pointer"
                  >
                    <span className="font-semibold text-slate-800">{c.name}</span>
                    <span className="text-slate-500 font-mono text-[11px]">{c.phone}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Direct Product / Garment Writing Input Box (Pure Manual Entry) */}
          <div className="p-4 bg-emerald-50/70 rounded-2xl border-2 border-emerald-300 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
              <span className="flex items-center gap-1.5 text-sm">
                <Scissors className="w-4 h-4 text-emerald-700" />
                পোশাক বা পণ্যের নাম ও দাম লিখুন (দোকানদার নিজে লিখবেন)
              </span>
              <span className="text-[11px] bg-emerald-100 text-emerald-900 font-bold px-2.5 py-0.5 rounded-full border border-emerald-300">
                ম্যানুয়াল এন্ট্রি
              </span>
            </div>

            <form onSubmit={handleAddDirectItem} className="space-y-3">
              
              {/* Main Row: Product Name & Selling Price */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                {/* Product Name Input */}
                <div className="sm:col-span-8">
                  <label className="text-xs font-bold text-slate-800 block mb-1">
                    পোশাক বা কাপড়ের নাম: <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    id="direct-product-name-input"
                    value={directName}
                    onChange={(e) => setDirectName(e.target.value)}
                    placeholder="পোশাকের নাম লিখুন (যেমন: শার্ট, জিন্স প্যান্ট, পাঞ্জাবি, শাড়ি, থ্রি-পিস, থান কাপড়)..."
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-300 focus:border-emerald-600 rounded-xl text-sm font-semibold text-slate-900 focus:outline-hidden shadow-2xs placeholder:text-slate-400 placeholder:font-normal"
                  />
                </div>

                {/* Price (৳) */}
                <div className="sm:col-span-4">
                  <label className="text-xs font-bold text-emerald-950 block mb-1">
                    বিক্রয় মূল্য / দর (৳): <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-emerald-700 text-sm">৳</span>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      id="direct-price-input"
                      value={directPrice}
                      onChange={(e) => setDirectPrice(e.target.value)}
                      placeholder="দাম লিখুন (যেমন: 850)"
                      className="w-full pl-8 pr-3 py-2.5 bg-white border-2 border-emerald-500 rounded-xl text-sm font-mono font-bold text-slate-900 focus:border-emerald-700 focus:outline-hidden placeholder:font-normal placeholder:text-xs placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* Optional Row: Quantity, Unit, Size, Color & Add Button */}
              <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end pt-1">
                
                {/* Qty */}
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">পরিমাণ</label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={directQty}
                    onChange={(e) => setDirectQty(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono font-bold text-center focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {/* Unit */}
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">একক</label>
                  <select
                    value={directUnit}
                    onChange={(e) => setDirectUnit(e.target.value as UnitType)}
                    className="w-full px-2 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:border-emerald-500 focus:outline-hidden"
                  >
                    <option value="পিস">পিস (Pcs)</option>
                    <option value="সেট">সেট (Set)</option>
                    <option value="গজ">গজ (Goj)</option>
                    <option value="মিটার">মিটার (Meter)</option>
                    <option value="ডজন">ডজন (Dozen)</option>
                  </select>
                </div>

                {/* Size */}
                <div className="sm:col-span-3">
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">সাইজ (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={directSize}
                    onChange={(e) => setDirectSize(e.target.value)}
                    placeholder="যেমন: ৪০, L, ৩২"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:border-emerald-500 focus:outline-hidden placeholder:text-slate-400"
                  />
                </div>

                {/* Color */}
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">রং (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={directColor}
                    onChange={(e) => setDirectColor(e.target.value)}
                    placeholder="যেমন: সাদা, কালো"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:border-emerald-500 focus:outline-hidden placeholder:text-slate-400"
                  />
                </div>

                {/* Add to Cart Button */}
                <div className="col-span-2 sm:col-span-3">
                  <button
                    type="submit"
                    id="add-item-to-cart-btn"
                    className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm hover:shadow-md cursor-pointer active:scale-95 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    <span>মেমোতে যোগ করুন</span>
                  </button>
                </div>

              </div>

            </form>
          </div>

          {/* Section 3: Cart Items List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span>মেমোতে যুক্ত আইটেম তালিকা ({cart.length} টি)</span>
            </div>

            {cart.length === 0 ? (
              <div className="py-8 text-center border-2 border-dashed border-slate-200 rounded-2xl p-6 bg-slate-50/70 space-y-2">
                <ShoppingCart className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="text-sm text-slate-700 font-bold">মেমোতে এখনো কোনো পোশাক বা পণ্য যোগ করা হয়নি</p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  উপরের বক্সে পোশাকের নাম ও বিক্রয় মূল্য (দাম) লিখে <strong>“মেমোতে যোগ করুন”</strong> বাটনে চাপ দিন।
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                {cart.map((item, idx) => (
                  <div
                    key={item.id}
                    id={`cart-item-${item.id}`}
                    className="p-3 bg-slate-50 hover:bg-slate-100/80 rounded-xl border border-slate-200 flex items-center justify-between gap-3 transition-colors"
                  >
                    {/* Index & Name */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] font-bold font-mono">
                          {idx + 1}
                        </span>
                        <h5 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                          {item.name}
                        </h5>
                      </div>

                      {/* Size & Color details */}
                      <div className="flex items-center gap-1.5 mt-1 ml-7 flex-wrap">
                        {item.size && (
                          <span className="text-[10px] bg-slate-200 text-slate-800 font-bold px-1.5 py-0.5 rounded">
                            সাইজ: {item.size}
                          </span>
                        )}
                        {item.color && (
                          <span className="text-[10px] bg-emerald-100 text-emerald-800 font-medium px-1.5 py-0.5 rounded">
                            রং: {item.color}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400">({item.unit})</span>
                      </div>
                    </div>

                    {/* Editable Unit Price */}
                    <div className="flex items-center gap-1 text-xs text-slate-600">
                      <span className="text-[11px]">দর: ৳</span>
                      <input
                        type="number"
                        value={item.unitPrice}
                        onChange={(e) => handleUpdateUnitPrice(item.id, parseFloat(e.target.value) || 0)}
                        className="w-16 px-1.5 py-1 bg-white border border-slate-200 rounded text-center text-xs font-mono font-bold text-slate-900 focus:outline-hidden focus:border-emerald-500"
                      />
                    </div>

                    {/* Qty Stepper */}
                    <div className="flex items-center bg-white border border-slate-200 rounded-lg shadow-2xs">
                      <button
                        type="button"
                        onClick={() => handleUpdateQty(item.id, -1)}
                        className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-l-lg transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 py-1 text-xs font-bold font-mono text-slate-900 min-w-[28px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleUpdateQty(item.id, 1)}
                        className="p-1.5 hover:bg-slate-100 text-slate-600 rounded-r-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Item Total & Delete */}
                    <div className="text-right min-w-[80px]">
                      <span className="font-bold text-xs sm:text-sm text-slate-900 font-mono block">
                        {formatCurrency(item.total, shopSettings.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveFromCart(item.id)}
                        className="text-[11px] text-rose-500 hover:text-rose-700 transition-colors mt-0.5 cursor-pointer flex items-center justify-end gap-0.5 ml-auto"
                      >
                        <Trash2 className="w-3 h-3" />
                        মুছুন
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 4: Billing Summary, Discounts, Payments & Generate Button */}
          <div className="pt-3 border-t border-slate-200 space-y-3">
            
            {/* Subtotal */}
            <div className="flex justify-between items-center text-sm font-semibold text-slate-700 px-1">
              <span>মোট মূল্য (Subtotal):</span>
              <span className="font-mono font-bold text-slate-900 text-base">
                {formatCurrency(subTotal, shopSettings.currency)}
              </span>
            </div>

            {/* Discount & Delivery / Tailoring Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Discount Box */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-700">ছাড় (Discount)</span>
                  <div className="flex text-xs bg-white border border-slate-200 rounded-md">
                    <button
                      type="button"
                      onClick={() => setDiscountType('flat')}
                      className={`px-2 py-0.5 rounded-l cursor-pointer ${discountType === 'flat' ? 'bg-slate-800 text-white font-bold' : 'text-slate-600'}`}
                    >
                      ৳
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType('percentage')}
                      className={`px-2 py-0.5 rounded-r cursor-pointer ${discountType === 'percentage' ? 'bg-slate-800 text-white font-bold' : 'text-slate-600'}`}
                    >
                      %
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  id="discount-input"
                  value={discountValue || ''}
                  onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold focus:outline-hidden focus:border-emerald-500"
                />
              </div>

              {/* Delivery / Tailoring Box */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span className="text-xs font-semibold text-slate-700 block mb-1.5">ডেলিভারি / টেইলারিং খরচ</span>
                <input
                  type="number"
                  value={deliveryCharge || ''}
                  onChange={(e) => setDeliveryCharge(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold focus:outline-hidden focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Net Grand Total Card */}
            <div className="p-4 bg-emerald-50 rounded-2xl border-2 border-emerald-300 flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-emerald-950 block">সর্বমোট বিল (Net Total)</span>
                {discountAmount > 0 && (
                  <span className="text-xs text-emerald-700">
                    ছাড়: -{formatCurrency(discountAmount, shopSettings.currency)}
                  </span>
                )}
              </div>
              <span className="text-2xl sm:text-3xl font-extrabold font-mono text-emerald-800">
                {formatCurrency(grandTotal, shopSettings.currency)}
              </span>
            </div>

            {/* Paid Amount & Payment Method Row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">জমা প্রদান (Paid Amount)</label>
                <input
                  type="number"
                  id="paid-amount-input"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder={`যেমন: ${grandTotal > 0 ? grandTotal : '1200'}`}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">পেমেন্ট মাধ্যম</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                >
                  <option value="ক্যাশ (Cash)">ক্যাশ (Cash)</option>
                  <option value="বিকাশ (bKash)">বিকাশ (bKash)</option>
                  <option value="নগদ (Nagad)">নগদ (Nagad)</option>
                  <option value="রকেট (Rocket)">রকেট (Rocket)</option>
                  <option value="কার্ড (Card)">কার্ড (Card)</option>
                  <option value="ব্যাংক (Bank)">ব্যাংক (Bank)</option>
                </select>
              </div>
            </div>

            {/* Due or Change alerts */}
            {dueAmount > 0 && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center justify-between text-xs text-rose-700 font-bold">
                <span>⚠️ বাকি থাকবে (Due Amount):</span>
                <span className="font-mono text-sm">{formatCurrency(dueAmount, shopSettings.currency)}</span>
              </div>
            )}

            {changeAmount > 0 && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl flex items-center justify-between text-xs text-blue-700 font-bold">
                <span>ফেরত দিন (Change):</span>
                <span className="font-mono text-sm">{formatCurrency(changeAmount, shopSettings.currency)}</span>
              </div>
            )}

            {/* Action Button: Print Slip & Store Invoice - ALWAYS ACTIVE */}
            <button
              type="button"
              id="generate-invoice-btn"
              onClick={handleGenerateInvoice}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-base sm:text-lg flex items-center justify-center gap-2.5 shadow-lg shadow-emerald-600/25 active:scale-[0.99] transition-all cursor-pointer"
            >
              <Printer className="w-5 h-5 sm:w-6 sm:h-6" />
              <span>ক্যাশ মেমো ও প্রিন্ট স্লিপ তৈরি করুন</span>
            </button>

          </div>

        </div>
      ) : (
        /* VIEW 2: STORED SALES & ACCOUNTS HISTORY LEDGER */
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-4 sm:p-6 space-y-4">
          
          {/* Header & Quick Summary */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                <History className="w-5 h-5 text-emerald-600" />
                সংরক্ষিত বিক্রয় ও হিসাবের খাতা
              </h3>
              <p className="text-xs text-slate-500">
                দোকানের প্রতিটি বিক্রি, কাস্টমার, তারিখ, সময় ও দিন স্বয়ংক্রিয়ভাবে সংরক্ষিত আছে
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveView('billing')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              নতুন মেমো লিখুন
            </button>
          </div>

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-medium block">আজকের মোট বিক্রি</span>
              <span className="text-lg font-bold text-slate-900 font-mono">
                {formatCurrency(todaySummary.totalSales, shopSettings.currency)}
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">{todaySummary.count} টি মেমো</span>
            </div>

            <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200">
              <span className="text-[11px] text-emerald-800 font-medium block">আজকের নগদ আদায়</span>
              <span className="text-lg font-bold text-emerald-700 font-mono">
                {formatCurrency(todaySummary.totalPaid, shopSettings.currency)}
              </span>
              <span className="text-[10px] text-emerald-600 block mt-0.5">ক্যাশ / ডিজিটাল</span>
            </div>

            <div className="p-3 bg-rose-50/70 rounded-xl border border-rose-200">
              <span className="text-[11px] text-rose-800 font-medium block">মোট বকেয়া / বাকি</span>
              <span className="text-lg font-bold text-rose-700 font-mono">
                {formatCurrency(allTimeSummary.totalDue, shopSettings.currency)}
              </span>
              <span className="text-[10px] text-rose-600 block mt-0.5">আদায়যোগ্য বকেয়া</span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-medium block">সর্বমোট সংরক্ষিত মেমো</span>
              <span className="text-lg font-bold text-slate-800 font-mono">
                {allTimeSummary.count} টি
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                মোট: {formatCurrency(allTimeSummary.totalSales, shopSettings.currency)}
              </span>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center justify-between pt-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="মেমো নং, কাস্টমার নাম, মোবাইল বা তারিখ দিয়ে খুঁজুন..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setHistoryFilter('all')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  historyFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                সব ({invoices.length})
              </button>
              <button
                type="button"
                onClick={() => setHistoryFilter('today')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  historyFilter === 'today'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                আজকের ({todaySummary.count})
              </button>
              <button
                type="button"
                onClick={() => setHistoryFilter('due')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-colors cursor-pointer ${
                  historyFilter === 'due'
                    ? 'bg-rose-600 text-white'
                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                }`}
              >
                বাকি মেমো
              </button>
            </div>
          </div>

          {/* Invoices Ledger Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            {filteredInvoices.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <Receipt className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm font-medium">কোনো সংরক্ষিত ক্যাশ মেমো পাওয়া যায়নি</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-2.5 px-3">মেমো নং</th>
                      <th className="py-2.5 px-3">দিন ও তারিখ / সময়</th>
                      <th className="py-2.5 px-3">ক্রেতার নাম ও মোবাইল</th>
                      <th className="py-2.5 px-3">পোশাক / আইটেম</th>
                      <th className="py-2.5 px-3 text-right">মোট বিল</th>
                      <th className="py-2.5 px-3 text-right">পরিশোধ</th>
                      <th className="py-2.5 px-3 text-right">বাকি</th>
                      <th className="py-2.5 px-3 text-center">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredInvoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800">
                          {inv.invoiceNumber}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-900">
                            {inv.dayName ? `${inv.dayName}, ` : ''}{inv.date}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">{inv.time}</div>
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="font-semibold text-slate-800">{inv.customerName}</div>
                          {inv.customerPhone && (
                            <div className="text-[11px] text-slate-500 font-mono">{inv.customerPhone}</div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 max-w-[180px] truncate text-slate-600">
                          {inv.items.map((i) => `${i.name}${i.size ? ` (${i.size})` : ''}`).join(', ')}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          {formatCurrency(inv.grandTotal, shopSettings.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-bold">
                          {formatCurrency(inv.paidAmount, shopSettings.currency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">
                          {inv.dueAmount > 0 ? (
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded text-[11px] font-bold border border-rose-200">
                                {formatCurrency(inv.dueAmount, shopSettings.currency)} বাকি
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenDueModal(inv)}
                                className="px-2 py-0.5 bg-amber-500 hover:bg-amber-600 text-white rounded text-[10px] font-bold flex items-center gap-1 shadow-2xs cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                                title="ক্রেতার বাকি টাকা জমা নিয়ে পেইড করুন"
                              >
                                <Wallet className="w-3 h-3" />
                                বাকি জমা নিন
                              </button>
                            </div>
                          ) : (
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-bold border border-emerald-200 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              পরিশোধিত
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <div className="flex items-center justify-center gap-1.5">
                            {inv.dueAmount > 0 && (
                              <button
                                type="button"
                                onClick={() => handleOpenDueModal(inv)}
                                className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                                title="বাকি টাকা পরিশোধ করুন"
                              >
                                <Wallet className="w-3 h-3" />
                                <span>বাকি জমা (Paid)</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenInvoiceModal(inv)}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                              title="মেমোটি প্রিন্ট করুন অথবা PDF ডাউনলোড করুন"
                            >
                              <Printer className="w-3 h-3" />
                              <span>স্লিপ ও PDF</span>
                            </button>

                            {onDeleteInvoice && (
                              <button
                                type="button"
                                onClick={() => setInvoiceToDelete(inv)}
                                className="p-1.5 hover:bg-rose-50 text-rose-500 hover:text-rose-700 rounded-lg transition-colors cursor-pointer"
                                title="মেমো মুছে ফেলুন"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Due Collection (Baki Porishod / Paid) In-App Modal */}
      {invoiceToCollectDue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-5 max-w-md w-full shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-amber-100 text-amber-700 rounded-xl">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-base">বাকি পরিশোধ / জমা গ্রহণ</h4>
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

            {/* Customer & Invoice Summary Card */}
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-medium">ক্রেতার নাম:</span>
                <span className="font-bold text-slate-900 text-sm">{invoiceToCollectDue.customerName}</span>
              </div>
              {invoiceToCollectDue.customerPhone && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-600 font-medium">মোবাইল নম্বর:</span>
                  <span className="font-mono font-semibold text-slate-800">{invoiceToCollectDue.customerPhone}</span>
                </div>
              )}
              <div className="grid grid-cols-3 gap-2 pt-1 border-t border-amber-200/60 mt-1">
                <div className="text-center bg-white p-1.5 rounded-lg border border-amber-100">
                  <span className="text-[10px] text-slate-500 block">মোট বিল</span>
                  <span className="font-bold font-mono text-slate-900 text-xs">
                    {formatCurrency(invoiceToCollectDue.grandTotal, shopSettings.currency)}
                  </span>
                </div>
                <div className="text-center bg-white p-1.5 rounded-lg border border-amber-100">
                  <span className="text-[10px] text-slate-500 block">পূর্বে পরিশোধিত</span>
                  <span className="font-bold font-mono text-emerald-700 text-xs">
                    {formatCurrency(invoiceToCollectDue.paidAmount, shopSettings.currency)}
                  </span>
                </div>
                <div className="text-center bg-rose-100 p-1.5 rounded-lg border border-rose-200">
                  <span className="text-[10px] text-rose-700 font-bold block">বর্তমান বাকি</span>
                  <span className="font-extrabold font-mono text-rose-700 text-sm">
                    {formatCurrency(invoiceToCollectDue.dueAmount, shopSettings.currency)}
                  </span>
                </div>
              </div>
            </div>

            {/* Collection Form */}
            <form onSubmit={handleConfirmDuePayment} className="space-y-3.5">
              
              {/* 1-Click Full Paid Button */}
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

              {/* Amount Input */}
              <div>
                <label className="text-xs font-bold text-slate-800 block mb-1">
                  জমা টাকার পরিমাণ (৳): <span className="text-rose-500">*</span>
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
                <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                  <span>সর্বোচ্চ বাকি: ৳{invoiceToCollectDue.dueAmount}</span>
                  {parseFloat(dueCollectAmount) > 0 && parseFloat(dueCollectAmount) < invoiceToCollectDue.dueAmount && (
                    <span className="text-amber-700 font-semibold">
                      পরিশোধের পর অবশিষ্ট বাকি থাকবে: ৳{Math.max(0, invoiceToCollectDue.dueAmount - (parseFloat(dueCollectAmount) || 0))}
                    </span>
                  )}
                  {parseFloat(dueCollectAmount) >= invoiceToCollectDue.dueAmount && (
                    <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                      <CheckCircle2 className="w-3 h-3" /> সম্পূর্ণ পরিশোধ হবে (Full Paid)
                    </span>
                  )}
                </div>
              </div>

              {/* Payment Method */}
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

              {/* Optional Note */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">নোট / বিবরণ (ঐচ্ছিক):</label>
                <input
                  type="text"
                  value={dueCollectNote}
                  onChange={(e) => setDueCollectNote(e.target.value)}
                  placeholder="যেমন: দোকানে এসে বাকি টাকা পরিশোধ করে গেছেন"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                />
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setInvoiceToCollectDue(null)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  বাতিল (Cancel)
                </button>
                <button
                  type="submit"
                  id="confirm-due-collection-btn"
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

      {/* Due Payment Success Modal */}
      {duePaymentSuccessInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-emerald-200 space-y-4 animate-in zoom-in-95 duration-150 text-center">
            
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <h4 className="font-bold text-slate-900 text-base">বাকি জমা সফল হয়েছে!</h4>
              <p className="text-xs text-slate-500 mt-1">
                মেমো #{duePaymentSuccessInfo.invoice.invoiceNumber}-এ <strong>{formatCurrency(duePaymentSuccessInfo.paidNow, shopSettings.currency)}</strong> জমা নেওয়া হয়েছে।
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1 text-left border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">ক্রেতার নাম:</span>
                <span className="font-semibold text-slate-800">{duePaymentSuccessInfo.invoice.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">মোট পরিশোধিত:</span>
                <span className="font-bold font-mono text-emerald-700">{formatCurrency(duePaymentSuccessInfo.invoice.paidAmount, shopSettings.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">অবশিষ্ট বাকি:</span>
                <span className="font-bold font-mono text-rose-600">
                  {duePaymentSuccessInfo.remainingDue > 0 
                    ? formatCurrency(duePaymentSuccessInfo.remainingDue, shopSettings.currency) 
                    : 'পরিশোধিত (০.০০)'}
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  onOpenInvoiceModal(duePaymentSuccessInfo.invoice);
                  setDuePaymentSuccessInfo(null);
                }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-600/25 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>হালনাগাদ স্লিপ দেখুন ও প্রিন্ট করুন</span>
              </button>
              <button
                type="button"
                onClick={() => setDuePaymentSuccessInfo(null)}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                ঠিক আছে (Close)
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Delete Invoice In-App Confirmation Modal (100% Reliable in all browsers and iframes) */}
      {invoiceToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-100 text-rose-600 rounded-2xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-base">ক্যাশ মেমো মুছে ফেলতে চান?</h4>
                <p className="text-xs text-slate-500 font-mono mt-0.5">{invoiceToDelete.invoiceNumber}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1.5 border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">ক্রেতার নাম:</span>
                <span className="font-semibold text-slate-900">{invoiceToDelete.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">মোট বিল:</span>
                <span className="font-bold font-mono text-slate-900">{formatCurrency(invoiceToDelete.grandTotal, shopSettings.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">দিন ও তারিখ:</span>
                <span className="font-mono text-slate-700">{invoiceToDelete.dayName ? `${invoiceToDelete.dayName}, ` : ''}{invoiceToDelete.date}</span>
              </div>
            </div>

            <p className="text-xs text-rose-600 font-semibold flex items-center gap-1">
              ⚠️ হিসাব খাতা থেকে এই মেমো স্থায়ীভাবে মুছে যাবে।
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setInvoiceToDelete(null)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                বাতিল (Cancel)
              </button>
              <button
                type="button"
                id="confirm-delete-invoice-btn"
                onClick={() => {
                  if (onDeleteInvoice && invoiceToDelete) {
                    onDeleteInvoice(invoiceToDelete.id);
                  }
                  setInvoiceToDelete(null);
                }}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-md shadow-rose-600/25 active:scale-95 transition-all cursor-pointer"
              >
                হ্যাঁ, মুছে ফেলুন
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
