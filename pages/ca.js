// pages/ca.js — CA (Chartered Accountant) Dashboard

import { SaleDB, OutletDB, SKUDB, formatCurrency, formatDate, today, daysAgo } from '../db.js';
import { renderSalesTrendChart, renderOutletBarChart, renderCategoryChart, renderPaymentChart } from '../components/charts.js';
import { ICONS } from '../components/nav.js';
import { toast } from '../components/modals.js';

let currentDateFrom = '';
let currentDateTo   = '';

export function renderCAPage(user) {
  const outlets = OutletDB.getAll();
  // Default: this month
  const m = new Date(); m.setDate(1);
  currentDateFrom = m.toISOString().slice(0, 10);
  currentDateTo   = today();

  return `
    <div class="page-content">
      <div class="page-header">
        <div class="page-title">Consolidated Reporting</div>
        <div class="page-subtitle">Read-only view · All data across all outlets</div>
      </div>

      <!-- Date range picker -->
      <div class="card" style="margin-bottom:1.5rem;">
        <div class="card-body" style="padding:1rem 1.25rem;">
          <div style="display:flex;align-items:center;gap:1rem;flex-wrap:wrap;">
            <div style="display:flex;align-items:center;gap:0.5rem;font-size:0.875rem;font-weight:500;">
              <span style="color:var(--color-text-3);">Period:</span>
            </div>
            <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
              <button class="btn btn-ghost btn-sm period-preset" data-preset="today">Today</button>
              <button class="btn btn-ghost btn-sm period-preset" data-preset="week">Last 7 Days</button>
              <button class="btn btn-primary btn-sm period-preset active-preset" data-preset="month">This Month</button>
              <button class="btn btn-ghost btn-sm period-preset" data-preset="quarter">Last 3 Months</button>
              <button class="btn btn-ghost btn-sm period-preset" data-preset="all">All Time</button>
            </div>
            <div style="display:flex;align-items:center;gap:0.5rem;">
              <input type="date" id="ca-from" class="form-control" value="${currentDateFrom}" style="width:150px;">
              <span style="color:var(--color-text-3);font-size:0.85rem;">to</span>
              <input type="date" id="ca-to" class="form-control" value="${currentDateTo}" style="width:150px;">
              <button class="btn btn-ghost btn-sm" id="ca-apply-range">Apply</button>
            </div>
            <div style="margin-left:auto;display:flex;gap:0.5rem;">
              <button class="btn btn-ghost btn-sm" id="ca-export-csv">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="14" height="14"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"/></svg>
                Export CSV
              </button>
              <button class="btn btn-primary btn-sm" id="ca-export-pdf">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="14" height="14"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m.75 12l3 3m0 0l3-3m-3 3v-6m-1.5-9H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"/></svg>
                Export PDF
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Stats -->
      <div id="ca-stats-area"></div>

      <!-- Charts row -->
      <div class="col-grid-2" style="margin-bottom:1.5rem;">
        <div class="card">
          <div class="card-header"><div class="card-title">Daily Sales Trend</div></div>
          <div class="card-body">
            <div class="chart-container"><canvas id="ca-trend-chart"></canvas></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Outlet-wise Totals</div></div>
          <div class="card-body">
            <div class="chart-container"><canvas id="ca-outlet-chart"></canvas></div>
          </div>
        </div>
      </div>

      <!-- Category + Payment charts -->
      <div class="col-grid-2" style="margin-bottom:1.5rem;">
        <div class="card">
          <div class="card-header"><div class="card-title">Category Breakdown</div></div>
          <div class="card-body">
            <div class="chart-container"><canvas id="ca-category-chart"></canvas></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Payment Mode Breakdown</div></div>
          <div class="card-body">
            <div class="chart-container"><canvas id="ca-payment-chart"></canvas></div>
          </div>
        </div>
      </div>

      <!-- Detail Tables -->
      <div id="ca-tables-area"></div>
    </div>
  `;
}

