import React, { useState, useMemo } from 'react';
import { Product, ShopSettings, UnitType } from '../../types';
import { formatCurrency, formatNumber } from '../../utils/formatters';
import { DEFAULT_CATEGORIES } from '../../data/initialData';
import { 
  Package, 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  TrendingUp, 
  AlertTriangle, 
  Check, 
  X, 
  ArrowUpDown,
  Layers,
  Sparkles,
  Barcode,
  Tag,
  Scissors
} from 'lucide-react';

interface ProductManagementProps {
  products: Product[];
  shopSettings: ShopSettings;
  onAddProduct: (product: Product) => void;
  onUpdateProduct: (product: Product) => void;
  onDeleteProduct: (productId: string) => void;
}

const QUICK_SIZES = [
  '৩৮ (M)', '৪০ (L)', '৪২ (XL)', '৪৪ (XXL)',
  '২৮', '৩০', '৩২', '৩৪', '৩৬',
  'M', 'L', 'XL', 'XXL', 'ফ্রি সাইজ', '১২ হাত'
];

const QUICK_COLORS = [
  'সাদা', 'কালো', 'নেভি ব্লু', 'মেরুন', 'অফ-হোয়াইট', 'রয়্যাল ব্লু', 'জলপাই', 'রানী গোলাপি', 'ছাই / অ্যাশ'
];

const QUICK_FABRICS = [
  '১০০% সুতি কটন', 'লিনেন', 'সিল্ক / কাতান', 'জর্জেট', 'ডেনিম', 'জ্যাকার্ড', 'পশমিনা', 'রেয়ন'
];

