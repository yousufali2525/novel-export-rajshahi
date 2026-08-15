import React, { useState, useEffect, useMemo } from 'react';
import { Product, Invoice, Expense, ShopSettings, PaymentMethod } from './types';
import { 
  DEFAULT_SHOP_SETTINGS, 
  INITIAL_PRODUCTS, 
  INITIAL_INVOICES, 
  INITIAL_EXPENSES 
} from './data/initialData';
import { Navbar, NavTab } from './components/Navbar';
import { PosBilling } from './components/Billing/PosBilling';
import { InvoiceSlipModal } from './components/Billing/InvoiceSlipModal';
import { ProductManagement } from './components/Products/ProductManagement';
import { AccountingDashboard } from './components/Accounting/AccountingDashboard';
import { DueLedger } from './components/DueLedger/DueLedger';
import { ExpenseTracker } from './components/Expenses/ExpenseTracker';
import { ShopSettingsView } from './components/Settings/ShopSettingsView';

const STORAGE_KEYS = {
  SETTINGS: 'garments_pos_settings_v1',
  PRODUCTS: 'garments_pos_products_v1',
  INVOICES: 'garments_pos_invoices_v1',
  EXPENSES: 'garments_pos_expenses_v1',
};

export default function App() {
  // Load initial states with localStorage persistence
  const [shopSettings, setShopSettings] = useState<ShopSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (saved) {
        const parsed = JSON.parse(saved);
        const updated = {
          ...parsed,
          shopName: 'NOVEL Export Rajshahi',
          ownerName: 'নভেল',
          phone: '01741765729',
          tagline: '',
          secondaryPhone: '',
          vatNumber: '',
          logoUrl: '/novel-export-rajshahi/novel_logo.jpg',
          address: 'City Center Market, 3rd Floor, Shop 325, Rajshahi, Bangladesh',
        };
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(updated));
        return updated;
      }
      return DEFAULT_SHOP_SETTINGS;
    } catch {
      return DEFAULT_SHOP_SETTINGS;
    }
  });

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
      return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
    } catch {
      return INITIAL_PRODUCTS;
    }
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.INVOICES);
      return saved ? JSON.parse(saved) : INITIAL_INVOICES;
    } catch {
      return INITIAL_INVOICES;
    }
  });

  const [expenses, setExpenses] = useState<Expense[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.EXPENSES);
      return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
    } catch {
      return INITIAL_EXPENSES;
    }
  });

  // Active navigation tab
  const [activeTab, setActiveTab] = useState<NavTab>('billing');
  const [newMemoCounter, setNewMemoCounter] = useState(0);

  const handleStartNewMemo = () => {
    setActiveTab('billing');
    setNewMemoCounter((prev) => prev + 1);
  };

  // Active Invoice for Preview/Print Modal
  const [selectedInvoiceForModal, setSelectedInvoiceForModal] = useState<Invoice | null>(null);

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(shopSettings));
    } catch (e) {
      console.error('Failed to save settings to localStorage', e);
    }
  }, [shopSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
    } catch (e) {
      console.error('Failed to save products to localStorage', e);
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
    } catch (e) {
      console.error('Failed to save invoices to localStorage', e);
    }
  }, [invoices]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses));
    } catch (e) {
      console.error('Failed to save expenses to localStorage', e);
    }
  }, [expenses]);

  // Today sales & due calculations for navbar
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  
  const todaySalesTotal = useMemo(() => {
    return invoices
      .filter((inv) => inv.date === todayStr)
      .reduce((sum, inv) => sum + inv.grandTotal, 0);
  }, [invoices, todayStr]);

  const todayDueTotal = useMemo(() => {
    return invoices
      .filter((inv) => inv.date === todayStr)
      .reduce((sum, inv) => sum + inv.dueAmount, 0);
  }, [invoices, todayStr]);

  // Handler: Save New Invoice & Deduct Stock
  const handleSaveInvoice = (newInvoice: Invoice) => {
    setInvoices((prev) => [newInvoice, ...prev]);

    // Automatically deduct inventory stock if product exists and setting enabled
    if (shopSettings.autoDeductStock) {
      setProducts((prevProducts) =>
        prevProducts.map((p) => {
          const soldItem = newInvoice.items.find((item) => item.productId === p.id);
          if (soldItem) {
            const updatedStock = Math.max(0, p.stock - soldItem.quantity);
            return { ...p, stock: updatedStock, updatedAt: new Date().toISOString() };
          }
          return p;
        })
      );
    }
  };

  // Handler: Add / Update / Delete Products
  const handleAddProduct = (newProduct: Product) => {
    setProducts((prev) => [newProduct, ...prev]);
  };

  const handleUpdateProduct = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  };

  const handleDeleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
  };

  // Handler: Invoices Management - Record Due Payment for a Specific Invoice
  const handleMarkInvoicePaid = (
    invoiceId: string, 
    paidAmt: number, 
    paymentMethod?: PaymentMethod, 
    note?: string
  ) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id === invoiceId) {
          const newPaid = Math.min(inv.grandTotal, inv.paidAmount + paidAmt);
          const newDue = Math.max(0, inv.grandTotal - newPaid);
          const paymentNote = note ? note : `বাকি আদায় ৳${paidAmt}`;
          const updatedNotes = (inv.notes ? `${inv.notes} | ` : '') + `${paymentNote} (${paymentMethod || 'ক্যাশ'})`;
          
          return {
            ...inv,
            paidAmount: newPaid,
            dueAmount: newDue,
            paymentStatus: newDue === 0 ? 'paid' : 'partial',
            notes: updatedNotes,
          };
        }
        return inv;
      })
    );
  };

  const handleDeleteInvoice = (invoiceId: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== invoiceId));
  };

  // Handler: Customer Due Collection (From Due Ledger)
  const handleRecordDuePayment = (
    customerPhone: string,
    customerName: string,
    amount: number,
    paymentMethod: PaymentMethod,
    note?: string
  ) => {
    let remainingAmountToApply = amount;

    // Distribute payment across customer's open due invoices from oldest to newest
    setInvoices((prev) => {
      const updated = [...prev];
      // Find invoices for this customer that have dues
      const matching = updated
        .filter((inv) => (customerPhone && inv.customerPhone === customerPhone) || inv.customerName === customerName)
        .filter((inv) => inv.dueAmount > 0)
        .reverse(); // oldest first

      for (const inv of matching) {
        if (remainingAmountToApply <= 0) break;
        const deduct = Math.min(inv.dueAmount, remainingAmountToApply);
        inv.paidAmount += deduct;
        inv.dueAmount -= deduct;
        inv.paymentStatus = inv.dueAmount === 0 ? 'paid' : 'partial';
        if (note) {
          inv.notes = (inv.notes ? `${inv.notes} | ` : '') + `বাকি জমা ৳${deduct} (${paymentMethod})`;
        }
        remainingAmountToApply -= deduct;
      }

      return updated;
    });
  };

  // Handler: Expenses
  const handleAddExpense = (newExpense: Expense) => {
    setExpenses((prev) => [newExpense, ...prev]);
  };

  const handleDeleteExpense = (expenseId: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== expenseId));
  };

  // Handler: Restore Full Data Backup
  const handleRestoreData = (data: {
    products: Product[];
    invoices: Invoice[];
    expenses: Expense[];
    settings: ShopSettings;
  }) => {
    setProducts(data.products);
    setInvoices(data.invoices);
    setExpenses(data.expenses);
    setShopSettings(data.settings);
  };

  return (
    <div id="business-pos-app" className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col">
      
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        shopSettings={shopSettings}
        todaySalesTotal={todaySalesTotal}
        todayDueTotal={todayDueTotal}
        onNewMemo={handleStartNewMemo}
      />

      {/* Main View Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-3 sm:p-6">
        {activeTab === 'billing' && (
          <PosBilling
            products={products}
            shopSettings={shopSettings}
            invoices={invoices}
            newMemoTrigger={newMemoCounter}
            onSaveInvoice={handleSaveInvoice}
            onOpenInvoiceModal={(inv) => setSelectedInvoiceForModal(inv)}
            onDeleteInvoice={handleDeleteInvoice}
            onUpdateInvoicePayment={handleMarkInvoicePaid}
          />
        )}

        {activeTab === 'products' && (
          <ProductManagement
            products={products}
            shopSettings={shopSettings}
            onAddProduct={handleAddProduct}
            onUpdateProduct={handleUpdateProduct}
            onDeleteProduct={handleDeleteProduct}
          />
        )}

        {activeTab === 'accounting' && (
          <AccountingDashboard
            invoices={invoices}
            expenses={expenses}
            shopSettings={shopSettings}
            onOpenInvoiceModal={(inv) => setSelectedInvoiceForModal(inv)}
            onMarkInvoicePaid={handleMarkInvoicePaid}
            onDeleteInvoice={handleDeleteInvoice}
          />
        )}

        {activeTab === 'dues' && (
          <DueLedger
            invoices={invoices}
            shopSettings={shopSettings}
            onRecordDuePayment={handleRecordDuePayment}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpenseTracker
            expenses={expenses}
            shopSettings={shopSettings}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
          />
        )}

        {activeTab === 'settings' && (
          <ShopSettingsView
            settings={shopSettings}
            products={products}
            invoices={invoices}
            expenses={expenses}
            onSaveSettings={(newSettings) => setShopSettings(newSettings)}
            onRestoreData={handleRestoreData}
          />
        )}
      </main>

      {/* Print Slip / Cash Memo Modal */}
      {selectedInvoiceForModal && (
        <InvoiceSlipModal
          invoice={selectedInvoiceForModal}
          shopSettings={shopSettings}
          onClose={() => setSelectedInvoiceForModal(null)}
        />
      )}

    </div>
  );
}