export function bindCAEvents(user) {
  // Preset buttons
  document.querySelectorAll('.period-preset').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.period-preset').forEach(b => {
        b.classList.remove('btn-primary', 'active-preset');
        b.classList.add('btn-ghost');
      });
      btn.classList.remove('btn-ghost');
      btn.classList.add('btn-primary', 'active-preset');

      const preset = btn.dataset.preset;
      const now = today();
      if (preset === 'today') { currentDateFrom = now; currentDateTo = now; }
      else if (preset === 'week') { currentDateFrom = daysAgo(6); currentDateTo = now; }
      else if (preset === 'month') { const m = new Date(); m.setDate(1); currentDateFrom = m.toISOString().slice(0, 10); currentDateTo = now; }
      else if (preset === 'quarter') { currentDateFrom = daysAgo(89); currentDateTo = now; }
      else { currentDateFrom = daysAgo(3650); currentDateTo = now; }

      document.getElementById('ca-from').value = currentDateFrom;
      document.getElementById('ca-to').value = currentDateTo;
      loadCAData();
    });
  });

  // Custom range
  document.getElementById('ca-apply-range')?.addEventListener('click', () => {
    currentDateFrom = document.getElementById('ca-from').value;
    currentDateTo   = document.getElementById('ca-to').value;
    if (!currentDateFrom || !currentDateTo) { toast('Please select both From and To dates.', 'warning'); return; }
    if (currentDateFrom > currentDateTo) { toast('From date cannot be after To date.', 'warning'); return; }
    loadCAData();
  });

  // Export
  document.getElementById('ca-export-csv')?.addEventListener('click', exportCSV);
  document.getElementById('ca-export-pdf')?.addEventListener('click', exportPDF);

  // Initial load
  loadCAData();
}

function loadCAData() {
  const sales = SaleDB.getByDateRange(currentDateFrom, currentDateTo);
  const outlets = OutletDB.getAll();
  const skus = SKUDB.getAll();
  const skuMap = Object.fromEntries(skus.map(s => [s.id, s]));

  renderStats(sales, outlets);
  renderTrendChart(sales);
  renderOutletChart(sales, outlets);
  renderCatChart(sales, skuMap);
  renderPayChart(sales);
  renderTables(sales, outlets, skuMap);
}

function renderStats(sales, outlets) {
  const total = sales.reduce((a, s) => a + s.totalAmount, 0);
  const gross = sales.reduce((a, s) => a + s.grossAmount, 0);
  const discount = sales.reduce((a, s) => a + s.discount, 0);
  const txCount = sales.length;

  const el = document.getElementById('ca-stats-area');
  if (!el) return;
  el.innerHTML = `
    <div class="stat-grid" style="margin-bottom:1.5rem;">
      <div class="stat-card accent">
        <div class="stat-label">Net Revenue</div>
        <div class="stat-value">${formatCurrency(total)}</div>
        <div class="stat-sub">${txCount} transactions</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Gross Revenue</div>
        <div class="stat-value">${formatCurrency(gross)}</div>
        <div class="stat-sub">Before discounts</div>
      </div>
      <div class="stat-card warning">
        <div class="stat-label">Total Discounts</div>
        <div class="stat-value">${formatCurrency(discount)}</div>
        <div class="stat-sub">${gross > 0 ? ((discount / gross) * 100).toFixed(1) : 0}% of gross</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Avg. Sale Value</div>
        <div class="stat-value">${txCount > 0 ? formatCurrency(total / txCount) : '₹0.00'}</div>
        <div class="stat-sub">Per transaction</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Outlets Reporting</div>
        <div class="stat-value">${new Set(sales.map(s => s.outletId)).size} / ${outlets.length}</div>
        <div class="stat-sub">Active outlets</div>
      </div>
    </div>
  `;
}

function renderTrendChart(sales) {
  // Group by date
  const byDate = {};
  sales.forEach(s => {
    const d = s.date.slice(0, 10);
    byDate[d] = (byDate[d] || 0) + s.totalAmount;
  });
  const sortedDates = Object.keys(byDate).sort();
  const labels = sortedDates.map(d => {
    const dt = new Date(d);
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  });
  const data = sortedDates.map(d => byDate[d]);
  renderSalesTrendChart('ca-trend-chart', labels, data);
}