export const ProductManagement: React.FC<ProductManagementProps> = ({
  products,
  shopSettings,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'low' | 'out'>('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [formSku, setFormSku] = useState('');
  const [formUnit, setFormUnit] = useState<UnitType>('পিস');
  const [formSize, setFormSize] = useState('');
  const [formColor, setFormColor] = useState('');
  const [formFabric, setFormFabric] = useState('');
  const [formBuyingPrice, setFormBuyingPrice] = useState('');
  const [formSellingPrice, setFormSellingPrice] = useState('');
  const [formStock, setFormStock] = useState('15');
  const [formMinStock, setFormMinStock] = useState('4');
  const [formBarcode, setFormBarcode] = useState('');
  const [formNotes, setFormNotes] = useState('');

  // Categories list
  const allCategories = useMemo(() => {
    const existingCats = products.map((p) => p.category);
    return Array.from(new Set([...DEFAULT_CATEGORIES, ...existingCats]));
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.size && p.size.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.color && p.color.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.fabric && p.fabric.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.sku && p.sku.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.barcode && p.barcode.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchCategory = selectedCategory === 'all' || p.category === selectedCategory;

      let matchStock = true;
      if (stockFilter === 'low') {
        matchStock = p.stock <= p.minStockAlert && p.stock > 0;
      } else if (stockFilter === 'out') {
        matchStock = p.stock <= 0;
      }

      return matchSearch && matchCategory && matchStock;
    });
  }, [products, searchTerm, selectedCategory, stockFilter]);

  // Overall Inventory Stats
  const inventoryStats = useMemo(() => {
    const totalItems = products.length;
    const totalStockQty = products.reduce((sum, p) => sum + p.stock, 0);
    const totalStockValue = products.reduce((sum, p) => sum + p.stock * p.sellingPrice, 0);
    const totalInvestment = products.reduce((sum, p) => sum + p.stock * p.buyingPrice, 0);
    const lowStockCount = products.filter((p) => p.stock <= p.minStockAlert).length;

    return {
      totalItems,
      totalStockQty,
      totalStockValue,
      totalInvestment,
      potentialProfit: totalStockValue - totalInvestment,
      lowStockCount,
    };
  }, [products]);

  // Open Modal for Add
  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCategory(DEFAULT_CATEGORIES[0]);
    setFormSku(`CLOTH-${Math.floor(1000 + Math.random() * 9000)}`);
    setFormUnit('পিস');
    setFormSize('৪০ (L)');
    setFormColor('');
    setFormFabric('');
    setFormBuyingPrice('');
    setFormSellingPrice('');
    setFormStock('15');
    setFormMinStock('4');
    setFormBarcode('');
    setFormNotes('');
    setIsModalOpen(true);
  };

  // Open Modal for Edit
  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormCategory(product.category);
    setFormSku(product.sku || '');
    setFormUnit(product.unit);
    setFormSize(product.size || '');
    setFormColor(product.color || '');
    setFormFabric(product.fabric || '');
    setFormBuyingPrice(String(product.buyingPrice));
    setFormSellingPrice(String(product.sellingPrice));
    setFormStock(String(product.stock));
    setFormMinStock(String(product.minStockAlert));
    setFormBarcode(product.barcode || '');
    setFormNotes(product.notes || '');
    setIsModalOpen(true);
  };

  // Handle Form Submit
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    const buyingPrice = parseFloat(formBuyingPrice) || 0;
    const sellingPrice = parseFloat(formSellingPrice) || 0;
    const stock = parseFloat(formStock) || 0;
    const minStock = parseFloat(formMinStock) || 0;

    if (editingProduct) {
      const updated: Product = {
        ...editingProduct,
        name: formName.trim(),
        category: formCategory,
        sku: formSku.trim() || undefined,
        unit: formUnit,
        size: formSize.trim() || undefined,
        color: formColor.trim() || undefined,
        fabric: formFabric.trim() || undefined,
        buyingPrice,
        sellingPrice,
        stock,
        minStockAlert: minStock,
        barcode: formBarcode.trim() || undefined,
        notes: formNotes.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };
      onUpdateProduct(updated);
    } else {
      const newProduct: Product = {
        id: `prod-${Date.now()}`,
        name: formName.trim(),
        category: formCategory,
        sku: formSku.trim() || `SKU-${Date.now().toString().slice(-4)}`,
        unit: formUnit,
        size: formSize.trim() || undefined,
        color: formColor.trim() || undefined,
        fabric: formFabric.trim() || undefined,
        buyingPrice,
        sellingPrice,
        stock,
        minStockAlert: minStock,
        barcode: formBarcode.trim() || undefined,
        notes: formNotes.trim() || undefined,
        updatedAt: new Date().toISOString(),
      };
      onAddProduct(newProduct);
    }

    setIsModalOpen(false);
  };

  // Quick Stock Adjustment
  const handleQuickStockChange = (product: Product, delta: number) => {
    const newStock = Math.max(0, product.stock + delta);
    onUpdateProduct({
      ...product,
      stock: newStock,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div id="product-management-view" className="space-y-5">
      
      {/* Top Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">মোট পোশাক ও পণ্য</span>
          <span className="text-xl sm:text-2xl font-bold text-slate-900 font-mono">
            {formatNumber(inventoryStats.totalItems)} টি
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">মোট মজুদ {formatNumber(inventoryStats.totalStockQty)} পিস/গজ</span>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">মোট মজুদ মূল্য (বিক্রয়)</span>
          <span className="text-xl sm:text-2xl font-bold text-emerald-700 font-mono">
            {formatCurrency(inventoryStats.totalStockValue, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">দোকানের বর্তমান পোশাক সম্পদ</span>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">মোট ক্রয়মূল্য বিনিয়োগ</span>
          <span className="text-xl sm:text-2xl font-bold text-slate-800 font-mono">
            {formatCurrency(inventoryStats.totalInvestment, shopSettings.currency)}
          </span>
          <span className="text-[11px] text-emerald-600 block mt-0.5 font-medium">
            সম্ভাব্য নিট লাভ: {formatCurrency(inventoryStats.potentialProfit, shopSettings.currency)}
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200 shadow-2xs">
          <span className="text-xs text-slate-500 font-medium block">কম স্টক সতর্কতা</span>
          <span className={`text-xl sm:text-2xl font-bold font-mono ${inventoryStats.lowStockCount > 0 ? 'text-amber-600' : 'text-slate-800'}`}>
            {inventoryStats.lowStockCount} টি
          </span>
          <span className="text-[11px] text-slate-400 block mt-0.5">রি-স্টক প্রয়োজন</span>
        </div>
      </div>

      {/* Main Table Controls & Filters */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-200 space-y-4">
        
        {/* Header Action Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">গার্মেন্টস ও পোশাকের মূল্য তালিকা</h3>
            <p className="text-xs text-slate-500">পোশাকের নাম, সাইজ, কালার, ক্রয় ও বিক্রয় মূল্য নির্ধারণ করুন এবং স্টক নিয়ন্ত্রণ করুন</p>
          </div>

          <button
            type="button"
            id="add-new-product-btn"
            onClick={handleOpenAddModal}
            className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            নতুন পোশাক / কাপড় যোগ করুন
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search */}
          <div className="relative sm:col-span-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="পোশাকের নাম, সাইজ, কালার বা কোড..."
              className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
            />
          </div>

          {/* Category Filter */}
          <div className="sm:col-span-1">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
            >
              <option value="all">সকল ক্যাটাগরি (All Categories)</option>
              {allCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Stock Filter */}
          <div className="sm:col-span-1">
            <select
              value={stockFilter}
              onChange={(e) => setStockFilter(e.target.value as 'all' | 'low' | 'out')}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
            >
              <option value="all">সকল স্টক স্ট্যাটাস</option>
              <option value="low">কম স্টক সতর্কতা (Low Stock)</option>
              <option value="out">স্টক শেষ (Out of Stock)</option>
            </select>
          </div>
        </div>

        {/* Products Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <th className="py-3 px-3.5 font-semibold">পোশাক ও বিবরণ</th>
                <th className="py-3 px-3 font-semibold">ক্যাটাগরি ও কোড</th>
                <th className="py-3 px-3 font-semibold text-right">ক্রয় মূল্য</th>
                <th className="py-3 px-3 font-semibold text-right">বিক্রয় মূল্য</th>
                <th className="py-3 px-3 font-semibold text-right">লাভ / পিস</th>
                <th className="py-3 px-3 font-semibold text-center">বর্তমান মজুদ</th>
                <th className="py-3 px-3.5 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                    কোনো পোশাক বা পণ্য খুঁজে পাওয়া যায়নি। নতুন পণ্য যুক্ত করতে উপরের বাটনে ক্লিক করুন।
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const profitPerUnit = p.sellingPrice - p.buyingPrice;
                  const profitPercent = p.buyingPrice > 0 ? ((profitPerUnit / p.buyingPrice) * 100).toFixed(1) : '100';
                  const isLow = p.stock <= p.minStockAlert;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Name & Garments Details */}
                      <td className="py-3 px-3.5">
                        <div className="font-semibold text-slate-900 text-sm">{p.name}</div>
                        <div className="flex items-center gap-1.5 flex-wrap mt-1">
                          {p.size && (
                            <span className="bg-slate-100 text-slate-800 font-medium px-1.5 py-0.5 rounded text-[10px] border border-slate-200">
                              সাইজ: {p.size}
                            </span>
                          )}
                          {p.color && (
                            <span className="bg-emerald-50 text-emerald-800 font-medium px-1.5 py-0.5 rounded text-[10px] border border-emerald-100">
                              রং: {p.color}
                            </span>
                          )}
                          {p.fabric && (
                            <span className="text-[10px] text-slate-500">
                              ফেব্রিক: {p.fabric}
                            </span>
                          )}
                          <span className="text-[10px] text-slate-400">({p.unit})</span>
                        </div>
                      </td>

                      {/* Category & SKU */}
                      <td className="py-3 px-3">
                        <span className="inline-block bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[11px] font-medium">
                          {p.category}
                        </span>
                        {p.sku && <div className="text-[10px] font-mono text-slate-400 mt-0.5">{p.sku}</div>}
                      </td>

                      {/* Buying Price */}
                      <td className="py-3 px-3 text-right font-mono text-slate-600">
                        {formatCurrency(p.buyingPrice, shopSettings.currency)}
                      </td>

                      {/* Selling Price */}
                      <td className="py-3 px-3 text-right font-mono font-bold text-slate-900 text-sm">
                        {formatCurrency(p.sellingPrice, shopSettings.currency)}
                      </td>

                      {/* Profit Margin */}
                      <td className="py-3 px-3 text-right">
                        <span className="font-mono text-xs font-semibold text-emerald-700 block">
                          +{formatCurrency(profitPerUnit, shopSettings.currency)}
                        </span>
                        <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1 py-0.2 rounded">
                          {profitPercent}% লাভ
                        </span>
                      </td>

                      {/* Stock Stepper */}
                      <td className="py-3 px-3 text-center">
                        <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200 px-2 py-1 rounded-lg">
                          <button
                            type="button"
                            onClick={() => handleQuickStockChange(p, -1)}
                            className="text-slate-400 hover:text-slate-700 font-bold px-1"
                            title="১ কমান"
                          >
                            -
                          </button>
                          <span className={`font-mono font-bold text-xs ${isLow ? 'text-amber-700' : 'text-slate-800'}`}>
                            {p.stock} {p.unit}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleQuickStockChange(p, 1)}
                            className="text-slate-400 hover:text-slate-700 font-bold px-1"
                            title="১ বাড়ান"
                          >
                            +
                          </button>
                        </div>
                        {isLow && (
                          <span className="block text-[10px] text-amber-600 font-medium mt-0.5">কম মজুদ</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(p)}
                            className="p-1.5 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition-colors"
                            title="সম্পাদনা করুন"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setProductToDelete(p)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                            title="মুছে ফেলুন"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-2xs p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl p-5 max-w-xl w-full shadow-2xl border border-slate-200 my-8 max-h-[92vh] overflow-y-auto">
            
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-bold text-slate-900 text-base">
                {editingProduct ? 'পোশাক / পণ্যের তথ্য সম্পাদনা' : 'নতুন পোশাক / কাপড় যুক্ত করুন'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 pt-4">
              
              {/* Product Name */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">পোশাক বা পণ্যের নাম *</label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="যেমন: প্রিমিয়াম সুতি পাঞ্জাবি, স্লিম ফিট জিন্স, ঢাকাই জামদানি"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden font-medium"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Category */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ক্যাটাগরি</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                  >
                    {allCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Unit */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">একক (Unit)</label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value as UnitType)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                  >
                    <option value="পিস">পিস (Pcs)</option>
                    <option value="সেট">সেট (Set - পাঞ্জাবি+পায়জামা/থ্রি-পিস)</option>
                    <option value="গজ">গজ (Yard - থান কাপড়)</option>
                    <option value="মিটার">মিটার (Meter)</option>
                    <option value="ডজন">ডজন (Dozen)</option>
                    <option value="বক্স">বক্স (Box)</option>
                    <option value="প্যাকেট">প্যাকেট (Packet)</option>
                  </select>
                </div>
              </div>

              {/* Garment Specific: Size, Color, Fabric */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Scissors className="w-4 h-4 text-emerald-600" />
                  <span>সাইজ, কালার ও ফেব্রিক স্পেসিফিকেশন</span>
                </div>

                {/* Size */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">সাইজ (Size)</label>
                    <span className="text-[10px] text-slate-400">নিচে ক্লিক করে বেছে নিতে পারেন:</span>
                  </div>
                  <input
                    type="text"
                    value={formSize}
                    onChange={(e) => setFormSize(e.target.value)}
                    placeholder="যেমন: ৪০ (L), ৪২ (XL), ৩২, ১২ হাত বা ফ্রি সাইজ"
                    className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:border-emerald-500 focus:outline-hidden font-medium"
                  />
                  <div className="flex items-center gap-1 flex-wrap mt-1.5">
                    {QUICK_SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setFormSize(sz)}
                        className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                          formSize === sz
                            ? 'bg-emerald-600 text-white border-emerald-600 font-bold'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Color */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">রং / কালার (Color)</label>
                    <input
                      type="text"
                      value={formColor}
                      onChange={(e) => setFormColor(e.target.value)}
                      placeholder="যেমন: নেভি ব্লু, অফ-হোয়াইট, কালো"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:border-emerald-500 focus:outline-hidden"
                    />
                    <div className="flex items-center gap-1 flex-wrap mt-1">
                      {QUICK_COLORS.slice(0, 5).map((col) => (
                        <button
                          key={col}
                          type="button"
                          onClick={() => setFormColor(col)}
                          className="text-[9px] px-1.5 py-0.5 bg-white text-slate-600 rounded border border-slate-200 hover:border-slate-300"
                        >
                          {col}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Fabric */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">ফেব্রিক / কাপড়ের ধরন</label>
                    <input
                      type="text"
                      value={formFabric}
                      onChange={(e) => setFormFabric(e.target.value)}
                      placeholder="যেমন: ১০০% সুতি কটন, সিল্ক, ডেনিম"
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs focus:border-emerald-500 focus:outline-hidden"
                    />
                    <div className="flex items-center gap-1 flex-wrap mt-1">
                      {QUICK_FABRICS.slice(0, 4).map((fab) => (
                        <button
                          key={fab}
                          type="button"
                          onClick={() => setFormFabric(fab)}
                          className="text-[9px] px-1.5 py-0.5 bg-white text-slate-600 rounded border border-slate-200 hover:border-slate-300"
                        >
                          {fab}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

              </div>

              {/* Prices */}
              <div className="grid grid-cols-2 gap-3 p-3.5 bg-emerald-50/60 rounded-xl border border-emerald-100">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">ক্রয় মূল্য (৳) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={formBuyingPrice}
                    onChange={(e) => setFormBuyingPrice(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs font-mono font-bold focus:border-emerald-500 focus:outline-hidden"
                  />
                  <span className="text-[10px] text-slate-400 mt-0.5 block">লাভ গণনার জন্য</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-emerald-800 mb-1">বিক্রয় মূল্য (৳) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    step="any"
                    value={formSellingPrice}
                    onChange={(e) => setFormSellingPrice(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-xs font-mono font-bold text-emerald-900 focus:border-emerald-600 focus:outline-hidden"
                  />
                  <span className="text-[10px] text-emerald-600 mt-0.5 block">কাস্টমারকে যে দামে বিক্রি করবেন</span>
                </div>
              </div>

              {/* Stock */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">বর্তমান মজুদ (Stock)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={formStock}
                    onChange={(e) => setFormStock(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">কম স্টক অ্যালার্ট সীমা</label>
                  <input
                    type="number"
                    min="0"
                    value={formMinStock}
                    onChange={(e) => setFormMinStock(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* SKU & Barcode */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SKU / আইটেম কোড</label>
                  <input
                    type="text"
                    value={formSku}
                    onChange={(e) => setFormSku(e.target.value)}
                    placeholder="CLOTH-01"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">বারকোড (ঐচ্ছিক)</label>
                  <input
                    type="text"
                    value={formBarcode}
                    onChange={(e) => setFormBarcode(e.target.value)}
                    placeholder="894200..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono focus:bg-white focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors cursor-pointer shadow-xs shadow-emerald-600/20"
                >
                  {editingProduct ? 'আপডেট সংরক্ষণ করুন' : 'পোশাক সংরক্ষণ করুন'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Delete Product Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl p-5 max-w-sm w-full shadow-2xl border border-slate-200 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-rose-100 text-rose-600 rounded-2xl">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-base">পণ্যটি মুছে ফেলতে চান?</h4>
                <p className="text-xs text-slate-500 font-medium mt-0.5">{productToDelete.name}</p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1.5 border border-slate-200">
              <div className="flex justify-between">
                <span className="text-slate-500">ক্যাটাগরি:</span>
                <span className="font-semibold text-slate-800">{productToDelete.category}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">বিক্রয় মূল্য:</span>
                <span className="font-bold font-mono text-emerald-700">{formatCurrency(productToDelete.sellingPrice, shopSettings.currency)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">বর্তমান স্টক:</span>
                <span className="font-bold font-mono text-slate-900">{formatNumber(productToDelete.stockQuantity)} {productToDelete.unit}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProduct(productToDelete.id);
                  setProductToDelete(null);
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
