// src/pages/CADashboard.jsx
import React, { useState, useMemo } from 'react';
import { 
  FileSpreadsheet, 
  BarChart3, 
  Building2, 
  Layers, 
  Download, 
  Printer, 
  TrendingUp, 
  DollarSign, 
  Receipt, 
  Calendar,
  Eye,
  FileCheck,
  Truck
} from 'lucide-react';
import { db, formatINR, formatDate } from '../services/db';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import InvoiceModal from '../components/InvoiceModal';

export default function CADashboard({ currentUser, activeTab }) {
  const outlets = db.getOutlets();
  const skus = db.getSkus();
  const allSales = db.getSales();

  // Filters
  const [dateRange, setDateRange] = useState('30DAYS');
  const [selectedOutletFilter, setSelectedOutletFilter] = useState('ALL');
  const [activeInvoice, setActiveInvoice] = useState(null);

  // Filtered Sales
  const filteredSales = useMemo(() => {
    const now = new Date();
    return allSales.filter(sale => {
      const saleDate = new Date(sale.date || sale.createdAt);
      if (dateRange === '7DAYS') {
        const diffDays = (now - saleDate) / (1000 * 60 * 60 * 24);
        if (diffDays > 7) return false;
      } else if (dateRange === '30DAYS') {
        const diffDays = (now - saleDate) / (1000 * 60 * 60 * 24);
        if (diffDays > 30) return false;
      }

      if (selectedOutletFilter !== 'ALL' && sale.outletId !== selectedOutletFilter) {
        return false;
      }
      return true;
    });
  }, [allSales, dateRange, selectedOutletFilter]);

  // Aggregate Calculations
  const totalRevenue = filteredSales.reduce((acc, s) => acc + (s.grandTotal || s.totalAmount || 0), 0);
  const totalTaxable = filteredSales.reduce((acc, s) => acc + (s.taxableAmount || (s.subtotal - (s.discount || 0))), 0);
  const totalGstCollected = filteredSales.reduce((acc, s) => acc + (s.gstAmount || 0), 0);
  const totalTransactionsCount = filteredSales.length;
  const avgTicketSize = totalTransactionsCount > 0 ? Math.round(totalRevenue / totalTransactionsCount) : 0;

  // Outlet-wise Breakdown
  const outletBreakdown = useMemo(() => {
    return outlets.map(out => {
      const outSales = filteredSales.filter(s => s.outletId === out.id);
      const rev = outSales.reduce((acc, s) => acc + (s.grandTotal || s.totalAmount || 0), 0);
      const taxable = outSales.reduce((acc, s) => acc + (s.taxableAmount || (s.subtotal - (s.discount || 0))), 0);
      const gst = outSales.reduce((acc, s) => acc + (s.gstAmount || 0), 0);
      const tyresSold = outSales.reduce((acc, s) => {
        return acc + s.items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
      }, 0);

      return {
        ...out,
        salesCount: outSales.length,
        revenue: rev,
        taxable,
        gst,
        tyresSold,
        sharePercent: totalRevenue > 0 ? ((rev / totalRevenue) * 100).toFixed(1) : 0
      };
    });
  }, [outlets, filteredSales, totalRevenue]);

  // Brand-wise Breakdown
  const brandBreakdown = useMemo(() => {
    const brands = {};
    filteredSales.forEach(sale => {
      sale.items.forEach(item => {
        const brand = item.brand || 'Other';
        if (!brands[brand]) {
          brands[brand] = { brand, revenue: 0, tyres: 0, count: 0 };
        }
        brands[brand].revenue += (item.quantity * item.rate);
        brands[brand].tyres += Number(item.quantity) || 0;
        brands[brand].count += 1;
      });
    });
    return Object.values(brands).sort((a, b) => b.revenue - a.revenue);
  }, [filteredSales]);

  // Daily Trend (Last 14 Days)
  const dailyTrend = useMemo(() => {
    const map = {};
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
      map[d] = { date: d, revenue: 0, count: 0 };
    }
    filteredSales.forEach(sale => {
      const d = (sale.date || sale.createdAt).slice(0, 10);
      if (map[d]) {
        map[d].revenue += (sale.grandTotal || sale.totalAmount || 0);
        map[d].count += 1;
      }
    });
    return Object.values(map);
  }, [filteredSales]);

  const maxDailyRev = Math.max(...dailyTrend.map(d => d.revenue), 1);

  // CSV Export
  const handleExportCSV = () => {
    const headers = [
      'Invoice No',
      'Date',
      'Outlet Code',
      'Outlet Name',
      'Vehicle No',
      'Customer Name',
      'Customer Phone',
      'Payment Mode',
      'Tyre Description',
      'Tyre Size',
      'Qty Sold',
      'Taxable Value (INR)',
      'CGST (14%)',
      'SGST (14%)',
      'Total GST (28%)',
      'Grand Total (INR)'
    ];

    const rows = filteredSales.map(s => {
      const firstItem = s.items[0] || {};
      return [
        `"${s.invoiceNo}"`,
        `"${s.date || s.createdAt.slice(0,10)}"`,
        `"${s.outletId}"`,
        `"${s.outletName}"`,
        `"${s.vehicleNo || ''}"`,
        `"${s.customerName || 'Retail'}"`,
        `"${s.customerPhone || ''}"`,
        `"${s.paymentMode}"`,
        `"${firstItem.skuName || ''}"`,
        `"${firstItem.size || ''}"`,
        firstItem.quantity || 1,
        s.taxableAmount,
        s.cgst,
        s.sgst,
        s.gstAmount,
        s.grandTotal || s.totalAmount
      ];
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Kamrup_Tyres_GST_Audit_Report_${dateRange}_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // PDF Export
  const handleExportPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');

    doc.setFillColor(30, 41, 59); // Slate dark
    doc.rect(0, 0, 210, 24, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 193, 7); // Amber
    doc.setFontSize(13);
    doc.text('KAMRUP TYRES — CONSOLIDATED AUDIT & GST STATEMENT (28%)', 14, 15);

    doc.setTextColor(60, 60, 60);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated By: ${currentUser.name} (Auditor / Chartered Accountant)`, 14, 32);
    doc.text(`Period Scope: ${dateRange} | Date: ${new Date().toLocaleDateString('en-IN')}`, 14, 37);

    // Summary Box
    doc.setDrawColor(200, 200, 200);
    doc.setFillColor(248, 248, 248);
    doc.roundedRect(14, 42, 182, 22, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`Total Gross Revenue: ${formatINR(totalRevenue)}`, 18, 51);
    doc.text(`Net Taxable Turnover: ${formatINR(totalTaxable)}`, 18, 58);
    doc.text(`Total GST (28% Rate): ${formatINR(totalGstCollected)}`, 100, 51);
    doc.text(`Total Sales Billed: ${totalTransactionsCount}`, 100, 58);

    // Outlet Breakdown Table
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 30, 30);
    doc.text('1. Showroom-wise Performance & Tax Breakdown', 14, 73);

    const outletTableRows = outletBreakdown.map(o => [
      o.name,
      o.city,
      o.salesCount,
      `${o.tyresSold} tyres`,
      formatINR(o.taxable),
      formatINR(o.gst),
      formatINR(o.revenue),
      `${o.sharePercent}%`
    ]);

    doc.autoTable({
      startY: 76,
      head: [['Hub / Showroom', 'City', 'Bills', 'Tyres', 'Taxable Val', 'GST (28%)', 'Total Revenue', 'Share']],
      body: outletTableRows,
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 8, cellPadding: 2 }
    });

    const finalY = doc.lastAutoTable.finalY + 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('2. Verified Sales Sample', 14, finalY);

    const salesSampleRows = filteredSales.slice(0, 12).map(s => [
      s.invoiceNo,
      s.date || s.createdAt.slice(0,10),
      s.vehicleNo || 'AS-01-RETAIL',
      s.items[0]?.skuName || 'Tyre',
      s.paymentMode,
      formatINR(s.taxableAmount),
      formatINR(s.gstAmount),
      formatINR(s.grandTotal || s.totalAmount)
    ]);

    doc.autoTable({
      startY: finalY + 4,
      head: [['Invoice No', 'Date', 'Vehicle No', 'Tyre Model', 'Payment', 'Taxable', 'GST (28%)', 'Total Billed']],
      body: salesSampleRows,
      theme: 'striped',
      headStyles: { fillColor: [50, 60, 75], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 7.5, cellPadding: 2 }
    });

    doc.save(`Kamrup_Tyres_Audit_Statement_${new Date().toISOString().slice(0,10)}.pdf`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-stone-200 shadow-sm">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-xl bg-stone-900 text-amber-400 flex items-center justify-center font-bold text-xl shadow-md">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-xl font-bold text-stone-900 font-sans">Consolidated Financial & GST Auditing</h1>
              <span className="text-xs px-2 py-0.5 bg-emerald-100 text-emerald-900 rounded font-bold border border-emerald-200">
                Auditor Read-Only
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              Automated multi-hub tyre revenue rollup, GSTR-3B 28% tax calculations & statutory exports
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition-colors border border-stone-300 shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4 text-stone-600" />
            <span>Export CSV / Excel</span>
          </button>

          <button
            onClick={handleExportPDF}
            className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-amber-400 rounded-xl text-xs font-bold flex items-center space-x-1.5 shadow-md transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Generate Official Audit PDF</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-stone-200 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-stone-400" />
          <span className="font-bold text-stone-700">Period:</span>
          {['7DAYS', '30DAYS', 'ALL'].map(p => (
            <button
              key={p}
              onClick={() => setDateRange(p)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors ${
                dateRange === p ? 'bg-stone-900 text-amber-400 shadow-xs' : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {p === '7DAYS' ? 'Last 7 Days' : p === '30DAYS' ? 'Current Month (30 Days)' : 'Full History'}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-2">
          <span className="font-bold text-stone-700">Showroom Scope:</span>
          <select
            value={selectedOutletFilter}
            onChange={(e) => setSelectedOutletFilter(e.target.value)}
            className="px-3 py-1.5 bg-stone-50 border border-stone-300 rounded-lg text-xs font-bold"
          >
            <option value="ALL">All Hubs Consolidated</option>
            {outlets.map(o => (
              <option key={o.id} value={o.id}>{o.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-bold uppercase tracking-wider">Gross Billed Turnover</span>
            <DollarSign className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-stone-900">{formatINR(totalRevenue)}</div>
          <div className="text-[11px] text-emerald-700 font-bold flex items-center space-x-1">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>All tyre hubs consolidated</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-bold uppercase tracking-wider">Taxable Turnover</span>
            <Receipt className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-stone-900">{formatINR(totalTaxable)}</div>
          <div className="text-[11px] text-stone-500">Base turnover before GST calculation</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-bold uppercase tracking-wider">GST Output Tax (28%)</span>
            <FileCheck className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-800">{formatINR(totalGstCollected)}</div>
          <div className="text-[11px] text-stone-500">CGST (14%) + SGST (14%)</div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-2">
          <div className="flex items-center justify-between text-stone-400">
            <span className="text-xs font-bold uppercase tracking-wider">Transactions / Avg Bill</span>
            <BarChart3 className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-stone-900">{totalTransactionsCount} <span className="text-xs font-normal text-stone-400">bills</span></div>
          <div className="text-[11px] text-stone-500">Avg ticket: {formatINR(avgTicketSize)}</div>
        </div>
      </div>

      {/* 14-Day Sales Trend Visualizer */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-stone-900">Daily Tyre Turnover Trend (Last 14 Days)</h2>
            <p className="text-xs text-stone-500">Automated daily revenue curve across all fitting counters</p>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 bg-stone-100 text-stone-700 rounded">14-Day Curve</span>
        </div>

        <div className="pt-6 pb-2 gap-2 items-end h-44" style={{ display: 'grid', gridTemplateColumns: 'repeat(14, minmax(0, 1fr))' }}>
          {dailyTrend.map((day, idx) => {
            const heightPercent = Math.max(8, Math.round((day.revenue / maxDailyRev) * 100));
            return (
              <div key={idx} className="flex flex-col items-center justify-end h-full group relative">
                <div className="absolute -top-10 hidden group-hover:flex flex-col items-center z-20 pointer-events-none">
                  <div className="bg-stone-900 text-white text-[10px] font-bold px-2 py-1 rounded shadow-lg whitespace-nowrap">
                    {formatDate(day.date)}: {formatINR(day.revenue)}
                  </div>
                  <div className="w-1.5 h-1.5 bg-stone-900 rotate-45 -mt-1"></div>
                </div>

                <div 
                  className="w-full rounded-t-lg bg-stone-900 group-hover:bg-amber-500 transition-all duration-300"
                  style={{ height: `${heightPercent}%` }}
                ></div>
                <span className="text-[10px] text-stone-400 mt-1.5 truncate max-w-full text-center">
                  {new Date(day.date).getDate()}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Outlet Breakdown Table */}
      <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-4">
        <div className="pb-3 border-b border-stone-200">
          <h2 className="text-base font-bold text-stone-900">Showroom & Fitting Hub Audit Matrix</h2>
          <p className="text-xs text-stone-500">Individual location contribution, tyre sales volume, and tax liability</p>
        </div>

        <div className="overflow-x-auto border border-stone-200 rounded-xl">
          <table className="w-full text-xs text-left">
            <thead className="bg-stone-100 text-stone-700 font-bold border-b border-stone-200">
              <tr>
                <th className="py-3 px-3.5">Hub / Showroom Name</th>
                <th className="py-3 px-3.5">Location & GSTIN</th>
                <th className="py-3 px-3.5 text-center">Bills</th>
                <th className="py-3 px-3.5 text-right">Tyres Sold</th>
                <th className="py-3 px-3.5 text-right">Taxable Turnover</th>
                <th className="py-3 px-3.5 text-right">GST Collected (28%)</th>
                <th className="py-3 px-3.5 text-right font-bold">Total Gross Revenue</th>
                <th className="py-3 px-3.5 text-center">Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {outletBreakdown.map((out) => (
                <tr key={out.id} className="hover:bg-stone-50 transition-colors">
                  <td className="py-3.5 px-3.5 font-bold text-stone-900">{out.name}</td>
                  <td className="py-3.5 px-3.5 text-stone-500">
                    <div>{out.city}</div>
                    <div className="text-[10px] text-stone-400 font-mono">{out.gstin}</div>
                  </td>
                  <td className="py-3.5 px-3.5 text-center font-bold text-stone-800">{out.salesCount}</td>
                  <td className="py-3.5 px-3.5 text-right font-medium text-stone-700">{out.tyresSold} tyres</td>
                  <td className="py-3.5 px-3.5 text-right font-mono font-medium">{formatINR(out.taxable)}</td>
                  <td className="py-3.5 px-3.5 text-right text-emerald-800 font-bold font-mono">{formatINR(out.gst)}</td>
                  <td className="py-3.5 px-3.5 text-right font-black text-stone-900 font-mono text-sm">{formatINR(out.revenue)}</td>
                  <td className="py-3.5 px-3.5 text-center">
                    <span className="px-2 py-0.5 bg-stone-100 text-stone-800 rounded font-bold text-[10px]">
                      {out.sharePercent}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-stone-100 font-bold text-stone-900 border-t-2 border-stone-300">
              <tr>
                <td className="py-3 px-3.5" colSpan={2}>CONSOLIDATED ENTERPRISE TOTAL:</td>
                <td className="py-3 px-3.5 text-center">{totalTransactionsCount} bills</td>
                <td className="py-3 px-3.5 text-right">
                  {outletBreakdown.reduce((a, o) => a + o.tyresSold, 0)} tyres
                </td>
                <td className="py-3 px-3.5 text-right">{formatINR(totalTaxable)}</td>
                <td className="py-3 px-3.5 text-right text-emerald-900">{formatINR(totalGstCollected)}</td>
                <td className="py-3 px-3.5 text-right text-base text-stone-950 font-black">{formatINR(totalRevenue)}</td>
                <td className="py-3 px-3.5 text-center">100%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Brand Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <h3 className="font-bold text-stone-900 text-sm">Revenue by Tyre Brand</h3>
            <Layers className="w-4 h-4 text-stone-400" />
          </div>
          <div className="space-y-3">
            {brandBreakdown.map((b, idx) => {
              const pct = totalRevenue > 0 ? ((b.revenue / totalRevenue) * 100).toFixed(1) : 0;
              return (
                <div key={idx} className="space-y-1 text-xs">
                  <div className="flex justify-between font-bold">
                    <span className="text-stone-900">{b.brand}</span>
                    <span>{formatINR(b.revenue)} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                    <div className="h-full bg-stone-900 rounded-full" style={{ width: `${pct}%` }}></div>
                  </div>
                  <div className="text-[10px] text-stone-400">{b.tyres} tyres sold</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100">
            <h3 className="font-bold text-stone-900 text-sm">Recent Audit Invoices</h3>
            <span className="text-xs text-stone-400">{filteredSales.length} items</span>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {filteredSales.slice(0, 8).map(s => (
              <div key={s.id} className="p-2.5 bg-stone-50 rounded-xl border border-stone-200 flex items-center justify-between text-xs">
                <div>
                  <div className="font-mono font-bold text-stone-900">{s.invoiceNo} · {s.vehicleNo || 'Retail'}</div>
                  <div className="text-[10px] text-stone-500">{s.outletCity} · {formatDate(s.date)}</div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-stone-900">{formatINR(s.grandTotal || s.totalAmount)}</span>
                  <button onClick={() => setActiveInvoice(s)} className="p-1 bg-white rounded border border-stone-200 text-stone-600 hover:text-stone-900">
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <InvoiceModal sale={activeInvoice} onClose={() => setActiveInvoice(null)} />

    </div>
  );
}
