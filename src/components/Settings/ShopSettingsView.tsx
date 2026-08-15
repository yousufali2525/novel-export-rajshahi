import React, { useState } from 'react';
import { ShopSettings, Product, Invoice, Expense } from '../../types';
import { 
  Store, 
  Save, 
  Printer, 
  Phone, 
  MapPin, 
  DollarSign, 
  FileText, 
  Download, 
  Upload, 
  RotateCcw, 
  CheckCircle2,
  Sliders,
  ShieldCheck
} from 'lucide-react';
import { INITIAL_PRODUCTS, INITIAL_INVOICES, INITIAL_EXPENSES, DEFAULT_SHOP_SETTINGS } from '../../data/initialData';

interface ShopSettingsViewProps {
  settings: ShopSettings;
  products: Product[];
  invoices: Invoice[];
  expenses: Expense[];
  onSaveSettings: (settings: ShopSettings) => void;
  onRestoreData: (data: { products: Product[]; invoices: Invoice[]; expenses: Expense[]; settings: ShopSettings }) => void;
}

export const ShopSettingsView: React.FC<ShopSettingsViewProps> = ({
  settings,
  products,
  invoices,
  expenses,
  onSaveSettings,
  onRestoreData,
}) => {
  const [formData, setFormData] = useState<ShopSettings>({ ...settings });
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(formData);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);
  };

  // Export Full Backup JSON
  const handleExportBackup = () => {
    const backupData = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      shopSettings: formData,
      products,
      invoices,
      expenses,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `business_pos_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Import Backup JSON
  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.products && parsed.invoices) {
          if (window.confirm('আপনি কি নিশ্চিত যে ব্যাকআপ ফাইল থেকে ডাটা রিস্টোর করতে চান? বর্তমান ডাটা পরিবর্তিত হবে।')) {
            onRestoreData({
              products: parsed.products || [],
              invoices: parsed.invoices || [],
              expenses: parsed.expenses || [],
              settings: parsed.shopSettings || DEFAULT_SHOP_SETTINGS,
            });
            setFormData(parsed.shopSettings || DEFAULT_SHOP_SETTINGS);
            alert('সফলভাবে ডাটা রিস্টোর সম্পন্ন হয়েছে!');
          }
        } else {
          alert('ভুল ফাইল ফরম্যাট! সঠিক ব্যাকআপ JSON ফাইল আপলোড করুন।');
        }
      } catch (err) {
        alert('ফাইলটি পড়া সম্ভব হয়নি। সঠিক JSON ফাইল নির্বাচন করুন।');
      }
    };
    reader.readAsText(file);
  };

  // Reset to Demo Data
  const handleResetToDemo = () => {
    if (window.confirm('আপনি কি টেস্ট/ডেমো ডাটায় রিসেট করতে চান?')) {
      onRestoreData({
        products: INITIAL_PRODUCTS,
        invoices: INITIAL_INVOICES,
        expenses: INITIAL_EXPENSES,
        settings: DEFAULT_SHOP_SETTINGS,
      });
      setFormData(DEFAULT_SHOP_SETTINGS);
      alert('ডেমো ডাটা সফলভাবে লোড হয়েছে!');
    }
  };

  return (
    <div id="settings-view" className="max-w-4xl mx-auto space-y-6">
      
      <form onSubmit={handleSubmit} className="space-y-6">
        
        {/* Shop Info Card */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <div className="w-16 h-16 rounded-full bg-slate-900 border-2 border-amber-400 shadow-md overflow-hidden flex items-center justify-center shrink-0">
              <img 
                src={formData.logoUrl || '/novel_logo.jpg'} 
                alt="Shop Logo" 
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">দোকান ও ব্যবসা পরিচিতি</h3>
              <p className="text-xs text-slate-500">লোগো, নাম ও ঠিকানা কাস্টমারের ক্যাশ মেমো ও প্রিন্ট স্লিপে প্রদর্শিত হবে</p>
              <label className="inline-block mt-1.5 text-xs text-emerald-700 hover:text-emerald-800 font-bold cursor-pointer">
                <span>লোগো পরিবর্তন করুন</span>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        setFormData({ ...formData, logoUrl: ev.target?.result as string });
                      };
                      reader.readAsDataURL(file);
                    }
                  }} 
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            
            {/* Shop Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">দোকান বা প্রতিষ্ঠানের নাম *</label>
              <input
                type="text"
                required
                value={formData.shopName}
                onChange={(e) => setFormData({ ...formData, shopName: e.target.value })}
                placeholder="যেমন: মেসার্স আল-আমিন জেনারেল স্টোর"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Tagline */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">স্লোগান বা ট্যাগলাইন</label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                placeholder="যেমন: সুলভ মূল্যে পাইকারি ও খুচরা বিক্রেতা"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Owner Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">মালিক / প্রোপ্রাইটরের নাম</label>
              <input
                type="text"
                value={formData.ownerName}
                onChange={(e) => setFormData({ ...formData, ownerName: e.target.value })}
                placeholder="যেমন: মো: আল-আমিন"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Primary Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">প্রধান মোবাইল নম্বর *</label>
              <input
                type="text"
                required
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="০১৭১২-৩৪৫৬৭৮"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-bold focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Secondary Phone */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">বিকল্প মোবাইল নম্বর</label>
              <input
                type="text"
                value={formData.secondaryPhone || ''}
                onChange={(e) => setFormData({ ...formData, secondaryPhone: e.target.value })}
                placeholder="০১৮১২-৯৮৭৬৫৪"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Currency Symbol */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">কারেন্সি প্রতীক (Currency Symbol)</label>
              <input
                type="text"
                value={formData.currency}
                onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                placeholder="৳ বা $ বা ₹"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Shop Address */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">দোকানের সম্পূর্ণ ঠিকানা *</label>
              <input
                type="text"
                required
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="যেমন: দোকান নং ১২, মেইন রোড বাজার, সদর, ঢাকা"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* VAT / BIN Number */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">ভ্যাট বা ট্রেড লাইসেন্স নং (ঐচ্ছিক)</label>
              <input
                type="text"
                value={formData.vatNumber || ''}
                onChange={(e) => setFormData({ ...formData, vatNumber: e.target.value })}
                placeholder="BIN-0023948571"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

          </div>
        </div>

        {/* Print Slip Customization Card */}
        <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <div className="p-2 bg-slate-900 text-white rounded-lg">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">ক্যাশ মেমো ও প্রিন্ট স্লিপ সেটিংস</h3>
              <p className="text-xs text-slate-500">প্রিন্ট ফরম্যাট এবং মেমোর শর্তাবলী কাস্টমাইজ করুন</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Format choice */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">ডিফল্ট প্রিন্ট স্টাইল</label>
              <div className="grid grid-cols-2 gap-3">
                <label
                  className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                    formData.slipFormat === 'thermal'
                      ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="slipFormat"
                    value="thermal"
                    checked={formData.slipFormat === 'thermal'}
                    onChange={() => setFormData({ ...formData, slipFormat: 'thermal' })}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">থার্মাল রিসিপ্ট (POS 80mm/58mm)</span>
                    <span className="text-[11px] text-slate-500">ছোট রিসিপ্ট প্রিন্টারের জন্য আদর্শ</span>
                  </div>
                </label>

                <label
                  className={`p-3 rounded-xl border flex items-center gap-3 cursor-pointer transition-all ${
                    formData.slipFormat === 'a4'
                      ? 'border-emerald-600 bg-emerald-50/50 ring-1 ring-emerald-600'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="slipFormat"
                    value="a4"
                    checked={formData.slipFormat === 'a4'}
                    onChange={() => setFormData({ ...formData, slipFormat: 'a4' })}
                    className="text-emerald-600 focus:ring-emerald-500"
                  />
                  <div>
                    <span className="font-bold text-xs text-slate-900 block">স্ট্যান্ডার্ড মেমো (A4 / A5 সাইজ)</span>
                    <span className="text-[11px] text-slate-500">অফিসিয়াল ক্যাশ মেমো ফরম্যাট</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Slip Footer Note */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                স্লিপের নিচের নোট ও রিটার্ন পলিসি
              </label>
              <textarea
                rows={2}
                value={formData.slipFooterNote}
                onChange={(e) => setFormData({ ...formData, slipFooterNote: e.target.value })}
                placeholder="যেমন: বিক্রিত পণ্য ৭ দিনের মধ্যে ক্যাশ মেমো সহ পরিবর্তনযোগ্য..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
              />
            </div>

            {/* Toggle checkboxes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.showInWords}
                  onChange={(e) => setFormData({ ...formData, showInWords: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>কথায় টাকা প্রদর্শন করুন</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.showQrCode}
                  onChange={(e) => setFormData({ ...formData, showQrCode: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>বারকোড বা কিউআর কোড দেখান</span>
              </label>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.showSignature}
                  onChange={(e) => setFormData({ ...formData, showSignature: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                <span>স্বাক্ষর লাইন প্রদর্শন করুন</span>
              </label>
            </div>

          </div>
        </div>

        {/* Save Button */}
        <div className="flex items-center justify-between">
          <div>
            {savedSuccess && (
              <span className="text-xs font-semibold text-emerald-600 flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                সেটিংস সফলভাবে সংরক্ষিত হয়েছে!
              </span>
            )}
          </div>

          <button
            type="submit"
            id="save-settings-btn"
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            সেটিংস সংরক্ষণ করুন
          </button>
        </div>

      </form>

      {/* Backup & Restore Data Card */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-xs border border-slate-200 space-y-4">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
          <div className="p-2 bg-slate-100 text-slate-700 rounded-lg">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base">ডাটা ব্যাকআপ ও রিস্টোর (Data Backup)</h3>
            <p className="text-xs text-slate-500">আপনার সমস্ত পণ্যের তালিকা, হিসাব খাতা ও মেমো কম্পিউটারে সংরক্ষণ করুন</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          
          {/* Download JSON */}
          <button
            type="button"
            onClick={handleExportBackup}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center gap-2 mb-2 text-slate-800 font-semibold text-xs group-hover:text-emerald-700">
              <Download className="w-4 h-4 text-emerald-600" />
              ব্যাকআপ ডাউনলোড করুন
            </div>
            <span className="text-[11px] text-slate-400">JSON ফাইলে সম্পূর্ণ তথ্য সেভ রাখুন</span>
          </button>

          {/* Import JSON */}
          <label className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left flex flex-col justify-between transition-colors cursor-pointer group">
            <input
              type="file"
              accept=".json"
              onChange={handleImportBackup}
              className="hidden"
            />
            <div className="flex items-center gap-2 mb-2 text-slate-800 font-semibold text-xs group-hover:text-emerald-700">
              <Upload className="w-4 h-4 text-blue-600" />
              ব্যাকআপ ফাইল আপলোড
            </div>
            <span className="text-[11px] text-slate-400">পূর্বের সেভ করা ফাইল থেকে রিস্টোর</span>
          </label>

          {/* Reset to Demo */}
          <button
            type="button"
            onClick={handleResetToDemo}
            className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left flex flex-col justify-between transition-colors group"
          >
            <div className="flex items-center gap-2 mb-2 text-slate-800 font-semibold text-xs group-hover:text-rose-600">
              <RotateCcw className="w-4 h-4 text-rose-500" />
              নমুনা (Demo) ডাটা লোড
            </div>
            <span className="text-[11px] text-slate-400">পরীক্ষা করার জন্য নমুনা পণ্য ও হিসাব</span>
          </button>

        </div>
      </div>

    </div>
  );
};
