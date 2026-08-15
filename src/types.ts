export type UnitType = 'পিস' | 'কেজি' | 'গ্রাম' | 'লিটার' | 'মিলি' | 'প্যাকেট' | 'ডজন' | 'গজ' | 'মিটার' | 'বক্স' | 'বস্তা' | 'সেট';

export interface Product {
  id: string;
  name: string;
  category: string;
  sku?: string;
  unit: UnitType;
  size?: string; // e.g., '40', '42', 'L', 'XL', '32', 'Free Size'
  color?: string; // e.g., 'কালো', 'সাদা', 'নেভি ব্লু'
  fabric?: string; // e.g., 'সুতি কটন', 'সিল্ক', 'ডেনিম'
  buyingPrice: number; // Purchase price for profit calculation
  sellingPrice: number; // Retail selling price
  stock: number;
  minStockAlert: number;
  barcode?: string;
  notes?: string;
  updatedAt: string;
}

export interface InvoiceItem {
  id: string;
  productId?: string;
  name: string;
  unit: UnitType;
  size?: string;
  color?: string;
  fabric?: string;
  quantity: number;
  unitPrice: number;
  buyingPrice: number; // captured at sale time to fix profit calculation
  discount: number; // discount on this item
  total: number;
}

export type PaymentMethod = 'ক্যাশ (Cash)' | 'বিকাশ (bKash)' | 'নগদ (Nagad)' | 'রকেট (Rocket)' | 'কার্ড (Card)' | 'ব্যাংক (Bank)';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  date: string; // ISO string or YYYY-MM-DD
  time: string;
  dayName?: string; // e.g. শুক্রবার, শনিবার, ইত্যাদি
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  items: InvoiceItem[];
  subTotal: number;
  discountType: 'flat' | 'percentage';
  discountValue: number;
  discountAmount: number;
  taxPercent: number;
  taxAmount: number;
  deliveryCharge: number;
  grandTotal: number;
  paidAmount: number;
  dueAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: 'paid' | 'partial' | 'due';
  notes?: string;
  createdAt: string;
}

export interface CustomerDueRecord {
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  totalInvoiced: number;
  totalPaid: number;
  currentDue: number;
  lastPurchaseDate: string;
  invoicesCount: number;
  invoiceIds: string[];
}

export interface DuePaymentLog {
  id: string;
  date: string;
  customerName: string;
  customerPhone: string;
  amount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  receivedBy?: string;
}

export type ExpenseCategory = 'দোকান ভাড়া' | 'বিদ্যুৎ ও ইউটিলিটি' | 'কর্মচারী বেতন' | 'পরিবহন ও যাতায়াত' | 'চা-নাস্তা ও মেহমানদারি' | 'প্যাকেজিং খরচ' | 'অন্যান্য খরচ';

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  note?: string;
  createdAt: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  ownerName: string;
  phone: string;
  secondaryPhone?: string;
  email?: string;
  address: string;
  currency: string; // e.g. '৳'
  vatNumber?: string;
  logoUrl?: string;
  slipFooterNote: string;
  slipFormat: 'thermal' | 'a4' | 'a5';
  showQrCode: boolean;
  showSignature: boolean;
  showInWords: boolean;
  autoDeductStock: boolean;
}
