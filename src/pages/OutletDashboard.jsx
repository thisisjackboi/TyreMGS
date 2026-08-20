// src/pages/OutletDashboard.jsx — Subtle, Simple Outlet Counter POS
import React, { useState, useMemo } from 'react';
import { 
  ReceiptText, 
  Boxes, 
  CheckCircle2, 
  Zap,
  Eye,
  Car
} from 'lucide-react';
import { db, TYRE_CATEGORIES, TYRE_BRANDS, formatINR, formatDate } from '../services/db';
import InvoiceModal from '../components/InvoiceModal';
import confetti from 'canvas-confetti';

export default function OutletDashboard({ currentUser, activeTab }) {
  const outletId = currentUser.outletIds?.[0] || 'out_1';
  const outlet = db.getOutlet(outletId);
  const skus = db.getSkus();

  // Rapid 3-Step Selection State
  const [selectedCategory, setSelectedCategory] = useState('Passenger Car');
  const [selectedBrand, setSelectedBrand] = useState('MRF');
  const [selectedSkuId, setSelectedSkuId] = useState('tyre_1');
  const [quantity, setQuantity] = useState(4);
  const [customPrice, setCustomPrice] = useState(4650);
  const [includeFitting, setIncludeFitting] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMode, setPaymentMode] = useState('UPI / PhonePe');
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [successBanner, setSuccessBanner] = useState('');

  // History Tab Filter
  const [historyTimeFilter, setHistoryTimeFilter] = useState('TODAY'); // 'TODAY', 'WEEK', 'MONTH', 'YEAR', 'ALL'

  // Live Inventory
  const outletInventory = useMemo(() => {
    return db.getOutletInventory(outletId);
  }, [outletId, successBanner]);

  // Filter matching SKUs
  const matchingSkus = useMemo(() => {
    return outletInventory.filter(item => {
      const matchType = item.category === selectedCategory;
      const matchBrand = item.brand === selectedBrand;
      return matchType && matchBrand;
    });
  }, [outletInventory, selectedCategory, selectedBrand]);

  const currentSelectedSku = useMemo(() => {
    return outletInventory.find(s => s.id === selectedSkuId) || matchingSkus[0] || outletInventory[0];
  }, [outletInventory, selectedSkuId, matchingSkus]);

  const handleSelectSku = (sku) => {
    setSelectedSkuId(sku.id);
    setCustomPrice(sku.rate);
  };

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    if (cat.includes('2-Wheeler')) setQuantity(1);
    else setQuantity(4);
    const firstMatch = outletInventory.find(s => s.category === cat && s.brand === selectedBrand) ||
                       outletInventory.find(s => s.category === cat);
    if (firstMatch) {
      setSelectedBrand(firstMatch.brand);
      setSelectedSkuId(firstMatch.id);
      setCustomPrice(firstMatch.rate);
    }
  };

  const handleSelectBrand = (brand) => {
    setSelectedBrand(brand);
    const firstMatch = outletInventory.find(s => s.category === selectedCategory && s.brand === brand) ||
                       outletInventory.find(s => s.brand === brand);
    if (firstMatch) {
      setSelectedSkuId(firstMatch.id);
      setCustomPrice(firstMatch.rate);
    }
  };

  // Calculations
  const availableStock = currentSelectedSku ? (currentSelectedSku.quantity || 0) : 0;
  const fittingCharge = includeFitting ? (quantity * 75) : 0;
  const baseSubtotal = (quantity * customPrice) + fittingCharge;
  const gstAmount = Math.round(baseSubtotal * 0.28);
  const grandTotal = baseSubtotal + gstAmount;

  // Submit Sale
  const handleQuickSaleSubmit = (e) => {
    e.preventDefault();
    if (!currentSelectedSku) {
      alert('Please select a tyre model.');
      return;
    }
    if (quantity <= 0) {
      alert('Quantity must be at least 1.');
      return;
    }

    const salePayload = {
      outletId,
      outletName: outlet.name,
      outletCity: outlet.city,
      outletGstin: outlet.gstin,
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: customerPhone.trim(),
      vehicleNo: vehicleNo.trim().toUpperCase() || 'AS-01-RETAIL',
      paymentMode,
      items: [{
        skuId: currentSelectedSku.id,
        skuName: `${currentSelectedSku.brand} ${currentSelectedSku.name}`,
        category: currentSelectedSku.category,
        brand: currentSelectedSku.brand,
        size: currentSelectedSku.size,
        type: currentSelectedSku.type,
        warranty: currentSelectedSku.warranty,
        image: currentSelectedSku.image,
        quantity: Number(quantity),
        rate: Number(customPrice),
        fittingFee: fittingCharge,
        lineTotal: baseSubtotal
      }],
      subtotal: baseSubtotal,
      discount: 0,
      taxableAmount: baseSubtotal,
      cgst: gstAmount / 2,
      sgst: gstAmount / 2,
      gstAmount,
      grandTotal,
      cashier: currentUser.name
    };

    const completedSale = db.createSale(salePayload);

    try {
      confetti({ particleCount: 50, spread: 60, origin: { y: 0.7 } });
    } catch {}

    setSuccessBanner(`Sale ${completedSale.invoiceNo} logged successfully!`);
    setActiveInvoice(completedSale);
    setVehicleNo('');
    setCustomerName('');
    setCustomerPhone('');
  };

  // Day Stats & History
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const todaySales = db.getSales().filter(s => s.outletId === outletId && (s.date || s.createdAt).slice(0, 10) === todayStr);
  const todayRevenue = todaySales.reduce((acc, s) => acc + (s.grandTotal || s.totalAmount || 0), 0);
  const todayTyresCount = todaySales.reduce((acc, s) => {
    return acc + s.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
  }, 0);

  const filteredHistorySales = useMemo(() => {
    const sales = db.getSales().filter(s => s.outletId === outletId);
    return sales.filter(s => {
      const saleDate = new Date(s.date || s.createdAt);
      const saleDateStr = (s.date || s.createdAt).slice(0, 10);

      if (historyTimeFilter === 'TODAY') return saleDateStr === todayStr;
      if (historyTimeFilter === 'WEEK') return ((now - saleDate) / 86400000) <= 7;
      if (historyTimeFilter === 'MONTH') return ((now - saleDate) / 86400000) <= 30;
      if (historyTimeFilter === 'YEAR') return ((now - saleDate) / 86400000) <= 365;
      return true;
    });
  }, [outletId, historyTimeFilter, successBanner]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* Showroom Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-slate-800 text-amber-300 flex items-center justify-center font-bold text-lg shadow-xs">
            KT
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-lg font-bold text-slate-900 font-sans">{outlet?.name}</h1>
              <span className="text-[11px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold border border-slate-200">
                Showroom Active
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {outlet?.address} · Ph: {outlet?.phone}
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          <div className="bg-slate-50 px-3.5 py-1.5 rounded-xl border border-slate-200 text-right">
            <span className="text-slate-400 uppercase font-semibold text-[10px] block">Today's Revenue</span>
            <span className="text-sm font-bold text-slate-900">{formatINR(todayRevenue)}</span>
          </div>
          <div className="bg-slate-50 px-3.5 py-1.5 rounded-xl border border-slate-200 text-right">
            <span className="text-slate-400 uppercase font-semibold text-[10px] block">Tyres Sold Today</span>
            <span className="text-sm font-bold text-slate-900">{todayTyresCount} tyres</span>
          </div>
        </div>
      </div>

      {successBanner && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button onClick={() => setSuccessBanner('')} className="text-emerald-700 underline text-xs">Dismiss</button>
        </div>
      )}

      {/* ── TAB 1: FAST TYRE SALE COUNTER ──────────────────────────────────── */}
      {activeTab === 'pos' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Steps 1-3 */}
          <div className="lg:col-span-7 space-y-4">
            
            {/* Step 1: Vehicle Type */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-2.5">
              <div className="flex items-center space-x-2 text-slate-800">
                <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-[11px]">1</span>
                <h3 className="font-bold text-xs">Choose Vehicle / Tyre Type</h3>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {TYRE_CATEGORIES.map(cat => {
                  const isSelected = selectedCategory === cat.label;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleSelectCategory(cat.label)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-slate-800 text-white border-slate-800 shadow-xs' 
                          : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <div className="text-base mb-0.5">{cat.icon}</div>
                      <div className="font-bold text-xs">{cat.label}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Brand */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-2.5">
              <div className="flex items-center space-x-2 text-slate-800">
                <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-[11px]">2</span>
                <h3 className="font-bold text-xs">Choose Tyre Brand</h3>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TYRE_BRANDS.map(brand => {
                  const isSelected = selectedBrand === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => handleSelectBrand(brand)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-slate-800 text-white shadow-xs' 
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {brand}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Size & Pattern */}
            <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-slate-800">
                  <span className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center font-bold text-[11px]">3</span>
                  <h3 className="font-bold text-xs">Select Tyre Size & Model</h3>
                </div>
                <span className="text-[11px] text-slate-400 font-medium">
                  {matchingSkus.length} model(s) in {selectedBrand}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {matchingSkus.length === 0 ? (
                  <div className="col-span-2 text-center py-4 bg-slate-50 rounded-xl text-slate-400 text-xs">
                    No matching stock for {selectedBrand} {selectedCategory}. Pick another brand above.
                  </div>
                ) : (
                  matchingSkus.map(sku => {
                    const isSelected = currentSelectedSku?.id === sku.id;
                    return (
                      <div
                        key={sku.id}
                        onClick={() => handleSelectSku(sku)}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-start space-x-2.5 ${
                          isSelected 
                            ? 'bg-slate-50 border-slate-700 ring-1 ring-slate-700 shadow-xs' 
                            : 'bg-slate-50/50 border-slate-200 hover:bg-white hover:border-slate-300'
                        }`}
                      >
                        <img src={sku.image} alt={sku.name} className="w-12 h-12 rounded-lg object-cover border border-slate-200 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-xs text-slate-900 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                              {sku.size}
                            </span>
                            <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                              sku.quantity <= 5 ? 'bg-amber-100 text-amber-800' : 'bg-slate-200 text-slate-800'
                            }`}>
                              {sku.quantity} in stock
                            </span>
                          </div>
                          <div className="font-bold text-xs text-slate-800 mt-1 truncate">{sku.name}</div>
                          <div className="font-bold text-slate-900 text-xs mt-0.5">{formatINR(sku.rate)}</div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>

          {/* Right Side Billing Box */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 shadow-sm p-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <Zap className="w-4 h-4 text-slate-700" />
                <h2 className="font-bold text-slate-900 text-sm">Quick Tyre Invoice</h2>
              </div>
              <span className="text-[11px] font-medium text-slate-500">Instant Counter POS</span>
            </div>

            {currentSelectedSku && (
              <div className="p-3 bg-slate-900 text-white rounded-xl space-y-1 text-xs">
                <div className="flex justify-between font-bold text-amber-300">
                  <span>{currentSelectedSku.brand} {currentSelectedSku.category}</span>
                  <span className="bg-slate-800 px-1.5 py-0.5 rounded text-white font-mono">{currentSelectedSku.size}</span>
                </div>
                <div className="font-semibold text-slate-200">{currentSelectedSku.name}</div>
                <div className="text-[11px] text-slate-400 pt-1 flex justify-between">
                  <span>Warranty: {currentSelectedSku.warranty}</span>
                  <span className="text-emerald-400 font-bold">{availableStock} in stock</span>
                </div>
              </div>
            )}

            <form onSubmit={handleQuickSaleSubmit} className="space-y-3.5 text-xs">
              
              {/* Quantity */}
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Quantity</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 4, 5].map(q => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuantity(q)}
                      className={`py-1.5 rounded-lg font-bold text-xs border transition-all cursor-pointer ${
                        quantity === q ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 border-slate-200 hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      {q} {q === 4 ? '(Set)' : 'Tyres'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Price & Vehicle No */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Price / Tyre (₹)</label>
                  <input
                    type="number"
                    value={customPrice}
                    onChange={e => setCustomPrice(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg font-bold text-slate-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Vehicle No</label>
                  <input
                    type="text"
                    value={vehicleNo}
                    onChange={e => setVehicleNo(e.target.value)}
                    placeholder="AS-01-EA-4411"
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg uppercase font-mono font-bold"
                  />
                </div>
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Customer Name</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={e => setCustomerName(e.target.value)}
                    placeholder="Customer name"
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Customer Phone</label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={e => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {/* Fitting */}
              <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-800">Wheel Balancing & Fitment</div>
                  <div className="text-[10px] text-slate-400">+₹75 per tyre</div>
                </div>
                <input
                  type="checkbox"
                  checked={includeFitting}
                  onChange={e => setIncludeFitting(e.target.checked)}
                  className="w-4 h-4 accent-slate-800 rounded"
                />
              </div>

              {/* Payment Mode */}
              <div className="grid grid-cols-2 gap-1.5">
                {['UPI / PhonePe', 'Bank Card', 'Cash Counter', 'Fleet Credit'].map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setPaymentMode(mode)}
                    className={`p-1.5 rounded-lg border text-[11px] font-semibold transition-all cursor-pointer ${
                      paymentMode === mode ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {/* Summary */}
              <div className="bg-slate-900 text-white p-3.5 rounded-xl space-y-1 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Gross: {quantity} x {formatINR(customPrice)}</span>
                  <span>{formatINR(baseSubtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>GST (28%):</span>
                  <span>{formatINR(gstAmount)}</span>
                </div>
                <div className="flex justify-between font-bold text-white text-sm pt-1.5 border-t border-slate-800">
                  <span>Grand Total:</span>
                  <span className="text-amber-300 text-base">{formatINR(grandTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 shadow-sm active:scale-[0.99] transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Log Sale & Deduct Stock ({formatINR(grandTotal)})</span>
              </button>

            </form>
          </div>

        </div>
      )}

      {/* ── TAB 2: SALES LOG WITH FILTERS ──────────────────────────────────── */}
      {activeTab === 'sales_history' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Showroom Sales History</h2>
              <p className="text-xs text-slate-500">Every tyre sale logged at {outlet?.name}</p>
            </div>

            <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
              {[
                { id: 'TODAY', label: 'Today' },
                { id: 'WEEK', label: 'This Week' },
                { id: 'MONTH', label: 'This Month' },
                { id: 'YEAR', label: 'This Year' },
                { id: 'ALL', label: 'All' }
              ].map(p => (
                <button
                  key={p.id}
                  onClick={() => setHistoryTimeFilter(p.id)}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    historyTimeFilter === p.id ? 'bg-slate-800 text-white font-bold' : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-3">Invoice No</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Vehicle / Customer</th>
                  <th className="py-2.5 px-3">Tyre Description</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3">Payment</th>
                  <th className="py-2.5 px-3 text-right">Taxable</th>
                  <th className="py-2.5 px-3 text-right font-bold">Total</th>
                  <th className="py-2.5 px-3 text-center">Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredHistorySales.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{s.invoiceNo}</td>
                    <td className="py-2.5 px-3 text-slate-600">{formatDate(s.date)}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{s.vehicleNo || 'Retail'}</div>
                      <div className="text-[10px] text-slate-500">{s.customerName}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-800 font-medium">
                      {s.items.map((it, idx) => (
                        <span key={idx}>{it.skuName} ({it.size})</span>
                      ))}
                    </td>
                    <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                      {s.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0)}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{s.paymentMode}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatINR(s.taxableAmount)}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{formatINR(s.grandTotal || s.totalAmount)}</td>
                    <td className="py-2.5 px-3 text-center">
                      <button onClick={() => setActiveInvoice(s)} className="p-1 bg-white border border-slate-200 rounded text-slate-600 hover:text-slate-900">
                        <Eye className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 3: SHOWROOM STOCK ─────────────────────────────────────────── */}
      {activeTab === 'stock_view' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div className="pb-3 border-b border-stone-200">
            <h2 className="text-sm font-bold text-slate-900">Showroom Tyre Stock (Read-Only)</h2>
            <p className="text-xs text-slate-500">Live stock counts for {outlet?.name}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {outletInventory.map(item => (
              <div key={item.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                <div className="flex items-start space-x-2.5">
                  <img src={item.image} alt={item.name} className="w-11 h-11 rounded-lg object-cover border border-slate-200 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] uppercase font-bold text-slate-400">{item.brand}</span>
                    <h4 className="font-bold text-slate-900 text-xs truncate">{item.name}</h4>
                    <p className="text-[10px] text-slate-500 font-mono">{item.size}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
                  <span className="text-slate-500">In Stock:</span>
                  <span className={`font-bold ${item.isLowStock ? 'text-amber-800' : 'text-slate-900'}`}>
                    {item.quantity} tyres
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <InvoiceModal sale={activeInvoice} onClose={() => setActiveInvoice(null)} />

    </div>
  );
}