function renderOutletChart(sales, outlets) {
  const byOutlet = {};
  outlets.forEach(o => { byOutlet[o.id] = 0; });
  sales.forEach(s => { byOutlet[s.outletId] = (byOutlet[s.outletId] || 0) + s.totalAmount; });
  const labels = outlets.map(o => o.name);
  const data = outlets.map(o => byOutlet[o.id] || 0);
  renderOutletBarChart('ca-outlet-chart', labels, data);
}

function renderCatChart(sales, skuMap) {
  const byCat = {};
  sales.forEach(s => {
    (s.items || []).forEach(item => {
      const cat = item.category || skuMap[item.skuId]?.category || 'Other';
      byCat[cat] = (byCat[cat] || 0) + (item.qty * item.rate - (item.discount || 0));
    });
  });
  const labels = Object.keys(byCat);
  const data = labels.map(k => byCat[k]);
  renderCategoryChart('ca-category-chart', labels, data);
}

function renderPayChart(sales) {
  const byPay = {};
  sales.forEach(s => { byPay[s.paymentMode] = (byPay[s.paymentMode] || 0) + s.totalAmount; });
  const labels = Object.keys(byPay);
  const data = labels.map(k => byPay[k]);
  renderPaymentChart('ca-payment-chart', labels, data);
}

