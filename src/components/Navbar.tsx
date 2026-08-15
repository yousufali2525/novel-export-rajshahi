import React from 'react';
import { 
  Receipt, 
  Package, 
  Calculator, 
  Users, 
  TrendingDown, 
  Settings, 
  Store, 
  PlusCircle,
  Printer
} from 'lucide-react';
import { ShopSettings } from '../types';

export type NavTab = 'billing' | 'products' | 'accounting' | 'dues' | 'expenses' | 'settings';

interface NavbarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  shopSettings: ShopSettings;
  todaySalesTotal: number;
  todayDueTotal: number;
  onNewMemo?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  shopSettings,
  todaySalesTotal,
  todayDueTotal,
  onNewMemo,
}) => {
  const navItems = [
    {
      id: 'billing' as NavTab,
      label: 'ক্যাশ মেমো ও বিলিং',
      sub: 'New POS Sale',
      icon: Receipt,
    },
    {
      id: 'products' as NavTab,
      label: 'পণ্য ও মূল্য তালিকা',
      sub: 'Items & Stock',
      icon: Package,
    },
    {
      id: 'accounting' as NavTab,
      label: 'দৈনিক হিসাব খাতা',
      sub: 'Sales & Ledger',
      icon: Calculator,
    },
    {
      id: 'dues' as NavTab,
      label: 'বাকি খাতা',
      sub: 'Due Ledger',
      icon: Users,
    },
    {
      id: 'expenses' as NavTab,
      label: 'দোকান খরচ',
      sub: 'Expenses',
      icon: TrendingDown,
    },
    {
      id: 'settings' as NavTab,
      label: 'দোকান সেটিংস',
      sub: 'Profile & Print',
      icon: Settings,
    },
  ];

  return (
    <header className="no-print bg-white border-b border-slate-200 sticky top-0 z-40 shadow-2xs">
      
      {/* Top Header Strip */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
        
        {/* Shop Name & Logo */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-slate-900 border-2 border-amber-400/80 shadow-md shadow-amber-500/10 overflow-hidden flex items-center justify-center shrink-0">
            <img 
              src={shopSettings.logoUrl || `${import.meta.env.BASE_URL}novel_logo.jpg`} 
              alt="NOVEL Export Logo" 
              className="w-full h-full object-cover"
              onError={(e) => {
                const img = e.currentTarget;
                const fallback = `${import.meta.env.BASE_URL}novel_logo.jpg`;
                if (img.src !== new URL(fallback, window.location.href).href) {
                  img.src = fallback;
                }
              }}
            />
          </div>
          <div>
            <h1 className="font-bold text-slate-900 text-base sm:text-lg leading-tight tracking-tight">
              {shopSettings.shopName}
            </h1>
            <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
              <span>{shopSettings.ownerName}</span>
              <span>•</span>
              <span className="font-mono">{shopSettings.phone}</span>
            </p>
          </div>
        </div>

        {/* Live Daily Quick Stats & New Sale Shortcut */}
        <div className="flex items-center gap-3">
          
          <div className="hidden sm:flex items-center gap-3 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200 text-xs">
            <div>
              <span className="text-slate-500 text-[10px] block">আজকের বিক্রি</span>
              <span className="font-bold font-mono text-emerald-700">
                {shopSettings.currency} {todaySalesTotal.toLocaleString('en-IN')}
              </span>
            </div>
            {todayDueTotal > 0 && (
              <div className="border-l border-slate-200 pl-3">
                <span className="text-slate-500 text-[10px] block">আজকের বাকি</span>
                <span className="font-bold font-mono text-rose-600">
                  {shopSettings.currency} {todayDueTotal.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setActiveTab('billing');
              if (onNewMemo) {
                onNewMemo();
              }
            }}
            className="px-3 sm:px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white shadow-emerald-600/30 transition-all cursor-pointer ring-2 ring-emerald-400/30"
            title="নতুন ক্যাশ মেমো শুরু করুন"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span className="font-bold whitespace-nowrap">নতুন মেমো</span>
          </button>

        </div>
      </div>

      {/* Tabs Navigation Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center gap-1 overflow-x-auto py-1 border-t border-slate-100">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                id={`nav-tab-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap flex items-center gap-2 transition-all cursor-pointer ${
                  isActive
                    ? 'bg-emerald-50 text-emerald-800 border-b-2 border-emerald-600 font-bold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-700' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

    </header>
  );
};
