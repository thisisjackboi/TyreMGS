// src/components/InvoiceModal.jsx
import React from 'react';
import { X, Printer, CheckCircle2, ShieldCheck, Car } from 'lucide-react';
import { formatINR, formatDate } from '../services/db';

export default function InvoiceModal({ sale, onClose }) {
  if (!sale) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Modal Header */}
        <div className="px-6 py-4 bg-stone-900 text-white border-b border-stone-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-5 h-5 text-amber-400" />
            <span className="font-bold">Official Tax Invoice & Warranty Memo</span>
            <span className="text-xs px-2 py-0.5 bg-amber-400 text-stone-950 rounded font-bold">
              {sale.status || 'PAID'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handlePrint}
              className="p-1.5 bg-stone-800 border border-stone-700 rounded-lg text-stone-200 hover:text-white hover:bg-stone-700 text-xs font-semibold flex items-center space-x-1"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Memo</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-400 hover:text-white rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Invoice Printable Sheet */}
        <div className="p-6 space-y-6 text-stone-800" id="printable-invoice">
          
          {/* Header Info */}
          <div className="flex justify-between items-start border-b border-stone-200 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-xl font-black font-sans tracking-tight text-stone-900">KAMRUP TYRES</span>
                <span className="text-xs bg-amber-100 text-amber-900 font-bold px-2 py-0.5 rounded">Retail & Fleet</span>
              </div>
              <p className="text-xs text-stone-500 mt-1">Authorized Radial Tyre Dealer & Wheel Alignment Hub</p>
              <p className="text-xs text-stone-700 font-bold mt-1">{sale.outletName}</p>
              <p className="text-[11px] text-stone-500">{sale.outletCity} · GSTIN: {sale.outletGstin || '18AAECK4491D1Z8'}</p>
            </div>
            <div className="text-right">
              <div className="text-sm font-bold font-mono text-stone-900">{sale.invoiceNo}</div>
              <div className="text-xs text-stone-500">Date: {formatDate(sale.date || sale.createdAt)}</div>
              <div className="text-xs text-stone-500">Payment: <span className="font-semibold text-stone-800">{sale.paymentMode}</span></div>
            </div>
          </div>

          {/* Vehicle & Customer Details */}
          <div className="grid grid-cols-2 gap-4 bg-stone-50 p-3.5 rounded-xl border border-stone-200 text-xs">
            <div>
              <span className="text-stone-400 font-bold block text-[10px] uppercase tracking-wider">Customer & Vehicle:</span>
              <p className="font-bold text-stone-900 text-sm mt-0.5">{sale.customerName || 'Walk-in Vehicle Owner'}</p>
              {sale.vehicleNo && (
                <div className="mt-1 inline-flex items-center space-x-1 px-2 py-0.5 bg-stone-900 text-amber-400 rounded font-mono font-bold text-xs">
                  <Car className="w-3.5 h-3.5" />
                  <span>{sale.vehicleNo}</span>
                </div>
              )}
              {sale.customerPhone && <p className="text-stone-600 mt-1">Phone: +91 {sale.customerPhone}</p>}
            </div>
            <div className="text-right">
              <span className="text-stone-400 font-bold block text-[10px] uppercase tracking-wider">Showroom Cashier:</span>
              <p className="font-medium text-stone-800 mt-0.5">{sale.cashier || 'Service Lead'}</p>
              <p className="text-stone-500 text-[11px]">Time: {new Date(sale.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
              <div className="mt-1 inline-flex items-center space-x-1 text-[11px] text-emerald-700 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>GST e-Invoice Verified</span>
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-stone-200 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-100 text-stone-700 font-bold border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-3">Tyre Description</th>
                  <th className="py-2.5 px-3 text-center">Size / Type</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Rate (₹)</th>
                  <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {sale.items.map((item, idx) => (
                  <tr key={idx} className="hover:bg-stone-50/60">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-stone-900">{item.skuName}</div>
                      <div className="text-[10px] text-stone-500">{item.brand} · {item.category} · Warranty: {item.warranty || '5 Years'}</div>
                    </td>
                    <td className="py-2.5 px-3 text-center text-stone-700 font-mono font-semibold">
                      <div>{item.size}</div>
                      <div className="text-[10px] text-stone-400 font-sans">{item.type || 'Tubeless'}</div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-stone-900">
                      {item.quantity} tyres
                    </td>
                    <td className="py-2.5 px-3 text-right text-stone-700">
                      {formatINR(item.rate)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-stone-900">
                      {formatINR(item.lineTotal || (item.quantity * item.rate))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Breakdown */}
          <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-xs text-stone-600">
              <div className="flex justify-between py-1 border-b border-stone-100">
                <span>Taxable Base Value:</span>
                <span className="font-semibold text-stone-800">{formatINR(sale.taxableAmount || (sale.subtotal - (sale.discount || 0)))}</span>
              </div>
              <div className="flex justify-between py-1 text-stone-500 border-b border-stone-100">
                <span>CGST (14%):</span>
                <span>{formatINR((sale.gstAmount || 0) / 2)}</span>
              </div>
              <div className="flex justify-between py-1 text-stone-500 border-b border-stone-100">
                <span>SGST (14%):</span>
                <span>{formatINR((sale.gstAmount || 0) / 2)}</span>
              </div>
              <div className="flex justify-between py-2 text-sm font-bold text-stone-900 bg-stone-100 px-2.5 rounded-lg mt-2">
                <span>Grand Total:</span>
                <span className="text-amber-700">{formatINR(sale.grandTotal || sale.totalAmount)}</span>
              </div>
            </div>
          </div>

          {/* Footer Note */}
          <div className="pt-4 border-t border-stone-200 text-center text-[10px] text-stone-400 space-y-0.5">
            <p>Thank you for choosing Kamrup Tyres. Free nitrogen top-up available within 30 days of fitment.</p>
            <p>All manufacturer warranties registered via serial codes in central database.</p>
          </div>

        </div>

      </div>
    </div>
  );
}