function renderTables(sales, outlets, skuMap) {
  const outletMap = Object.fromEntries(outlets.map(o => [o.id, o]));
  const el = document.getElementById('ca-tables-area');
  if (!el) return;

  // Outlet breakdown
  const outletSummary = outlets.map(o => {
    const outSales = sales.filter(s => s.outletId === o.id);
    const net = outSales.reduce((a, s) => a + s.totalAmount, 0);
    const gross = outSales.reduce((a, s) => a + s.grossAmount, 0);
    const disc = outSales.reduce((a, s) => a + s.discount, 0);
    return { outlet: o, count: outSales.length, gross, disc, net };
  });

  const outletRows = outletSummary.map(r => `
    <tr>
      <td class="text-bold">${r.outlet.name}</td>
      <td class="text-right">${r.count}</td>
      <td class="text-right">${formatCurrency(r.gross)}</td>
      <td class="text-right text-warning">- ${formatCurrency(r.disc)}</td>
      <td class="text-right text-bold">${formatCurrency(r.net)}</td>
    </tr>
  `).join('');

  const outletTotal = outletSummary.reduce((a, r) => ({ gross: a.gross + r.gross, disc: a.disc + r.disc, net: a.net + r.net, count: a.count + r.count }), { gross: 0, disc: 0, net: 0, count: 0 });

  // Category breakdown
  const byCat = {};
  sales.forEach(s => {
    (s.items || []).forEach(item => {
      const cat = item.category || skuMap[item.skuId]?.category || 'Other';
      if (!byCat[cat]) byCat[cat] = { count: 0, qty: 0, revenue: 0 };
      byCat[cat].count++;
      byCat[cat].qty += item.qty;
      byCat[cat].revenue += item.qty * item.rate - (item.discount || 0);
    });
  });
  const catRows = Object.entries(byCat).sort((a, b) => b[1].revenue - a[1].revenue).map(([cat, v]) => `
    <tr>
      <td>${cat}</td>
      <td class="text-right">${v.count}</td>
      <td class="text-right">${v.qty.toFixed(1)}</td>
      <td class="text-right text-bold">${formatCurrency(v.revenue)}</td>
    </tr>
  `).join('');

  // Payment mode breakdown
  const byPay = {};
  sales.forEach(s => {
    if (!byPay[s.paymentMode]) byPay[s.paymentMode] = { count: 0, total: 0 };
    byPay[s.paymentMode].count++;
    byPay[s.paymentMode].total += s.totalAmount;
  });
  const payRows = Object.entries(byPay).sort((a, b) => b[1].total - a[1].total).map(([pay, v]) => `
    <tr>
      <td><span class="badge badge-neutral">${pay}</span></td>
      <td class="text-right">${v.count}</td>
      <td class="text-right text-bold">${formatCurrency(v.total)}</td>
    </tr>
  `).join('');

  // Recent transactions
  const recentRows = sales.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50).map(s => {
    const outlet = outletMap[s.outletId];
    const firstItem = s.items?.[0];
    return `
      <tr>
        <td>${formatDate(s.date)}</td>
        <td>${outlet?.name || '—'}</td>
        <td>${firstItem?.category || '—'}</td>
        <td class="text-muted" style="max-width:180px;overflow:hidden;text-overflow:ellipsis;">${firstItem?.skuName || '—'}</td>
        <td>${s.customerName || '—'}</td>
        <td><span class="badge badge-neutral">${s.paymentMode}</span></td>
        <td class="text-right">${formatCurrency(s.grossAmount)}</td>
        <td class="text-right text-warning">-${formatCurrency(s.discount)}</td>
        <td class="text-right text-bold">${formatCurrency(s.totalAmount)}</td>
      </tr>
    `;
  }).join('');

  el.innerHTML = `
    <div class="col-grid-2" style="margin-bottom:1.5rem;">
      <div class="card">
        <div class="card-header">
          <div class="card-title">Outlet-wise Summary</div>
          <span class="badge badge-neutral">${currentDateFrom} — ${currentDateTo}</span>
        </div>
        <div class="card-body no-pad">
          <div class="table-wrap">
            <table>
              <thead><tr>
                <th>Outlet</th>
                <th class="text-right">Transactions</th>
                <th class="text-right">Gross</th>
                <th class="text-right">Discount</th>
                <th class="text-right">Net Revenue</th>
              </tr></thead>
              <tbody>
                ${outletRows}
                <tr style="font-weight:600;background:var(--color-bg);">
                  <td>Total</td>
                  <td class="text-right">${outletTotal.count}</td>
                  <td class="text-right">${formatCurrency(outletTotal.gross)}</td>
                  <td class="text-right">- ${formatCurrency(outletTotal.disc)}</td>
                  <td class="text-right">${formatCurrency(outletTotal.net)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="col-grid-1" style="display:flex;flex-direction:column;gap:1rem;">
        <div class="card">
          <div class="card-header"><div class="card-title">Category Breakdown</div></div>
          <div class="card-body no-pad">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Category</th><th class="text-right">Items</th><th class="text-right">Qty</th><th class="text-right">Revenue</th></tr></thead>
                <tbody>${catRows || `<tr><td colspan="4" class="table-empty">No data</td></tr>`}</tbody>
              </table>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header"><div class="card-title">Payment Mode</div></div>
          <div class="card-body no-pad">
            <div class="table-wrap">
              <table>
                <thead><tr><th>Mode</th><th class="text-right">Count</th><th class="text-right">Amount</th></tr></thead>
                <tbody>${payRows || `<tr><td colspan="3" class="table-empty">No data</td></tr>`}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <div class="card-title">Transaction Log</div>
        <span class="badge badge-neutral">Latest 50 of ${sales.length}</span>
      </div>
      <div class="card-body no-pad">
        <div class="table-wrap">
          <table>
            <thead><tr>
              <th>Date</th><th>Outlet</th><th>Category</th><th>Item</th>
              <th>Customer</th><th>Payment</th>
              <th class="text-right">Gross</th>
              <th class="text-right">Disc.</th>
              <th class="text-right">Net</th>
            </tr></thead>
            <tbody>${recentRows || `<tr><td colspan="9" class="table-empty">No transactions in selected range.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// ─── Export Helpers ──────────────────────────────────────────────────────────

function getExportSales() {
  const sales = SaleDB.getByDateRange(currentDateFrom, currentDateTo);
  const outlets = OutletDB.getAll();
  const outletMap = Object.fromEntries(outlets.map(o => [o.id, o]));
  const skus = SKUDB.getAll();
  const skuMap = Object.fromEntries(skus.map(s => [s.id, s]));
  return { sales, outletMap, skuMap };
}

