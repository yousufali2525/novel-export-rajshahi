import React, { useState } from 'react';
import { Invoice, ShopSettings } from '../../types';
import { formatCurrency, formatDateTime, numberToBengaliWords, getBengaliDay, formatDate } from '../../utils/formatters';
import { 
  Printer, 
  X, 
  Share2, 
  Copy, 
  Check, 
  FileText, 
  Phone, 
  MapPin, 
  Store, 
  Receipt,
  Download,
  Calendar,
  Clock,
  Image as ImageIcon,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

interface InvoiceSlipModalProps {
  invoice: Invoice;
  shopSettings: ShopSettings;
  onClose: () => void;
}

export const InvoiceSlipModal: React.FC<InvoiceSlipModalProps> = ({
  invoice,
  shopSettings,
  onClose,
}) => {
  const [slipStyle, setSlipStyle] = useState<'thermal' | 'a4'>(shopSettings.slipFormat === 'a4' ? 'a4' : 'thermal');
  const [copied, setCopied] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const dayName = invoice.dayName || getBengaliDay(invoice.date);

  // Foolproof Print Method (Works inside iframe, mobile, and desktop)
  const handlePrint = () => {
    const slipElement = document.getElementById('printable-slip');
    if (!slipElement) {
      window.print();
      return;
    }

    try {
      // Create hidden print iframe to prevent main app layout distortion
      const printIframe = document.createElement('iframe');
      printIframe.style.position = 'fixed';
      printIframe.style.right = '0';
      printIframe.style.bottom = '0';
      printIframe.style.width = '0';
      printIframe.style.height = '0';
      printIframe.style.border = '0';
      document.body.appendChild(printIframe);

      const frameDoc = printIframe.contentWindow?.document || printIframe.contentDocument;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>ক্যাশ মেমো - ${invoice.invoiceNumber}</title>
              <style>
                @page {
                  margin: 6mm;
                  size: auto;
                }
                body {
                  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                  margin: 0;
                  padding: 10px;
                  color: #0f172a;
                  background: #ffffff;
                  -webkit-print-color-adjust: exact;
                  print-color-adjust: exact;
                }
                * { box-sizing: border-box; }
                table { width: 100%; border-collapse: collapse; }
                th, td { padding: 4px 6px; }
                .text-center { text-align: center; }
                .text-right { text-align: right; }
                .font-bold { font-weight: bold; }
                .font-mono { font-family: monospace; }
                .border-b { border-bottom: 1px dashed #cbd5e1; }
                .border-t { border-top: 1px dashed #cbd5e1; }
              </style>
              <script src="https://cdn.tailwindcss.com"></script>
            </head>
            <body>
              <div style="max-width: ${slipStyle === 'thermal' ? '340px' : '650px'}; margin: 0 auto; background: white; padding: 8px;">
                ${slipElement.innerHTML}
              </div>
            </body>
          </html>
        `);
        frameDoc.close();

        setTimeout(() => {
          printIframe.contentWindow?.focus();
          printIframe.contentWindow?.print();
          setTimeout(() => {
            document.body.removeChild(printIframe);
          }, 2000);
        }, 350);
      } else {
        window.print();
      }
    } catch (e) {
      window.print();
    }
  };

  // High Quality PDF Download (jspdf + html2canvas)
  const handleDownloadPdf = async () => {
    const slipElement = document.getElementById('printable-slip');

    if (!slipElement) {
      alert('Payment Slip পাওয়া যায়নি।');
      return;
    }

    try {
      setIsGeneratingPdf(true);
      setDownloadSuccess(null);

      const images = Array.from(slipElement.querySelectorAll('img'));

      await Promise.all(
        images.map(
          (img) =>
            new Promise<void>((resolve) => {
              if (img.complete && img.naturalWidth > 0) {
                resolve();
                return;
              }

              const finish = () => {
                img.removeEventListener('load', finish);
                img.removeEventListener('error', finish);
                resolve();
              };

              img.addEventListener('load', finish, { once: true });
              img.addEventListener('error', finish, { once: true });
              setTimeout(finish, 5000);
            })
        )
      );

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      const canvas = await html2canvas(slipElement, {
        scale: 2.5,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        imageTimeout: 15000,
        removeContainer: true,
      });

      if (!canvas.width || !canvas.height) {
        throw new Error('Payment Slip canvas তৈরি করা যায়নি।');
      }

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pdfWidth = slipStyle === 'thermal' ? 80 : 210;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: slipStyle === 'thermal' ? [pdfWidth, pdfHeight + 5] : 'a4',
        compress: true,
      });

      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = (canvas.height * pageWidth) / canvas.width;

      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');

      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      const downloadLink = document.createElement('a');
      downloadLink.href = blobUrl;
      downloadLink.download = `CashMemo_${invoice.invoiceNumber}_${invoice.date}.pdf`;
      document.body.appendChild(downloadLink);
      downloadLink.click();
      downloadLink.remove();

      setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);

      setDownloadSuccess('PDF ফাইল সফলভাবে ডাউনলোড হয়েছে!');
      setTimeout(() => setDownloadSuccess(null), 3500);
    } catch (error) {
      console.error('PDF Generation failed:', error);
      alert('PDF তৈরিতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // PNG Image Download for Instant Mobile Gallery / WhatsApp Sharing
  const handleDownloadImage = async () => {
    const slipElement = document.getElementById('printable-slip');

    if (!slipElement) {
      alert('Payment Slip পাওয়া যায়নি।');
      return;
    }

    try {
      setIsGeneratingImage(true);
      setDownloadSuccess(null);

      const images = Array.from(slipElement.querySelectorAll('img'));

      await Promise.all(
        images.map(
          (img) =>
            new Promise<void>((resolve) => {
              if (img.complete && img.naturalWidth > 0) {
                resolve();
                return;
              }

              const finish = () => {
                img.removeEventListener('load', finish);
                img.removeEventListener('error', finish);
                resolve();
              };

              img.addEventListener('load', finish, { once: true });
              img.addEventListener('error', finish, { once: true });
              setTimeout(finish, 5000);
            })
        )
      );

      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => resolve());
        });
      });

      const canvas = await html2canvas(slipElement, {
        scale: 2.5,
        useCORS: true,
        allowTaint: false,
        backgroundColor: '#ffffff',
        logging: false,
        imageTimeout: 15000,
        removeContainer: true,
      });

      const imageData = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `CashMemo_${invoice.invoiceNumber}.png`;
      link.href = imageData;
      document.body.appendChild(link);
      link.click();
      link.remove();

      setDownloadSuccess('মেমোর ছবি (PNG) সফলভাবে ডাউনলোড হয়েছে!');
      setTimeout(() => setDownloadSuccess(null), 3500);
    } catch (error) {
      console.error('Image download failed:', error);
      alert('ছবি ডাউনলোডে সমস্যা হয়েছে।');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleCopySummary = () => {
    const itemsList = invoice.items
      .map((item, idx) => {
        const details = [item.size ? `সাইজ: ${item.size}` : '', item.color ? `রং: ${item.color}` : ''].filter(Boolean).join(', ');
        return `${idx + 1}. ${item.name} ${details ? `[${details}]` : ''} (${item.quantity} ${item.unit} x ৳${item.unitPrice}) = ৳${item.total}`;
      })
      .join('\n');

    const summaryText = `🛒 ${shopSettings.shopName}
📄 ক্যাশ মেমো নং: ${invoice.invoiceNumber}
📅 দিন ও তারিখ: ${dayName}, ${invoice.date}
⏰ সময়: ${invoice.time}
👤 কাস্টমার: ${invoice.customerName} ${invoice.customerPhone ? `(${invoice.customerPhone})` : ''}

পোশাক ও পণ্য বিবরণ:
${itemsList}

-------------------------
মোট বিল: ${formatCurrency(invoice.grandTotal, shopSettings.currency)}
জমা দেওয়া হয়েছে: ${formatCurrency(invoice.paidAmount, shopSettings.currency)}
${invoice.dueAmount > 0 ? `⚠️ বাকি আছে: ${formatCurrency(invoice.dueAmount, shopSettings.currency)}` : '✅ সম্পূর্ণ পরিশোধিত'}

ঠিকানা: ${shopSettings.address}
যোগাযোগ: ${shopSettings.phone}
${shopSettings.slipFooterNote}`;

    navigator.clipboard.writeText(summaryText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWhatsAppShare = () => {
    const itemsList = invoice.items
      .map((item, idx) => {
        const details = [item.size ? `[${item.size}]` : ''].filter(Boolean).join('');
        return `${idx + 1}. ${item.name} ${details} (${item.quantity} ${item.unit} x ৳${item.unitPrice}) = ৳${item.total}`;
      })
      .join('\n');

    const text = encodeURIComponent(
      `*${shopSettings.shopName}*\nক্যাশ মেমো: *${invoice.invoiceNumber}*\nতারিখ: *${invoice.date} (${dayName})*\nসময়: *${invoice.time}*\nকাস্টমার: ${invoice.customerName}\n\n*আইটেম বিবরণ:*\n${itemsList}\n\n-------------------------\nমোট বিল: ৳${invoice.grandTotal}\nপরিশোধ: ৳${invoice.paidAmount}\nবাকি: ৳${invoice.dueAmount}\n\nধন্যবাদ আবার আসবেন!`
    );
    const phoneClean = (invoice.customerPhone || '').replace(/[^0-9]/g, '');
    const url = phoneClean ? `https://wa.me/88${phoneClean}?text=${text}` : `https://wa.me/?text=${text}`;
    window.open(url, '_blank');
  };

  return (
    <div id="invoice-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-xs p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[94vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in duration-200">
        
        {/* Header Controls (Hidden during print) */}
        <div className="no-print p-3 sm:p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-xs">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base leading-tight">ক্যাশ মেমো ও প্রিন্ট স্লিপ</h3>
              <p className="text-xs text-slate-500 font-mono font-medium">{invoice.invoiceNumber} • {dayName}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Format toggle */}
            <div className="flex items-center bg-white border border-slate-200 rounded-lg p-0.5 text-xs shadow-2xs">
              <button
                type="button"
                onClick={() => setSlipStyle('thermal')}
                className={`px-2.5 py-1.5 rounded-md font-bold transition-all cursor-pointer ${
                  slipStyle === 'thermal'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                রিসিপ্ট (80mm)
              </button>
              <button
                type="button"
                onClick={() => setSlipStyle('a4')}
                className={`px-2.5 py-1.5 rounded-md font-bold transition-all cursor-pointer ${
                  slipStyle === 'a4'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                স্ট্যান্ডার্ড মেমো (A4)
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Success Alert if PDF/Image downloaded */}
        {downloadSuccess && (
          <div className="no-print bg-emerald-50 border-b border-emerald-200 px-4 py-2 flex items-center justify-between text-xs text-emerald-800 font-bold">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              {downloadSuccess}
            </span>
            <button onClick={() => setDownloadSuccess(null)} className="text-emerald-700 hover:text-emerald-950">
              ✕
            </button>
          </div>
        )}

        {/* Slip Preview Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-6 bg-slate-100/70 flex justify-center">
          
          {/* Printable Slip Container */}
          <div 
            id="printable-slip" 
            className={`bg-white text-slate-900 shadow-md border border-slate-200 transition-all font-sans ${
              slipStyle === 'thermal' 
                ? 'w-full max-w-[340px] p-4 text-[13px] rounded-lg' 
                : 'w-full max-w-[550px] p-6 text-[14px] rounded-xl'
            }`}
          >
            {/* Shop Header */}
            <div className="text-center pb-3 border-b-2 border-dashed border-slate-300">
              <div className="flex justify-center mb-2">
                <div className="w-14 h-14 rounded-full bg-slate-900 border-2 border-amber-400 shadow-xs overflow-hidden flex items-center justify-center">
                  <img
                    src={
                      shopSettings.logoUrl?.startsWith('http')
                        ? shopSettings.logoUrl
                        : `${import.meta.env.BASE_URL}novel_logo.jpg`
                    }
                    alt={shopSettings.shopName}
                    className="w-full h-full object-cover rounded-full"
                    crossOrigin="anonymous"
                    onError={(e) => {
                      const img = e.currentTarget;
                      const fallback = `${import.meta.env.BASE_URL}novel_logo.jpg`;

                      if (!img.src.endsWith('/novel_logo.jpg')) {
                        img.src = fallback;
                      }
                    }}
                  />
                </div>
              </div>
              <h1 className="font-extrabold text-lg sm:text-xl text-slate-900 tracking-tight leading-tight">
                {shopSettings.shopName}
              </h1>
              {shopSettings.tagline && (
                <p className="text-xs text-slate-600 mt-0.5">{shopSettings.tagline}</p>
              )}
              <div className="text-xs text-slate-600 mt-1 space-y-0.5">
                <p className="flex items-center justify-center gap-1">
                  <span>{shopSettings.address}</span>
                </p>
                <p className="font-medium text-slate-800">
                  মোবাইল: {shopSettings.phone} {shopSettings.secondaryPhone ? `| ${shopSettings.secondaryPhone}` : ''}
                </p>
                {shopSettings.vatNumber && (
                  <p className="text-[11px] text-slate-500">VAT/BIN: {shopSettings.vatNumber}</p>
                )}
              </div>
            </div>

            {/* Memo Title & Badges */}
            <div className="py-2.5 border-b border-dashed border-slate-300 flex items-center justify-between text-xs">
              <div>
                <span className="font-bold bg-slate-900 text-white px-2 py-0.5 rounded text-[11px] tracking-wider uppercase">
                  ক্যাশ মেমো / CASH MEMO
                </span>
              </div>
              <div className="text-right">
                <span className="font-mono font-bold text-slate-900">{invoice.invoiceNumber}</span>
              </div>
            </div>

            {/* Customer & Date Info */}
            <div className="py-2.5 border-b border-dashed border-slate-300 text-xs space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 font-medium">বার / দিন (Day):</span>
                <span className="font-bold text-slate-900 bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded text-[11px] border border-emerald-200">
                  {dayName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">তারিখ ও সময়:</span>
                <span className="font-semibold text-slate-800 font-mono">{invoice.date} • {invoice.time}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">ক্রেতার নাম:</span>
                <span className="font-bold text-slate-900">{invoice.customerName || 'খুচরা ক্রেতা (Cash Customer)'}</span>
              </div>
              {invoice.customerPhone && (
                <div className="flex justify-between">
                  <span className="text-slate-600">মোবাইল নং:</span>
                  <span className="font-medium font-mono text-slate-800">{invoice.customerPhone}</span>
                </div>
              )}
              {invoice.customerAddress && (
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-600">ঠিকানা:</span>
                  <span className="text-slate-800 max-w-[200px] text-right">{invoice.customerAddress}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <div className="py-2.5 border-b-2 border-dashed border-slate-300">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-300 text-slate-700 font-bold">
                    <th className="py-1 text-left">বিবরণ (Item)</th>
                    <th className="py-1 text-center w-12">পরিমাণ</th>
                    <th className="py-1 text-right w-14">দর</th>
                    <th className="py-1 text-right w-16">মোট</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.map((item, index) => (
                    <tr key={item.id || index} className="py-1.5 align-top">
                      <td className="py-1.5 pr-1">
                        <div className="font-bold text-slate-900 leading-tight">{item.name}</div>
                        {(item.size || item.color || item.fabric) && (
                          <div className="text-[10px] text-slate-600 font-medium flex items-center gap-1.5 flex-wrap mt-0.5">
                            {item.size && <span className="bg-slate-100 text-slate-800 px-1 py-0.2 rounded font-semibold">সাইজ: {item.size}</span>}
                            {item.color && <span className="bg-slate-100 text-slate-800 px-1 py-0.2 rounded">রং: {item.color}</span>}
                            {item.fabric && <span className="text-slate-400">({item.fabric})</span>}
                          </div>
                        )}
                        {item.discount > 0 && (
                          <span className="text-[10px] text-emerald-600 block mt-0.5 font-medium">
                            ছাড়: -{formatCurrency(item.discount, shopSettings.currency)}
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 text-center whitespace-nowrap font-mono text-slate-800 font-medium">
                        {item.quantity} <span className="text-[10px] text-slate-500">{item.unit}</span>
                      </td>
                      <td className="py-1.5 text-right font-mono text-slate-800 font-medium">
                        {item.unitPrice.toFixed(0)}
                      </td>
                      <td className="py-1.5 text-right font-bold font-mono text-slate-900">
                        {item.total.toFixed(0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Summary Totals */}
            <div className="py-2.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-700">
                <span>মোট পরিমাণ (Subtotal):</span>
                <span className="font-mono font-medium">{formatCurrency(invoice.subTotal, shopSettings.currency)}</span>
              </div>

              {invoice.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>বিশেষ ছাড় (Discount):</span>
                  <span className="font-mono">-{formatCurrency(invoice.discountAmount, shopSettings.currency)}</span>
                </div>
              )}

              {invoice.taxAmount > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>ভ্যাট / ট্যাক্স ({invoice.taxPercent}%):</span>
                  <span className="font-mono">+{formatCurrency(invoice.taxAmount, shopSettings.currency)}</span>
                </div>
              )}

              {invoice.deliveryCharge > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>ডেলিভারি / অন্যান্য খরচ:</span>
                  <span className="font-mono">+{formatCurrency(invoice.deliveryCharge, shopSettings.currency)}</span>
                </div>
              )}

              <div className="pt-1.5 border-t border-slate-300 flex justify-between text-sm font-extrabold text-slate-900">
                <span>সর্বমোট বিল (Net Total):</span>
                <span className="font-mono text-base">{formatCurrency(invoice.grandTotal, shopSettings.currency)}</span>
              </div>

              <div className="flex justify-between text-slate-800 font-medium pt-1">
                <span>জমা প্রদান (Paid Amount):</span>
                <span className="font-mono font-bold text-emerald-700">{formatCurrency(invoice.paidAmount, shopSettings.currency)}</span>
              </div>

              {invoice.dueAmount > 0 ? (
                <div className="flex justify-between text-rose-700 font-bold bg-rose-50 px-2 py-1 rounded border border-rose-200">
                  <span>বাকি টাকা (Due Amount):</span>
                  <span className="font-mono">{formatCurrency(invoice.dueAmount, shopSettings.currency)}</span>
                </div>
              ) : (
                <div className="flex justify-between text-emerald-800 font-bold bg-emerald-50 px-2 py-1 rounded border border-emerald-200 text-[11px]">
                  <span>পরিশোধ অবস্থা:</span>
                  <span>পরিপূর্ণ পরিশোধিত (PAID ✅)</span>
                </div>
              )}

              {invoice.paidAmount > invoice.grandTotal && (
                <div className="flex justify-between text-blue-700 font-medium">
                  <span>ফেরত দেওয়া হয়েছে (Change):</span>
                  <span className="font-mono">{formatCurrency(invoice.paidAmount - invoice.grandTotal, shopSettings.currency)}</span>
                </div>
              )}

              <div className="flex justify-between text-[11px] text-slate-500 pt-0.5">
                <span>পেমেন্ট মাধ্যম:</span>
                <span className="font-medium text-slate-800">{invoice.paymentMethod}</span>
              </div>
            </div>

            {/* In Words */}
            {shopSettings.showInWords && (
              <div className="py-2 border-t border-dashed border-slate-300 text-[11px] text-slate-700 bg-slate-50/80 p-2 rounded">
                <span className="font-semibold text-slate-800">কথায়: </span>
                <span className="italic">{numberToBengaliWords(invoice.grandTotal)}</span>
              </div>
            )}

            {/* Barcode representation */}
            {shopSettings.showQrCode && (
              <div className="py-2 text-center border-t border-dashed border-slate-300 flex flex-col items-center">
                <div className="flex items-center justify-center gap-0.5 my-1 tracking-widest text-slate-800 font-mono text-[10px]">
                  ||| | | |||| | ||| |||| | || | ||| |||| |
                </div>
                <span className="text-[10px] font-mono text-slate-500">স্ক্যান করে হিসাব যাচাই করুন</span>
              </div>
            )}

            {/* Signatures for A4 format */}
            {(shopSettings.showSignature || slipStyle === 'a4') && (
              <div className="pt-8 pb-3 grid grid-cols-2 gap-4 text-center text-[11px] text-slate-600">
                <div className="border-t border-slate-400 pt-1 font-medium">
                  ক্রেতার স্বাক্ষর (Customer)
                </div>
                <div className="border-t border-slate-400 pt-1 font-medium">
                  বিক্রেতার স্বাক্ষর (Authorized)
                </div>
              </div>
            )}

            {/* Footer Note */}
            <div className="pt-2 text-center text-[10px] text-slate-500 border-t border-dashed border-slate-300">
              <p className="font-medium">{shopSettings.slipFooterNote}</p>
              <p className="mt-1 font-mono text-[9px] text-slate-400">Powered by Business POS & Billing System</p>
            </div>

          </div>
        </div>

        {/* Modal Action Buttons (Bottom Bar with PDF, PNG, Print & Share) */}
        <div className="no-print p-3 sm:p-4 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2.5">
          
          {/* Left Buttons: Copy & WhatsApp */}
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              id="copy-summary-btn"
              onClick={handleCopySummary}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              {copied ? 'কপি হয়েছে!' : 'মেমো কপি'}
            </button>

            <button
              type="button"
              id="whatsapp-share-btn"
              onClick={handleWhatsAppShare}
              className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              হোয়াটসঅ্যাপে পাঠান
            </button>
          </div>

          {/* Right Buttons: PDF Download, Image Download & Direct Print */}
          <div className="flex items-center gap-2 flex-wrap justify-end">
            
            {/* Image (PNG) Download */}
            <button
              type="button"
              id="download-image-btn"
              onClick={handleDownloadImage}
              disabled={isGeneratingImage}
              className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              title="মেমোর ছবি (PNG) হিসেবে সেভ করুন"
            >
              {isGeneratingImage ? <Loader2 className="w-4 h-4 animate-spin text-slate-600" /> : <ImageIcon className="w-4 h-4 text-slate-600" />}
              <span>ছবি (PNG)</span>
            </button>

            {/* Direct PDF Download Button */}
            <button
              type="button"
              id="download-pdf-btn"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-50"
              title="ক্যাশ মেমোটি সরাসরি PDF ডাউনলোড করে কম্পিউটারে সংরক্ষণ করুন"
            >
              {isGeneratingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>{isGeneratingPdf ? 'PDF তৈরি হচ্ছে...' : 'PDF ডাউনলোড'}</span>
            </button>

            {/* Print Slip Button */}
            <button
              type="button"
              id="print-invoice-btn"
              onClick={handlePrint}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/25 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>প্রিন্ট স্লিপ</span>
            </button>

          </div>
        </div>

      </div>
    </div>
  );
};