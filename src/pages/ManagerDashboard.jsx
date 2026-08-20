// src/pages/ManagerDashboard.jsx — Unified Dashboard for Head Office / Admin
import React, { useState, useMemo } from 'react';
import { 
  BarChart3, 
  Boxes, 
  Building2, 
  FileSpreadsheet, 
  ArrowRightLeft, 
  PackagePlus, 
  Download, 
  Printer, 
  CheckCircle2, 
  Search, 
  Eye, 
  Car,
  Users,
  Filter,
  Calendar,
  Layers,
  Store
} from 'lucide-react';
import { db, formatINR, formatDate } from '../services/db';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import InvoiceModal from '../components/InvoiceModal';

export default function ManagerDashboard({ currentUser }) {
  const outlets = db.getOutlets();
  const skus = db.getSkus();
  const allSales = db.getSales();
  const allInventory = db.getInventory();

  // Navigation tab
  const [activeTab, setActiveTab] = useState('sales_audit'); // 'sales_audit', 'inventory', 'reports', 'outlets'

  // Time & Outlet Filters
  const [timeFilter, setTimeFilter] = useState('TODAY'); // 'TODAY', 'WEEK', 'MONTH', 'YEAR', 'ALL'
  const [selectedOutlet, setSelectedOutlet] = useState('ALL'); // 'ALL' or specific outletId
  const [searchQuery, setSearchQuery] = useState('');
  const [activeInvoice, setActiveInvoice] = useState(null);
  const [notification, setNotification] = useState('');

  // Modals
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [trFrom, setTrFrom] = useState(outlets[0]?.id || 'out_1');
  const [trTo, setTrTo] = useState(outlets[1]?.id || 'out_2');
  const [trSku, setTrSku] = useState(skus[0]?.id || 'tyre_1');
  const [trQty, setTrQty] = useState(10);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addOutlet, setAddOutlet] = useState(outlets[0]?.id || 'out_1');
  const [addSku, setAddSku] = useState(skus[0]?.id || 'tyre_1');
  const [addQty, setAddQty] = useState(20);

  // Filter Sales Logic
  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    return allSales.filter(s => {
      // 1. Outlet Filter
      if (selectedOutlet !== 'ALL' && s.outletId !== selectedOutlet) {
        return false;
      }

      // 2. Time Filter
      const saleDate = new Date(s.date || s.createdAt);
      const saleDateStr = (s.date || s.createdAt).slice(0, 10);

      if (timeFilter === 'TODAY') {
        if (saleDateStr !== todayStr) return false;
      } else if (timeFilter === 'WEEK') {
        const diffDays = (now - saleDate) / (1000 * 60 * 60 * 24);
        if (diffDays > 7 || diffDays < 0) return false;
      } else if (timeFilter === 'MONTH') {
        const diffDays = (now - saleDate) / (1000 * 60 * 60 * 24);
        if (diffDays > 30 || diffDays < 0) return false;
      } else if (timeFilter === 'YEAR') {
        const diffDays = (now - saleDate) / (1000 * 60 * 60 * 24);
        if (diffDays > 365 || diffDays < 0) return false;
      }

      // 3. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchInv = s.invoiceNo?.toLowerCase().includes(q);
        const matchCust = s.customerName?.toLowerCase().includes(q);
        const matchVeh = s.vehicleNo?.toLowerCase().includes(q);
        const matchOut = s.outletName?.toLowerCase().includes(q);
        const matchItem = s.items?.some(it => it.skuName?.toLowerCase().includes(q) || it.size?.toLowerCase().includes(q));
        if (!matchInv && !matchCust && !matchVeh && !matchOut && !matchItem) return false;
      }

      return true;
    });
  }, [allSales, timeFilter, selectedOutlet, searchQuery, notification]);

  // Aggregate Calculations for current filter scope
  const totalRevenue = filteredSales.reduce((acc, s) => acc + (s.grandTotal || s.totalAmount || 0), 0);
  const totalTaxable = filteredSales.reduce((acc, s) => acc + (s.taxableAmount || 0), 0);
  const totalGST = filteredSales.reduce((acc, s) => acc + (s.gstAmount || 0), 0);
  const totalTyresSold = filteredSales.reduce((acc, s) => {
    return acc + s.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0);
  }, 0);

  const totalStockInNetwork = allInventory.reduce((acc, i) => acc + Number(i.quantity || 0), 0);

  // Breakdown per Outlet under the current Time Filter
  const outletCardsData = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);

    return outlets.map(out => {
      // Sales matching time filter
      const outSales = allSales.filter(s => {
        if (s.outletId !== out.id) return false;
        const saleDate = new Date(s.date || s.createdAt);
        const saleDateStr = (s.date || s.createdAt).slice(0, 10);

        if (timeFilter === 'TODAY') return saleDateStr === todayStr;
        if (timeFilter === 'WEEK') return ((now - saleDate) / 86400000) <= 7;
        if (timeFilter === 'MONTH') return ((now - saleDate) / 86400000) <= 30;
        if (timeFilter === 'YEAR') return ((now - saleDate) / 86400000) <= 365;
        return true;
      });

      const rev = outSales.reduce((acc, s) => acc + (s.grandTotal || s.totalAmount || 0), 0);
      const tyres = outSales.reduce((acc, s) => acc + s.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0), 0);
      const stock = allInventory.filter(i => i.outletId === out.id).reduce((acc, i) => acc + Number(i.quantity || 0), 0);

      // Today specific sales
      const todaySales = allSales.filter(s => s.outletId === out.id && (s.date || s.createdAt).slice(0, 10) === todayStr);
      const todayRev = todaySales.reduce((acc, s) => acc + (s.grandTotal || s.totalAmount || 0), 0);

      return {
        ...out,
        salesCount: outSales.length,
        revenue: rev,
        tyresSold: tyres,
        stockCount: stock,
        todayRevenue: todayRev,
        todayCount: todaySales.length
      };
    });
  }, [outlets, allSales, allInventory, timeFilter, notification]);

  // Execute Stock Transfer
  const handleTransferSubmit = (e) => {
    e.preventDefault();
    if (trFrom === trTo) {
      alert('Source and destination showrooms must be different.');
      return;
    }
    try {
      db.transferStock({
        fromOutletId: trFrom,
        toOutletId: trTo,
        skuId: trSku,
        quantity: trQty,
        note: 'Central rebalance'
      });
      setNotification(`Transferred ${trQty} tyres successfully!`);
      setShowTransferModal(false);
    } catch (err) {
      alert(err.message);
    }
  };

  // Execute Add Stock
  const handleAddStockSubmit = (e) => {
    e.preventDefault();
    db.addStock(addOutlet, addSku, addQty, 'Factory Consignment');
    setNotification(`Added +${addQty} tyres to ${db.getOutlet(addOutlet)?.name}!`);
    setShowAddModal(false);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Invoice No', 'Date', 'Showroom', 'Vehicle No', 'Customer', 'Phone', 'Payment Mode', 'Tyre Item', 'Qty', 'Taxable Val', 'GST (28%)', 'Total Billed'];
    const rows = filteredSales.map(s => [
      `"${s.invoiceNo}"`,
      `"${s.date || s.createdAt.slice(0,10)}"`,
      `"${s.outletName}"`,
      `"${s.vehicleNo || 'Retail'}"`,
      `"${s.customerName}"`,
      `"${s.customerPhone || ''}"`,
      `"${s.paymentMode}"`,
      `"${s.items[0]?.skuName || ''} (${s.items[0]?.size || ''})"`,
      s.items[0]?.quantity || 1,
      s.taxableAmount,
      s.gstAmount,
      s.grandTotal
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `Kamrup_Tyres_Sales_${timeFilter}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export PDF
  const handleExportPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    doc.setFillColor(51, 65, 85); // Slate subtle
    doc.rect(0, 0, 210, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text('KAMRUP TYRES — CONSOLIDATED SALES & GST STATEMENT (28%)', 14, 14);

    doc.setTextColor(70, 70, 70);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Filter Scope: ${selectedOutlet === 'ALL' ? 'All Outlets Consolidated' : db.getOutlet(selectedOutlet)?.name} | Period: ${timeFilter}`, 14, 29);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-IN')}`, 14, 34);

    const outletTableRows = outletCardsData.map(o => [
      o.name,
      o.city,
      o.salesCount,
      `${o.tyresSold} tyres`,
      `${o.stockCount} in stock`,
      formatINR(o.revenue)
    ]);

    doc.autoTable({
      startY: 38,
      head: [['Showroom Name', 'City', 'Bills', 'Tyres Sold', 'Current Stock', 'Total Revenue']],
      body: outletTableRows,
      theme: 'grid',
      headStyles: { fillColor: [71, 85, 105], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2.5 }
    });

    const finalY = doc.lastAutoTable.finalY + 8;
    const salesSampleRows = filteredSales.slice(0, 15).map(s => [
      s.invoiceNo,
      s.date || s.createdAt.slice(0,10),
      s.outletCity,
      s.vehicleNo || 'Retail',
      s.items[0]?.skuName || 'Tyre',
      s.paymentMode,
      formatINR(s.taxableAmount),
      formatINR(s.grandTotal)
    ]);

    doc.autoTable({
      startY: finalY,
      head: [['Invoice No', 'Date', 'Outlet', 'Vehicle', 'Tyre Item', 'Mode', 'Taxable', 'Total']],
      body: salesSampleRows,
      theme: 'striped',
      headStyles: { fillColor: [100, 116, 139], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 7.5, cellPadding: 2 }
    });

    doc.save(`Kamrup_Tyres_Sales_Statement_${timeFilter}_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  const getTimeLabel = () => {
    if (timeFilter === 'TODAY') return "Today's";
    if (timeFilter === 'WEEK') return "This Week's";
    if (timeFilter === 'MONTH') return "This Month's";
    if (timeFilter === 'YEAR') return "This Year's";
    return "All Time";
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 rounded-xl bg-slate-800 text-amber-400 flex items-center justify-center font-bold text-lg shadow-sm">
            KT
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-slate-900 font-sans">Head Office Master Console</h1>
              <span className="text-[11px] px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold border border-slate-200">
                Consolidated + Single Outlet View
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Live showroom sales tracking, central tyre matrix, and GST 28% accounting
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowAddModal(true)}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border border-slate-300 transition-colors cursor-pointer"
          >
            <PackagePlus className="w-4 h-4 text-slate-600" />
            <span>Add Stock</span>
          </button>
          <button
            onClick={() => setShowTransferModal(true)}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl text-xs font-semibold flex items-center space-x-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <ArrowRightLeft className="w-4 h-4" />
            <span>Transfer Tyres</span>
          </button>
        </div>
      </div>

      {notification && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center justify-between animate-in fade-in">
          <div className="flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{notification}</span>
          </div>
          <button onClick={() => setNotification('')} className="text-emerald-700 underline text-xs">Dismiss</button>
        </div>
      )}

      {/* ── FILTER CONTROL BAR: SINGLE vs ALL OUTLETS + TIME PRESETS ─────────── */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm space-y-3">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Outlet Selector (Consolidated vs Single Outlet) */}
          <div className="flex items-center space-x-2">
            <Store className="w-4 h-4 text-slate-500 flex-shrink-0" />
            <span className="text-xs font-bold text-slate-700">Showroom Scope:</span>
            <select
              value={selectedOutlet}
              onChange={(e) => setSelectedOutlet(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-slate-400"
            >
              <option value="ALL">🌐 All Outlets Consolidated</option>
              {outlets.map(o => (
                <option key={o.id} value={o.id}>📍 {o.name} ({o.city})</option>
              ))}
            </select>
          </div>

          {/* Time Presets (Today, Week, Month, Year, All) */}
          <div className="flex items-center space-x-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <div className="flex items-center px-2 text-slate-500 text-[11px] font-bold">
              <Calendar className="w-3.5 h-3.5 mr-1" />
              <span>Period:</span>
            </div>
            {[
              { id: 'TODAY', label: 'Today' },
              { id: 'WEEK', label: 'This Week' },
              { id: 'MONTH', label: 'This Month' },
              { id: 'YEAR', label: 'This Year' },
              { id: 'ALL', label: 'All History' }
            ].map(p => (
              <button
                key={p.id}
                onClick={() => setTimeFilter(p.id)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  timeFilter === p.id 
                    ? 'bg-slate-800 text-white shadow-xs font-bold' 
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

        </div>

        {/* Quick Search */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3 text-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by invoice #, vehicle number, customer name, tyre size..."
              className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:bg-white"
            />
          </div>
          <span className="text-[11px] text-slate-500">
            Showing <strong className="text-slate-800">{filteredSales.length}</strong> matching transaction(s)
          </span>
        </div>

      </div>

      {/* ── KPI STATS CARDS (Reflects Filter Scope) ────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{getTimeLabel()} Sales Turnover</span>
          <div className="text-2xl font-black text-slate-900">{formatINR(totalRevenue)}</div>
          <div className="text-[11px] text-slate-500 font-medium">
            {selectedOutlet === 'ALL' ? 'Across all physical outlets' : `${db.getOutlet(selectedOutlet)?.name}`}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">{getTimeLabel()} Tyres Sold</span>
          <div className="text-2xl font-black text-slate-900">{totalTyresSold} <span className="text-xs font-normal text-slate-400">tyres</span></div>
          <div className="text-[11px] text-slate-500 font-medium">{filteredSales.length} total invoice tickets</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">GST Output Tax (28%)</span>
          <div className="text-2xl font-black text-slate-800">{formatINR(totalGST)}</div>
          <div className="text-[11px] text-slate-500 font-medium">Base Taxable: {formatINR(totalTaxable)}</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Available Stock</span>
          <div className="text-2xl font-black text-slate-900">
            {selectedOutlet === 'ALL' 
              ? `${totalStockInNetwork}` 
              : `${allInventory.filter(i => i.outletId === selectedOutlet).reduce((acc, i) => acc + Number(i.quantity || 0), 0)}`} <span className="text-xs font-normal text-slate-400">tyres</span>
          </div>
          <div className="text-[11px] text-slate-500 font-medium">Live showroom buffer</div>
        </div>
      </div>

      {/* ── SHOWROOM-BY-SHOWROOM CARDS (Single Outlet Comparison) ───────────── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-1.5">
            <Building2 className="w-4 h-4 text-slate-600" />
            <span>Showroom Individual & Consolidated Performance ({getTimeLabel()})</span>
          </h2>
          <span className="text-xs text-slate-400 font-medium">Click any outlet to filter view</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {outletCardsData.map(out => {
            const isSelected = selectedOutlet === out.id;
            return (
              <div
                key={out.id}
                onClick={() => setSelectedOutlet(isSelected ? 'ALL' : out.id)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                  isSelected 
                    ? 'bg-slate-800 text-white border-slate-800 shadow-md ring-2 ring-slate-400/40' 
                    : 'bg-white border-stone-200 hover:border-slate-300 hover:shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded ${
                      isSelected ? 'bg-slate-700 text-amber-300' : 'bg-slate-100 text-slate-700'
                    }`}>
                      {out.city}
                    </span>
                    <span className={`text-xs font-mono font-bold ${isSelected ? 'text-amber-300' : 'text-slate-600'}`}>
                      {out.stockCount} in stock
                    </span>
                  </div>

                  <h3 className={`font-bold text-sm mt-2 leading-snug ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                    {out.name}
                  </h3>
                  <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                    Lead: {out.manager}
                  </p>
                </div>

                <div className={`pt-2.5 border-t flex items-center justify-between ${isSelected ? 'border-slate-700' : 'border-slate-100'}`}>
                  <div>
                    <div className={`text-[10px] uppercase font-semibold ${isSelected ? 'text-slate-400' : 'text-slate-400'}`}>
                      {timeFilter} Sales
                    </div>
                    <div className={`text-base font-black ${isSelected ? 'text-amber-300' : 'text-slate-900'}`}>
                      {formatINR(out.revenue)}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`text-[10px] block ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                      {out.tyresSold} tyres ({out.salesCount} bills)
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── CLEAN TAB BAR ─────────────────────────────────────────────────── */}
      <div className="flex items-center space-x-2 border-b border-stone-200 pb-2 text-xs font-bold">
        {[
          { id: 'sales_audit', label: 'Sales Transactions Register', icon: FileSpreadsheet },
          { id: 'inventory', label: 'Live Stock Matrix Across Hubs', icon: Boxes },
          { id: 'reports', label: 'CA Audit & 28% GST Filing', icon: BarChart3 },
          { id: 'outlets', label: 'Showroom Hubs & Staff Logins', icon: Users }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 rounded-xl flex items-center space-x-2 transition-all cursor-pointer ${
                isActive ? 'bg-slate-800 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-50 border border-stone-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: SALES TRANSACTIONS REGISTER ─────────────────────────────── */}
      {activeTab === 'sales_audit' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {selectedOutlet === 'ALL' ? 'Consolidated Sales Register' : `${db.getOutlet(selectedOutlet)?.name} Sales Register`} ({getTimeLabel()})
              </h2>
              <p className="text-xs text-slate-500">Every tyre transaction recorded across selected outlet scope</p>
            </div>

            <div className="flex items-center space-x-2">
              <button onClick={handleExportCSV} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-300 flex items-center space-x-1 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-3">Invoice No</th>
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Showroom Location</th>
                  <th className="py-2.5 px-3">Vehicle / Customer</th>
                  <th className="py-2.5 px-3">Tyre Description</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Taxable</th>
                  <th className="py-2.5 px-3 text-right">GST (28%)</th>
                  <th className="py-2.5 px-3 text-right font-bold">Total</th>
                  <th className="py-2.5 px-3 text-center">Bill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-8 text-center text-slate-400 text-xs">
                      No sales found for the selected {getTimeLabel()} filter. Change the period above or select another showroom.
                    </td>
                  </tr>
                ) : (
                  filteredSales.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">{s.invoiceNo}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        <div>{formatDate(s.date)}</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(s.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-slate-700">{s.outletCity}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{s.vehicleNo || 'Retail'}</div>
                        <div className="text-[10px] text-slate-500">{s.customerName}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-800">
                        {s.items.map((it, idx) => (
                          <div key={idx} className="truncate max-w-xs font-medium">
                            {it.skuName} <span className="font-mono text-[10px] text-slate-500">({it.size})</span>
                          </div>
                        ))}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                        {s.items.reduce((sum, it) => sum + Number(it.quantity || 0), 0)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">{formatINR(s.taxableAmount)}</td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600">{formatINR(s.gstAmount)}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{formatINR(s.grandTotal || s.totalAmount)}</td>
                      <td className="py-2.5 px-3 text-center">
                        <button 
                          onClick={() => setActiveInvoice(s)} 
                          className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded text-slate-600 hover:text-slate-900 cursor-pointer"
                          title="View / Print Tax Memo"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              <tfoot className="bg-slate-100 font-bold text-slate-900 border-t border-slate-300">
                <tr>
                  <td colSpan={5} className="py-2.5 px-3">TOTAL ({filteredSales.length} INVOICES):</td>
                  <td className="py-2.5 px-3 text-center">{totalTyresSold}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(totalTaxable)}</td>
                  <td className="py-2.5 px-3 text-right">{formatINR(totalGST)}</td>
                  <td className="py-2.5 px-3 text-right font-black text-slate-950 text-sm">{formatINR(totalRevenue)}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

        </div>
      )}

      {/* ── TAB 2: LIVE STOCK MATRIX ACROSS HUBS ───────────────────────────── */}
      {activeTab === 'inventory' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">Live Stock Matrix Across All Hubs</h2>
              <p className="text-xs text-slate-500">Real-time stock for every SKU in physical showrooms</p>
            </div>
            <div className="flex items-center space-x-2">
              <button onClick={() => setShowTransferModal(true)} className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-lg cursor-pointer">
                Transfer Tyres
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-stone-200">
                <tr>
                  <th className="py-3 px-3">Tyre SKU</th>
                  <th className="py-3 px-3">Brand & Size</th>
                  <th className="py-3 px-3 text-right">Price (₹)</th>
                  {outlets.map(o => (
                    <th key={o.id} className="py-3 px-3 text-center bg-slate-100/70">{o.city}</th>
                  ))}
                  <th className="py-3 px-3 text-right bg-slate-200/60 font-bold">Total Stock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {skus.map(sku => {
                  let rowTotal = 0;
                  return (
                    <tr key={sku.id} className="hover:bg-slate-50/60">
                      <td className="py-2.5 px-3 font-bold text-slate-900">{sku.name}</td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{sku.brand} · {sku.size}</td>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">{formatINR(sku.rate)}</td>
                      {outlets.map(o => {
                        const rec = allInventory.find(i => i.outletId === o.id && i.skuId === sku.id);
                        const qty = rec ? Number(rec.quantity || 0) : 0;
                        rowTotal += qty;
                        return (
                          <td key={o.id} className={`py-2.5 px-3 text-center font-bold font-mono ${qty <= 5 ? 'bg-amber-50 text-amber-800' : 'text-slate-800'}`}>
                            {qty}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-right font-black text-slate-900 font-mono text-sm bg-slate-50/50">
                        {rowTotal} tyres
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 3: CA AUDIT & GST FILING ───────────────────────────────────── */}
      {activeTab === 'reports' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-stone-200">
            <div>
              <h2 className="text-base font-bold text-slate-900">CA & GSTR-3B Tax Filing Report (28% GST)</h2>
              <p className="text-xs text-slate-500">Output tax reconciliation for {getTimeLabel()} scope</p>
            </div>
            <div className="flex items-center space-x-2">
              <button onClick={handleExportCSV} className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold border border-slate-300 flex items-center space-x-1.5 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV / Excel</span>
              </button>
              <button onClick={handleExportPDF} className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-xs cursor-pointer">
                <Printer className="w-3.5 h-3.5" />
                <span>Download Audit PDF</span>
              </button>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <span className="text-slate-400 font-bold uppercase text-[10px]">Net Taxable Turnover</span>
              <div className="text-lg font-black text-slate-900 mt-0.5">{formatINR(totalTaxable)}</div>
            </div>
            <div>
              <span className="text-slate-400 font-bold uppercase text-[10px]">CGST 14% + SGST 14% (28%)</span>
              <div className="text-lg font-black text-slate-800 mt-0.5">{formatINR(totalGST)}</div>
            </div>
            <div>
              <span className="text-slate-400 font-bold uppercase text-[10px]">Gross Billed Turnover</span>
              <div className="text-lg font-black text-slate-900 mt-0.5">{formatINR(totalRevenue)}</div>
            </div>
          </div>

          <div className="overflow-x-auto border border-stone-200 rounded-xl">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 font-bold border-b border-stone-200">
                <tr>
                  <th className="py-2.5 px-3">Showroom Name</th>
                  <th className="py-2.5 px-3">City & GSTIN</th>
                  <th className="py-2.5 px-3 text-center">Bills</th>
                  <th className="py-2.5 px-3 text-right">Taxable Turnover</th>
                  <th className="py-2.5 px-3 text-right">GST (28%)</th>
                  <th className="py-2.5 px-3 text-right font-bold">Total Gross Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outletCardsData.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{o.name}</td>
                    <td className="py-2.5 px-3 text-slate-500">{o.city} · <span className="font-mono text-[10px]">{o.gstin}</span></td>
                    <td className="py-2.5 px-3 text-center font-bold">{o.salesCount}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatINR(Math.round(o.revenue / 1.28))}</td>
                    <td className="py-2.5 px-3 text-right font-mono">{formatINR(Math.round((o.revenue / 1.28) * 0.28))}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">{formatINR(o.revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB 4: HUBS & STAFF LOGINS ─────────────────────────────────────── */}
      {activeTab === 'outlets' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-900">Showroom Locations Directory</h3>
            <div className="space-y-2.5">
              {outlets.map(o => (
                <div key={o.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{o.name}</div>
                    <div className="text-[10px] text-slate-500">{o.address} · Ph: {o.phone}</div>
                  </div>
                  <span className="font-mono font-bold text-[10px] bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-700">{o.code}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-sm text-slate-900">Staff & Cashier Accounts</h3>
            <div className="space-y-2.5">
              {db.getUsers().map(u => (
                <div key={u.id} className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-bold text-slate-900">{u.name}</div>
                    <div className="text-[10px] text-slate-500 font-mono">{u.email}</div>
                  </div>
                  <span className="px-2 py-0.5 bg-slate-800 text-white font-bold rounded text-[10px]">{u.roleBadge}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: TRANSFER ──────────────────────────────────────────────── */}
      {showTransferModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200">
              <h3 className="font-bold text-sm text-slate-900">Transfer Stock Between Hubs</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>
            <form onSubmit={handleTransferSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">From</label>
                  <select value={trFrom} onChange={e => setTrFrom(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg">
                    {outlets.map(o => <option key={o.id} value={o.id}>{o.city}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">To</label>
                  <select value={trTo} onChange={e => setTrTo(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg">
                    {outlets.map(o => <option key={o.id} value={o.id}>{o.city}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tyre Model</label>
                <select value={trSku} onChange={e => setTrSku(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg">
                  {skus.map(s => <option key={s.id} value={s.id}>{s.brand} {s.name} ({s.size})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Quantity</label>
                <input type="number" min="1" value={trQty} onChange={e => setTrQty(Number(e.target.value))} className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-bold" required />
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button type="button" onClick={() => setShowTransferModal(false)} className="px-3 py-1.5 bg-slate-100 rounded-lg font-bold">Cancel</button>
                <button type="submit" className="px-3.5 py-1.5 bg-slate-800 text-white rounded-lg font-bold">Confirm Transfer</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD STOCK ─────────────────────────────────────────────── */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-stone-200 w-full max-w-md p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200">
              <h3 className="font-bold text-sm text-slate-900">Add Factory Consignment</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-700">✕</button>
            </div>
            <form onSubmit={handleAddStockSubmit} className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Destination Hub</label>
                <select value={addOutlet} onChange={e => setAddOutlet(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg">
                  {outlets.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tyre Model</label>
                <select value={addSku} onChange={e => setAddSku(e.target.value)} className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg">
                  {skus.map(s => <option key={s.id} value={s.id}>{s.brand} {s.name} ({s.size})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Quantity (Tyres)</label>
                <input type="number" min="1" value={addQty} onChange={e => setAddQty(Number(e.target.value))} className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg font-bold" required />
              </div>
              <div className="pt-2 flex justify-end space-x-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-1.5 bg-slate-100 rounded-lg font-bold">Cancel</button>
                <button type="submit" className="px-3.5 py-1.5 bg-slate-800 text-white rounded-lg font-bold">Add Tyres</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <InvoiceModal sale={activeInvoice} onClose={() => setActiveInvoice(null)} />

    </div>
  );
}
