// src/pages/InventoryDashboard.jsx
import React, { useState, useMemo } from 'react';
import { 
  Boxes, 
  ArrowRightLeft, 
  PackagePlus, 
  History, 
  AlertTriangle, 
  CheckCircle2, 
  Search, 
  SlidersHorizontal,
  Building2, 
  Truck, 
  Plus, 
  RefreshCw,
  Eye,
  ShieldAlert
} from 'lucide-react';
import { db, TYRE_CATEGORIES, TYRE_BRANDS, formatINR, formatDate } from '../services/db';

export default function InventoryDashboard({ currentUser, activeTab }) {
  const outlets = db.getOutlets();
  const skus = db.getSkus();

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedBrandFilter, setSelectedBrandFilter] = useState('ALL');
  const [matrixFilterOnlyLow, setMatrixFilterOnlyLow] = useState(false);

  // Transfer Modal State
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [transferFrom, setTransferFrom] = useState(outlets[0]?.id || 'out_1');
  const [transferTo, setTransferTo] = useState(outlets[1]?.id || 'out_2');
  const [transferSku, setTransferSku] = useState(skus[0]?.id || 'tyre_1');
  const [transferQty, setTransferQty] = useState(10);
  const [transferDriver, setTransferDriver] = useState('');
  const [transferNote, setTransferNote] = useState('');

  // Add Stock Modal State
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const [addOutletId, setAddOutletId] = useState(outlets[0]?.id || 'out_1');
  const [addSkuId, setAddSkuId] = useState(skus[0]?.id || 'tyre_1');
  const [addQuantity, setAddQuantity] = useState(25);
  const [addNote, setAddNote] = useState('Manufacturer Factory Consignment Delivery');

  const [notification, setNotification] = useState('');

  // Full inventory matrix
  const inventoryMatrix = useMemo(() => {
    return db.getAllInventoryMatrix();
  }, [notification, activeTab]);

  // Movement Transfers Log
  const transfersLog = useMemo(() => {
    return db.getTransfers();
  }, [notification, activeTab]);

  // Filtered Matrix Rows
  const filteredMatrix = useMemo(() => {
    return inventoryMatrix.filter(item => {
      const matchCat = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchBrand = selectedBrandFilter === 'ALL' || item.brand === selectedBrandFilter;
      const matchQuery = !searchQuery || 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.size.toLowerCase().includes(searchQuery.toLowerCase());
      const matchLow = !matrixFilterOnlyLow || item.hasLowStock;
      return matchCat && matchBrand && matchQuery && matchLow;
    });
  }, [inventoryMatrix, selectedCategory, selectedBrandFilter, searchQuery, matrixFilterOnlyLow]);

  // Overall Inventory Stats
  const totalTyresInNetwork = inventoryMatrix.reduce((acc, it) => acc + it.totalStock, 0);
  const totalLowStockSkus = inventoryMatrix.filter(it => it.hasLowStock).length;
  const totalSkusCount = skus.length;

  // Handle Transfer Submit
  const handleExecuteTransfer = (e) => {
    e.preventDefault();
    if (transferFrom === transferTo) {
      alert('Source and destination showrooms must be different.');
      return;
    }
    if (transferQty <= 0) {
      alert('Quantity must be greater than 0.');
      return;
    }

    try {
      db.transferStock({
        fromOutletId: transferFrom,
        toOutletId: transferTo,
        skuId: transferSku,
        quantity: transferQty,
        driverName: transferDriver.trim() || 'Kamrup Dedicated Tyre Fleet',
        note: transferNote.trim()
      });

      setNotification(`Tyre transfer of ${transferQty} units dispatched successfully!`);
      setShowTransferModal(false);
      setTransferDriver('');
      setTransferNote('');
    } catch (err) {
      alert(err.message);
    }
  };

  // Handle Add Factory Stock
  const handleExecuteAddStock = (e) => {
    e.preventDefault();
    if (addQuantity <= 0) {
      alert('Quantity must be greater than 0.');
      return;
    }

    db.addStock(addOutletId, addSkuId, addQuantity, addNote);
    setNotification(`Successfully received +${addQuantity} tyres into ${db.getOutlet(addOutletId)?.name}!`);
    setShowAddStockModal(false);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center font-bold text-xl shadow-md">
            <Boxes className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-stone-900 font-sans">Central Tyre Depot & Inventory Matrix</h1>
            <p className="text-xs text-stone-500 mt-0.5">
              Live multi-outlet tyre monitoring, inter-district transfers & safety threshold alerts
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setShowAddStockModal(true)}
            className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors border border-stone-300"
          >
            <PackagePlus className="w-4 h-4 text-stone-600" />
            <span>Receive Consignment</span>
          </button>

          <button
            onClick={() => setShowTransferModal(true)}
            className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md transition-all cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Initiate Transfer</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification('')} className="text-emerald-700 underline text-xs">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Total Network Stock</span>
            <div className="text-2xl font-black text-stone-900 mt-1">{totalTyresInNetwork.toLocaleString('en-IN')} <span className="text-xs font-normal text-stone-400">tyres</span></div>
            <div className="text-[11px] text-stone-500 mt-0.5">Across {outlets.length} active regional fitting hubs</div>
          </div>
          <div className="p-3 bg-stone-100 rounded-xl text-stone-700">
            <Boxes className="w-6 h-6 text-stone-900" />
          </div>
        </div>

        <div className={`p-5 rounded-2xl border shadow-sm flex items-center justify-between ${
          totalLowStockSkus > 0 ? 'bg-amber-50/70 border-amber-300 text-amber-900' : 'bg-white border-stone-200'
        }`}>
          <div>
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Low Stock Breaches</span>
            <div className="text-2xl font-black text-stone-900 mt-1">{totalLowStockSkus} <span className="text-xs font-normal text-stone-500">alerts</span></div>
            <div className="text-[11px] text-stone-500 mt-0.5">SKUs at or below safety buffer threshold</div>
          </div>
          <div className="p-3 bg-amber-100 rounded-xl text-amber-800">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-stone-400 uppercase tracking-wider">Tyre SKUs Registered</span>
            <div className="text-2xl font-black text-stone-900 mt-1">{totalSkusCount} <span className="text-xs font-normal text-stone-400">sizes</span></div>
            <div className="text-[11px] text-stone-500 mt-0.5">MRF, Apollo, CEAT, Bridgestone, Michelin</div>
          </div>
          <div className="p-3 bg-stone-100 rounded-xl text-stone-700">
            <SlidersHorizontal className="w-6 h-6 text-stone-900" />
          </div>
        </div>
      </div>

      {/* ── TAB: STOCK MATRIX ────────────────────────────────────────────── */}
      {(activeTab === 'stock_matrix' || !activeTab) && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          
          {/* Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by tyre name, size (e.g. 185/65, 215/60)..."
                className="w-full pl-9 pr-3 py-2 text-xs bg-stone-50 border border-stone-200 rounded-xl focus:ring-2 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center space-x-2 text-xs">
              <select
                value={selectedBrandFilter}
                onChange={(e) => setSelectedBrandFilter(e.target.value)}
                className="p-2 bg-stone-50 border border-stone-300 rounded-xl font-bold text-stone-800"
              >
                <option value="ALL">All Brands</option>
                {TYRE_BRANDS.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>

              <button
                onClick={() => setMatrixFilterOnlyLow(!matrixFilterOnlyLow)}
                className={`px-3 py-1.5 rounded-lg font-bold flex items-center space-x-1.5 transition-colors border ${
                  matrixFilterOnlyLow 
                    ? 'bg-amber-100 text-amber-900 border-amber-300' 
                    : 'bg-stone-50 text-stone-600 border-stone-200 hover:bg-stone-100'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Low Stock Only</span>
              </button>
            </div>
          </div>

          {/* Matrix Table */}
          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-100 text-stone-700 font-bold border-b border-stone-200">
                <tr>
                  <th className="py-3 px-3">Tyre</th>
                  <th className="py-3 px-3">Brand & Pattern</th>
                  <th className="py-3 px-3">Size & Speed</th>
                  <th className="py-3 px-3 text-right">Dealer Rate</th>
                  {outlets.map(out => (
                    <th key={out.id} className="py-3 px-3 text-center bg-stone-100/80">
                      <div>{out.city}</div>
                      <div className="text-[10px] text-stone-400 font-normal">{out.code}</div>
                    </th>
                  ))}
                  <th className="py-3 px-3 text-right bg-stone-200/60 font-bold">Total Network</th>
                  <th className="py-3 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredMatrix.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/80 transition-colors">
                    
                    {/* Visual Image */}
                    <td className="py-2.5 px-3">
                      <img 
                        src={item.image} 
                        alt={item.name}
                        className="w-10 h-10 rounded-lg object-cover border border-stone-200 shadow-sm"
                      />
                    </td>

                    {/* Name */}
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-stone-900">{item.name}</div>
                      <div className="text-[10px] text-stone-400">{item.brand} · {item.category}</div>
                    </td>

                    {/* Size */}
                    <td className="py-2.5 px-3 text-stone-700">
                      <div className="font-mono font-bold">{item.size}</div>
                      <div className="text-[10px] text-stone-400">{item.type}</div>
                    </td>

                    {/* Pricing */}
                    <td className="py-2.5 px-3 text-right">
                      <div className="font-bold text-stone-900">{formatINR(item.rate)}</div>
                      <div className="text-[10px] text-stone-400">MRP {formatINR(item.mrp)}</div>
                    </td>

                    {/* Outlet columns */}
                    {outlets.map(out => {
                      const stockInfo = item.outletStock[out.id] || { quantity: 0, isLow: true, threshold: 10 };
                      return (
                        <td 
                          key={out.id}
                          className={`py-2.5 px-3 text-center font-mono font-bold ${
                            stockInfo.quantity === 0 
                              ? 'bg-red-50 text-red-700' 
                              : stockInfo.isLow 
                              ? 'bg-amber-50 text-amber-900' 
                              : 'text-stone-800'
                          }`}
                        >
                          <div className="flex items-center justify-center space-x-1">
                            <span>{stockInfo.quantity}</span>
                            {stockInfo.isLow && (
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title={`Below min threshold (${stockInfo.threshold})`}></span>
                            )}
                          </div>
                        </td>
                      );
                    })}

                    {/* Total Stock */}
                    <td className="py-2.5 px-3 text-right font-black text-stone-900 bg-stone-50/50 font-mono text-sm">
                      {item.totalStock} <span className="text-[10px] font-normal text-stone-400">tyres</span>
                    </td>

                    {/* Transfer Button */}
                    <td className="py-2.5 px-3 text-center">
                      <button
                        onClick={() => {
                          setTransferSku(item.id);
                          setShowTransferModal(true);
                        }}
                        className="px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-lg text-[11px] font-bold transition-colors border border-stone-300 cursor-pointer"
                      >
                        Transfer
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      )}

      {/* ── TAB: MOVEMENT LOG ────────────────────────────────────────────── */}
      {activeTab === 'movement_log' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
          <div className="pb-4 border-b border-stone-200">
            <h2 className="text-base font-bold text-stone-900">Tyre Movement & Consignment Audit Log</h2>
            <p className="text-xs text-stone-500">Every dispatch, receipt, and transfer tracked with carrier vehicle registration</p>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-stone-100 text-stone-600 font-semibold border-b border-stone-200">
                <tr>
                  <th className="py-3 px-3.5">Log #</th>
                  <th className="py-3 px-3.5">Date</th>
                  <th className="py-3 px-3.5">Source (From)</th>
                  <th className="py-3 px-3.5">Destination (To)</th>
                  <th className="py-3 px-3.5">Tyre Model</th>
                  <th className="py-3 px-3.5 text-right">Quantity</th>
                  <th className="py-3 px-3.5">Driver & Vehicle</th>
                  <th className="py-3 px-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {transfersLog.map((log) => (
                  <tr key={log.id} className="hover:bg-stone-50">
                    <td className="py-3 px-3.5 font-bold font-mono text-stone-900">{log.id}</td>
                    <td className="py-3 px-3.5 text-stone-600">{formatDate(log.date)}</td>
                    <td className="py-3 px-3.5 font-semibold text-stone-800">{log.fromOutletName}</td>
                    <td className="py-3 px-3.5 font-bold text-amber-700">{log.toOutletName}</td>
                    <td className="py-3 px-3.5 text-stone-800">{log.skuName}</td>
                    <td className="py-3 px-3.5 text-right font-bold text-stone-900">{log.quantity} tyres</td>
                    <td className="py-3 px-3.5 text-stone-500">
                      <div>{log.driverName || 'Kamrup Dedicated Carrier'}</div>
                      {log.note && <div className="text-[10px] text-stone-400 truncate max-w-xs">{log.note}</div>}
                    </td>
                    <td className="py-3 px-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                        {log.status || 'COMPLETED'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── MODAL: TRANSFER ──────────────────────────────────────────────── */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-stone-900 text-white border-b border-stone-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <ArrowRightLeft className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold">Initiate Inter-Hub Tyre Transfer</h3>
              </div>
              <button onClick={() => setShowTransferModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleExecuteTransfer} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">From Showroom / Depot</label>
                  <select
                    value={transferFrom}
                    onChange={(e) => setTransferFrom(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-medium"
                    required
                  >
                    {outlets.map(o => (
                      <option key={o.id} value={o.id}>{o.name} ({o.city})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">To Destination Hub</label>
                  <select
                    value={transferTo}
                    onChange={(e) => setTransferTo(e.target.value)}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-medium"
                    required
                  >
                    {outlets.map(o => (
                      <option key={o.id} value={o.id}>{o.name} ({o.city})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Select Tyre Model</label>
                <select
                  value={transferSku}
                  onChange={(e) => setTransferSku(e.target.value)}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-medium"
                  required
                >
                  {skus.map(s => (
                    <option key={s.id} value={s.id}>{s.brand} {s.name} — {s.size} ({s.category})</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Quantity (Tyres)</label>
                  <input
                    type="number"
                    min="1"
                    value={transferQty}
                    onChange={(e) => setTransferQty(Number(e.target.value))}
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-bold text-stone-900"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Carrier / Driver Vehicle</label>
                  <input
                    type="text"
                    value={transferDriver}
                    onChange={(e) => setTransferDriver(e.target.value)}
                    placeholder="e.g. Biren Kalita (AS-01-EC-4011)"
                    className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Transfer Note</label>
                <input
                  type="text"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="e.g. Replenishment for commercial taxi orders"
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                />
              </div>

              <div className="pt-3 border-t border-stone-200 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-stone-950 rounded-xl font-bold shadow-md cursor-pointer"
                >
                  Confirm & Transfer Tyres
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD FACTORY STOCK ─────────────────────────────────────── */}
      {showAddStockModal && (
        <div className="fixed inset-0 z-50 bg-stone-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-stone-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 bg-stone-900 text-white border-b border-stone-800 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <PackagePlus className="w-5 h-5 text-emerald-400" />
                <h3 className="font-bold">Receive Factory Tyre Consignment</h3>
              </div>
              <button onClick={() => setShowAddStockModal(false)} className="text-stone-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleExecuteAddStock} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Receiving Showroom / Depot</label>
                <select
                  value={addOutletId}
                  onChange={(e) => setAddOutletId(e.target.value)}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-medium"
                  required
                >
                  {outlets.map(o => (
                    <option key={o.id} value={o.id}>{o.name} ({o.city})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Tyre Brand & Model</label>
                <select
                  value={addSkuId}
                  onChange={(e) => setAddSkuId(e.target.value)}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-medium"
                  required
                >
                  {skus.map(s => (
                    <option key={s.id} value={s.id}>{s.brand} {s.name} — {s.size} ({s.category})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Added Quantity (Tyres)</label>
                <input
                  type="number"
                  min="1"
                  value={addQuantity}
                  onChange={(e) => setAddQuantity(Number(e.target.value))}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl font-bold text-stone-900"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-stone-600 uppercase mb-1">Consignment Invoice Ref</label>
                <input
                  type="text"
                  value={addNote}
                  onChange={(e) => setAddNote(e.target.value)}
                  className="w-full p-2 bg-stone-50 border border-stone-300 rounded-xl"
                  required
                />
              </div>

              <div className="pt-3 border-t border-stone-200 flex justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setShowAddStockModal(false)}
                  className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-700 hover:bg-emerald-600 text-white rounded-xl font-bold shadow-md cursor-pointer"
                >
                  Add to Tyre Inventory
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