function exportCSV() {
  const { sales, outletMap, skuMap } = getExportSales();
  if (!sales.length) { toast('No data in selected range to export.', 'warning'); return; }

  const rows = [
    ['Date', 'Outlet', 'Customer Name', 'Customer Phone', 'Payment Mode',
     'Category', 'Brand', 'SKU', 'Size', 'Unit', 'Qty', 'Rate', 'Item Discount',
     'Gross Amount', 'Total Discount', 'Net Amount']
  ];

  sales.forEach(s => {
    const outlet = outletMap[s.outletId]?.name || s.outletId;
    const items = s.items || [];
    if (!items.length) {
      rows.push([s.date.slice(0, 10), outlet, s.customerName, s.customerPhone, s.paymentMode,
        '', '', '', '', '', '', '', '', s.grossAmount, s.discount, s.totalAmount]);
    } else {
      items.forEach((item, idx) => {
        rows.push([
          s.date.slice(0, 10), outlet,
          idx === 0 ? s.customerName : '',
          idx === 0 ? s.customerPhone : '',
          idx === 0 ? s.paymentMode : '',
          item.category, item.brand, item.skuName, item.size, item.unit,
          item.qty, item.rate, item.discount || 0,
          idx === 0 ? s.grossAmount : '',
          idx === 0 ? s.discount : '',
          idx === 0 ? s.totalAmount : '',
        ]);
      });
    }
  });

  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kamrup-tiles-sales-${currentDateFrom}-to-${currentDateTo}.csv`;
  a.click();
  URL.revokeObjectURL(url);
  toast('CSV exported successfully.', 'success');
}

function exportPDF() {
  if (!window.jspdf) { toast('PDF library not loaded. Check internet connection.', 'danger'); return; }
  const { jsPDF } = window.jspdf;
  const { sales, outletMap } = getExportSales();
  if (!sales.length) { toast('No data in selected range to export.', 'warning'); return; }

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  // Header
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Kamrup Tiles — Sales Report', 40, 40);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Period: ${currentDateFrom} to ${currentDateTo}`, 40, 58);
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, 40, 72);

  // Summary
  const total = sales.reduce((a, s) => a + s.totalAmount, 0);
  const gross = sales.reduce((a, s) => a + s.grossAmount, 0);
  const disc  = sales.reduce((a, s) => a + s.discount, 0);
  doc.setFont('helvetica', 'bold');
  doc.text(`Total Transactions: ${sales.length}   Gross: ₹${gross.toFixed(2)}   Discount: ₹${disc.toFixed(2)}   Net: ₹${total.toFixed(2)}`, 40, 90);

  // Outlet table
  const outlets = OutletDB.getAll();
  const outletSummary = outlets.map(o => {
    const outSales = sales.filter(s => s.outletId === o.id);
    const net = outSales.reduce((a, s) => a + s.totalAmount, 0);
    const og = outSales.reduce((a, s) => a + s.grossAmount, 0);
    const od = outSales.reduce((a, s) => a + s.discount, 0);
    return [o.name, outSales.length, `₹${og.toFixed(2)}`, `₹${od.toFixed(2)}`, `₹${net.toFixed(2)}`];
  });

  doc.autoTable({
    startY: 105,
    head: [['Outlet', 'Transactions', 'Gross (₹)', 'Discount (₹)', 'Net Revenue (₹)']],
    body: outletSummary,
    styles: { fontSize: 9, cellPadding: 4 },
    headStyles: { fillColor: [124, 111, 91], textColor: 255, fontStyle: 'bold' },
    theme: 'striped',
  });

  // Sales detail
  const detailRows = sales.slice(0, 200).map(s => [
    s.date.slice(0, 10),
    outletMap[s.outletId]?.name || s.outletId,
    s.customerName || '—',
    s.paymentMode,
    s.items?.map(i => i.skuName).join(', ') || '—',
    `₹${s.grossAmount.toFixed(2)}`,
    `₹${s.discount.toFixed(2)}`,
    `₹${s.totalAmount.toFixed(2)}`,
  ]);

  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 20,
    head: [['Date', 'Outlet', 'Customer', 'Payment', 'Items', 'Gross', 'Discount', 'Net']],
    body: detailRows,
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [90, 85, 71], textColor: 255, fontStyle: 'bold' },
    theme: 'striped',
    columnStyles: { 4: { cellWidth: 120 } },
  });

  doc.save(`kamrup-tiles-report-${currentDateFrom}-to-${currentDateTo}.pdf`);
  toast('PDF exported successfully.', 'success');
}
