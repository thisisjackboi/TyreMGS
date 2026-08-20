// pages/outlet.js — Outlet Manager Dashboard

import { SaleDB, InventoryDB, SKUDB, OutletDB, formatCurrency, formatDate, today, daysAgo } from '../db.js';
import { toast, bindModalClose, openModal, closeModal, confirm } from '../components/modals.js';
import { ICONS } from '../components/nav.js';

let currentUser = null;
let currentOutletId = null;

export function renderOutletPage(user) {
  currentUser = user;
  currentOutletId = user.outletIds?.[0] || null;
  const outlet = OutletDB.getById(currentOutletId);
  return `
    <div class="page-content">
      <div class="page-header">
        <div class="page-title">Outlet Dashboard</div>
        <div class="page-subtitle">${outlet?.name || 'My Outlet'} · ${outlet?.address || ''}</div>
      </div>
      <div class="tabs">
        <button class="tab-btn active" data-tab-target="tab-overview">Overview</button>
        <button class="tab-btn" data-tab-target="tab-new-sale">New Sale</button>
        <button class="tab-btn" data-tab-target="tab-sales">Sales History</button>
        <button class="tab-btn" data-tab-target="tab-stock">Stock View</button>
      </div>
      <div class="tab-pane active" id="tab-overview">${renderOverviewTab()}</div>
      <div class="tab-pane" id="tab-new-sale">${renderNewSaleTab()}</div>
      <div class="tab-pane" id="tab-sales">${renderSalesHistoryTab()}</div>
      <div class="tab-pane" id="tab-stock">${renderStockTab()}</div>
    </div>
    ${renderSaleDetailModal()}
  `;
}

function renderOverviewTab() {
  if (!currentOutletId) return `<div class="alert alert-warning">${ICONS.bell} No outlet assigned. Contact admin.</div>`;
  const todayStr = today();
  const weekStart = daysAgo(6);
  const monthStart = new Date(); monthStart.setDate(1);
  const monthStartStr = monthStart.toISOString().slice(0, 10);

  const todaySales = SaleDB.getByDateRange(todayStr, todayStr, currentOutletId);
  const weekSales  = SaleDB.getByDateRange(weekStart, todayStr, currentOutletId);
  const monthSales = SaleDB.getByDateRange(monthStartStr, todayStr, currentOutletId);

  const sum = arr => arr.reduce((a, s) => a + s.totalAmount, 0);
  const lowStock = InventoryDB.getLowStock().filter(i => i.outletId === currentOutletId);

  return `
    <div class="stat-grid">
      <div class="stat-card accent">
        <div class="stat-label">Today's Sales</div>
        <div class="stat-value">${formatCurrency(sum(todaySales))}</div>
        <div class="stat-sub">${todaySales.length} transaction${todaySales.length !== 1 ? 's' : ''}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">This Week</div>
        <div class="stat-value">${formatCurrency(sum(weekSales))}</div>
        <div class="stat-sub">${weekSales.length} transactions</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">This Month</div>
        <div class="stat-value">${formatCurrency(sum(monthSales))}</div>
        <div class="stat-sub">${monthSales.length} transactions</div>
      </div>
      <div class="stat-card ${lowStock.length > 0 ? 'warning' : 'success'}">
        <div class="stat-label">Low Stock Alerts</div>
        <div class="stat-value">${lowStock.length}</div>
        <div class="stat-sub">SKUs below threshold</div>
      </div>
    </div>
    ${lowStock.length > 0 ? `
      <div class="alert alert-warning">
        ${ICONS.bell}
        <span><strong>${lowStock.length} item${lowStock.length > 1 ? 's' : ''}</strong> running low on stock at your outlet. Notify the Inventory Manager.</span>
      </div>` : ''}
    <div class="card">
      <div class="card-header">
        <div>
          <div class="card-title">Today's Transactions</div>
          <div class="card-subtitle">${formatDate(todayStr)}</div>
        </div>
        <button class="btn btn-primary btn-sm" id="quick-new-sale-btn">${ICONS.plus} New Sale</button>
      </div>
      <div class="card-body no-pad">
        ${todaySales.length === 0
          ? `<div class="table-empty">No sales logged today. <button class="btn btn-ghost btn-sm" id="quick-new-sale-btn2" style="margin-left:0.5rem">${ICONS.plus} Add Sale</button></div>`
          : salesTable(todaySales.slice().reverse())}
      </div>
    </div>
  `;
}

function renderNewSaleTab() {
  const skus = SKUDB.getAll();
  const categories = [...new Set(skus.map(s => s.category))];
  const brands     = [...new Set(skus.map(s => s.brand))];

  return `
    <div class="card" style="max-width:760px;">
      <div class="card-header">
        <div>
          <div class="card-title">Log New Sale</div>
          <div class="card-subtitle">All starred fields are required</div>
        </div>
      </div>
      <div class="card-body">
        <form id="sale-form" novalidate>
          <!-- Date / Customer -->
          <div class="form-grid form-grid-2">
            <div class="form-group">
              <label class="form-label" for="sf-date">Sale Date <span class="required">*</span></label>
              <input type="date" id="sf-date" class="form-control" value="${today()}" max="${today()}" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="sf-payment">Payment Mode <span class="required">*</span></label>
              <select id="sf-payment" class="form-control" required>
                <option value="">Select…</option>
                <option>Cash</option>
                <option>UPI</option>
                <option>Card</option>
                <option>Credit</option>
              </select>
            </div>
          </div>
          <div class="form-grid form-grid-2">
            <div class="form-group">
              <label class="form-label" for="sf-customer">Customer Name</label>
              <input type="text" id="sf-customer" class="form-control" placeholder="Optional">
            </div>
            <div class="form-group">
              <label class="form-label" for="sf-phone">Customer Phone</label>
              <input type="tel" id="sf-phone" class="form-control" placeholder="Optional, 10 digits">
            </div>
          </div>

          <hr class="divider">

          <!-- Sale Items -->
          <div class="form-group">
            <label class="form-label">Sale Items <span class="required">*</span></label>
            <div class="table-wrap" style="border:1px solid var(--color-border);border-radius:var(--radius-sm);margin-bottom:0.5rem;">
              <table>
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Brand</th>
                    <th>SKU / Tile</th>
                    <th>Size</th>
                    <th>Qty</th>
                    <th>Unit</th>
                    <th>Rate (₹)</th>
                    <th>Discount (₹)</th>
                    <th>Amount</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody id="sale-items-body">
                  ${renderSaleItemRow(0, skus, categories)}
                </tbody>
              </table>
            </div>
            <button type="button" class="btn btn-ghost btn-sm" id="add-item-btn">${ICONS.plus} Add Item</button>
          </div>

          <!-- Totals -->
          <div style="display:flex;justify-content:flex-end;margin-top:1rem;">
            <div style="width:280px;">
              <div style="display:flex;justify-content:space-between;padding:0.4rem 0;font-size:0.87rem;color:var(--color-text-2);">
                <span>Gross Total</span>
                <span id="sf-gross">₹0.00</span>
              </div>
              <div style="display:flex;justify-content:space-between;padding:0.4rem 0;font-size:0.87rem;color:var(--color-text-2);">
                <span>Total Discount</span>
                <span id="sf-total-discount">₹0.00</span>
              </div>
              <hr class="divider" style="margin:0.4rem 0;">
              <div style="display:flex;justify-content:space-between;padding:0.4rem 0;font-size:1rem;font-weight:600;">
                <span>Net Payable</span>
                <span id="sf-net">₹0.00</span>
              </div>
            </div>
          </div>

          <div id="sale-form-error" class="alert alert-danger hidden" style="margin-top:1rem;"></div>

          <div style="margin-top:1.25rem;display:flex;gap:0.75rem;justify-content:flex-end;">
            <button type="button" class="btn btn-ghost" id="sale-reset-btn">Clear</button>
            <button type="submit" class="btn btn-primary">${ICONS.plus} Submit Sale</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

let itemRowIndex = 1;
function renderSaleItemRow(idx, skus, categories) {
  const catOptions = categories.map(c => `<option value="${c}">${c}</option>`).join('');
  const skuOptions = skus.map(s => `<option value="${s.id}" data-cat="${s.category}" data-brand="${s.brand}" data-size="${s.size}" data-unit="${s.unit}" data-name="${s.name}">${s.name}</option>`).join('');
  return `
    <tr class="sale-item-row" data-idx="${idx}">
      <td>
        <select class="form-control item-category" style="min-width:120px;">
          <option value="">All</option>
          ${catOptions}
        </select>
      </td>
      <td>
        <select class="form-control item-brand" style="min-width:110px;">
          <option value="">All</option>
        </select>
      </td>
      <td>
        <select class="form-control item-sku" style="min-width:160px;" required>
          <option value="">Select SKU…</option>
          ${skuOptions}
        </select>
      </td>
      <td><span class="item-size text-muted" style="font-size:0.8rem;padding:0 0.5rem;">—</span></td>
      <td><input type="number" class="form-control item-qty" style="width:70px;" min="0.01" step="0.01" placeholder="0" required></td>
      <td><span class="item-unit text-muted" style="font-size:0.8rem;padding:0 0.5rem;">—</span></td>
      <td><input type="number" class="form-control item-rate" style="width:90px;" min="0" step="0.01" placeholder="0.00" required></td>
      <td><input type="number" class="form-control item-discount" style="width:80px;" min="0" step="0.01" placeholder="0.00" value="0"></td>
      <td><span class="item-amount text-bold" style="padding:0 0.5rem;">₹0.00</span></td>
      <td>
        <button type="button" class="btn-icon remove-item-btn" style="color:var(--color-danger);" title="Remove">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="15" height="15"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </td>
    </tr>
  `;
}

function renderSalesHistoryTab() {
  const sales = SaleDB.getByOutlet(currentOutletId).slice().reverse();
  return `
    <div class="toolbar">
      <div class="toolbar-left">
        <select class="form-control" id="sales-filter-period" style="width:auto;">
          <option value="today">Today</option>
          <option value="week">Last 7 Days</option>
          <option value="month" selected>This Month</option>
          <option value="all">All Time</option>
        </select>
        <input type="date" class="form-control" id="sales-filter-from" placeholder="From">
        <input type="date" class="form-control" id="sales-filter-to" placeholder="To">
      </div>
      <div class="toolbar-right">
        <span id="sales-count-badge" class="badge badge-neutral">${sales.length} records</span>
      </div>
    </div>
    <div class="card">
      <div class="card-body no-pad">
        <div class="table-wrap" id="sales-history-table">
          ${salesTable(sales)}
        </div>
      </div>
    </div>
  `;
}

function renderStockTab() {
  if (!currentOutletId) return `<div class="alert alert-warning">No outlet assigned.</div>`;
  const invItems = InventoryDB.getByOutlet(currentOutletId);
  const skus = SKUDB.getAll();
  const skuMap = Object.fromEntries(skus.map(s => [s.id, s]));

  const rows = invItems.map(item => {
    const sku = skuMap[item.skuId];
    if (!sku) return '';
    const isLow = item.qty <= item.lowStockThreshold;
    return `
      <tr class="${isLow ? 'low-stock' : ''}">
        <td>${sku.category}</td>
        <td>${sku.brand}</td>
        <td>${sku.name}</td>
        <td>${sku.size}</td>
        <td class="text-bold">${item.qty}</td>
        <td>${sku.unit}</td>
        <td>${item.lowStockThreshold}</td>
        <td>${isLow ? `<span class="badge badge-warning">Low Stock</span>` : `<span class="badge badge-success">OK</span>`}</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="alert alert-info">
      ${ICONS.box}
      <span>Stock levels are read-only. Contact your Inventory Manager to add or transfer stock.</span>
    </div>
    <div class="card">
      <div class="card-header">
        <div class="card-title">Current Stock Levels</div>
        <span class="badge badge-neutral">${invItems.length} SKUs</span>
      </div>
      <div class="card-body no-pad">
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Category</th><th>Brand</th><th>SKU</th><th>Size</th>
                <th>Qty</th><th>Unit</th><th>Min. Threshold</th><th>Status</th>
              </tr>
            </thead>
            <tbody>${rows || `<tr><td colspan="8" class="table-empty">No stock records found.</td></tr>`}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderSaleDetailModal() {
  return `
    <div class="modal-backdrop" id="sale-detail-modal">
      <div class="modal modal-md">
        <div class="modal-header">
          <span class="modal-title">Sale Details</span>
          <button class="modal-close btn-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body" id="sale-detail-body"></div>
        <div class="modal-footer">
          <button class="btn btn-ghost modal-close" data-dismiss="modal">Close</button>
        </div>
      </div>
    </div>
  `;
}

function salesTable(sales) {
  if (!sales.length) return `<div class="table-empty">No sales records found.</div>`;
  const rows = sales.map(s => {
    const itemCount = s.items?.length || 0;
    const firstItem = s.items?.[0];
    return `
      <tr style="cursor:pointer;" class="sale-row" data-id="${s.id}">
        <td>${formatDate(s.date)}</td>
        <td>${firstItem?.category || '—'}</td>
        <td class="text-muted" style="max-width:180px;overflow:hidden;text-overflow:ellipsis;">${firstItem?.skuName || '—'}${itemCount > 1 ? ` +${itemCount - 1} more` : ''}</td>
        <td>${s.customerName || '<span class="text-muted">—</span>'}</td>
        <td><span class="badge badge-neutral">${s.paymentMode}</span></td>
        <td class="text-bold text-right">${formatCurrency(s.totalAmount)}</td>
      </tr>
    `;
  }).join('');

  return `
    <table>
      <thead>
        <tr>
          <th>Date</th><th>Category</th><th>Item(s)</th>
          <th>Customer</th><th>Payment</th><th class="text-right">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

export function bindOutletEvents(user) {
  currentUser = user;
  currentOutletId = user.outletIds?.[0] || null;
  bindModalClose();
  bindTabSwitching();
  bindSaleForm();
  bindSalesHistory();
  bindSaleDetails();
  bindQuickNewSale();
}

function bindTabSwitching() {
  document.querySelectorAll('.tab-btn[data-tab-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tabTarget)?.classList.add('active');
    });
  });
}

function bindQuickNewSale() {
  ['quick-new-sale-btn', 'quick-new-sale-btn2'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', () => {
      document.querySelector('.tab-btn[data-tab-target="tab-new-sale"]')?.click();
    });
  });
}

function bindSaleForm() {
  const form = document.getElementById('sale-form');
  if (!form) return;

  // Add item button
  document.getElementById('add-item-btn')?.addEventListener('click', () => {
    const skus = SKUDB.getAll();
    const categories = [...new Set(skus.map(s => s.category))];
    const tbody = document.getElementById('sale-items-body');
    const idx = itemRowIndex++;
    tbody.insertAdjacentHTML('beforeend', renderSaleItemRow(idx, skus, categories));
    bindItemRowEvents();
    recalcTotals();
  });

  // Remove item, filter SKU, recalc
  bindItemRowEvents();

  // Reset
  document.getElementById('sale-reset-btn')?.addEventListener('click', () => {
    form.reset();
    document.getElementById('sf-date').value = today();
    const tbody = document.getElementById('sale-items-body');
    const skus = SKUDB.getAll();
    const cats = [...new Set(skus.map(s => s.category))];
    tbody.innerHTML = renderSaleItemRow(0, skus, cats);
    itemRowIndex = 1;
    bindItemRowEvents();
    recalcTotals();
    hideError();
  });

  // Submit
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    submitSale(form);
  });
}

function bindItemRowEvents() {
  document.querySelectorAll('.sale-item-row').forEach(row => {
    // Category filter
    row.querySelector('.item-category')?.addEventListener('change', function() {
      filterBrands(row, this.value);
      filterSkus(row, this.value, '');
    });

    // Brand filter
    row.querySelector('.item-brand')?.addEventListener('change', function() {
      const cat = row.querySelector('.item-category').value;
      filterSkus(row, cat, this.value);
    });

    // SKU select
    row.querySelector('.item-sku')?.addEventListener('change', function() {
      const opt = this.options[this.selectedIndex];
      row.querySelector('.item-size').textContent = opt.dataset.size || '—';
      row.querySelector('.item-unit').textContent = opt.dataset.unit || '—';
      recalcRowAmount(row);
    });

    // Qty / rate / discount
    ['item-qty', 'item-rate', 'item-discount'].forEach(cls => {
      row.querySelector(`.${cls}`)?.addEventListener('input', () => recalcRowAmount(row));
    });

    // Remove
    row.querySelector('.remove-item-btn')?.addEventListener('click', () => {
      if (document.querySelectorAll('.sale-item-row').length === 1) return;
      row.remove();
      recalcTotals();
    });
  });
}

function filterBrands(row, category) {
  const skus = SKUDB.getAll();
  const brands = [...new Set(skus.filter(s => !category || s.category === category).map(s => s.brand))];
  const sel = row.querySelector('.item-brand');
  sel.innerHTML = `<option value="">All</option>` + brands.map(b => `<option>${b}</option>`).join('');
}

function filterSkus(row, category, brand) {
  const skus = SKUDB.getAll().filter(s =>
    (!category || s.category === category) && (!brand || s.brand === brand)
  );
  const sel = row.querySelector('.item-sku');
  const cur = sel.value;
  sel.innerHTML = `<option value="">Select SKU…</option>` +
    skus.map(s => `<option value="${s.id}" data-cat="${s.category}" data-brand="${s.brand}" data-size="${s.size}" data-unit="${s.unit}" data-name="${s.name}">${s.name}</option>`).join('');
  if (skus.find(s => s.id === cur)) sel.value = cur;
  else {
    row.querySelector('.item-size').textContent = '—';
    row.querySelector('.item-unit').textContent = '—';
  }
}

function recalcRowAmount(row) {
  const qty = parseFloat(row.querySelector('.item-qty')?.value) || 0;
  const rate = parseFloat(row.querySelector('.item-rate')?.value) || 0;
  const disc = parseFloat(row.querySelector('.item-discount')?.value) || 0;
  const amt = Math.max(0, qty * rate - disc);
  row.querySelector('.item-amount').textContent = formatCurrency(amt);
  recalcTotals();
}

function recalcTotals() {
  let gross = 0, disc = 0;
  document.querySelectorAll('.sale-item-row').forEach(row => {
    const qty = parseFloat(row.querySelector('.item-qty')?.value) || 0;
    const rate = parseFloat(row.querySelector('.item-rate')?.value) || 0;
    const d = parseFloat(row.querySelector('.item-discount')?.value) || 0;
    gross += qty * rate;
    disc += d;
  });
  document.getElementById('sf-gross').textContent = formatCurrency(gross);
  document.getElementById('sf-total-discount').textContent = formatCurrency(disc);
  document.getElementById('sf-net').textContent = formatCurrency(Math.max(0, gross - disc));
}

function showError(msg) {
  const el = document.getElementById('sale-form-error');
  if (el) { el.textContent = msg; el.classList.remove('hidden'); }
}
function hideError() {
  document.getElementById('sale-form-error')?.classList.add('hidden');
}

function submitSale(form) {
  hideError();

  const date = document.getElementById('sf-date').value;
  const payment = document.getElementById('sf-payment').value;
  const customer = document.getElementById('sf-customer').value.trim();
  const phone = document.getElementById('sf-phone').value.trim();

  if (!date) { showError('Please select a sale date.'); return; }
  if (!payment) { showError('Please select a payment mode.'); return; }
  if (phone && !/^\d{10}$/.test(phone)) { showError('Phone number must be exactly 10 digits.'); return; }

  const itemRows = document.querySelectorAll('.sale-item-row');
  const items = [];
  let valid = true;

  itemRows.forEach(row => {
    const skuSel = row.querySelector('.item-sku');
    const skuId = skuSel?.value;
    const qty = parseFloat(row.querySelector('.item-qty')?.value);
    const rate = parseFloat(row.querySelector('.item-rate')?.value);
    const discount = parseFloat(row.querySelector('.item-discount')?.value) || 0;

    if (!skuId || isNaN(qty) || qty <= 0 || isNaN(rate) || rate < 0) {
      valid = false;
      return;
    }
    const opt = skuSel.options[skuSel.selectedIndex];
    items.push({
      skuId,
      skuName: opt.dataset.name || opt.text,
      category: opt.dataset.cat,
      brand: opt.dataset.brand,
      size: opt.dataset.size,
      unit: opt.dataset.unit,
      qty,
      rate,
      discount,
    });
  });

  if (!valid || items.length === 0) {
    showError('Please fill in all item fields (SKU, quantity, rate) correctly.');
    return;
  }

  // Check stock availability
  for (const item of items) {
    const inv = InventoryDB.getByOutletAndSku(currentOutletId, item.skuId);
    if (inv && inv.qty < item.qty) {
      const sku = SKUDB.getById(item.skuId);
      showError(`Insufficient stock for ${sku?.name || 'item'}. Available: ${inv.qty} ${inv.unit || ''}`);
      return;
    }
  }

  const gross = items.reduce((a, i) => a + i.qty * i.rate, 0);
  const totalDiscount = items.reduce((a, i) => a + i.discount, 0);
  const total = Math.max(0, gross - totalDiscount);

  SaleDB.add({
    outletId: currentOutletId,
    userId: currentUser.id,
    date: date + 'T' + new Date().toTimeString().slice(0, 8) + '.000Z',
    items,
    customerName: customer,
    customerPhone: phone,
    paymentMode: payment,
    grossAmount: gross,
    discount: totalDiscount,
    totalAmount: total,
  });

  toast(`Sale of ${formatCurrency(total)} recorded successfully!`, 'success');
  form.reset();
  document.getElementById('sf-date').value = today();
  const tbody = document.getElementById('sale-items-body');
  const skus = SKUDB.getAll();
  const cats = [...new Set(skus.map(s => s.category))];
  tbody.innerHTML = renderSaleItemRow(0, skus, cats);
  itemRowIndex = 1;
  bindItemRowEvents();
  recalcTotals();

  // Refresh overview
  document.querySelector('.tab-btn[data-tab-target="tab-overview"]')?.click();
}

function bindSalesHistory() {
  const periodSel = document.getElementById('sales-filter-period');
  const fromIn = document.getElementById('sales-filter-from');
  const toIn   = document.getElementById('sales-filter-to');
  if (!periodSel) return;

  function refresh() {
    let from, to = today();
    const period = periodSel.value;
    if (period === 'today') { from = today(); }
    else if (period === 'week') { from = daysAgo(6); }
    else if (period === 'month') { const m = new Date(); m.setDate(1); from = m.toISOString().slice(0, 10); }
    else if (period === 'custom') { from = fromIn.value; to = toIn.value; }
    else { from = daysAgo(3650); }

    if (!from) return;
    const sales = SaleDB.getByDateRange(from, to, currentOutletId).slice().reverse();
    const tableEl = document.getElementById('sales-history-table');
    if (tableEl) tableEl.innerHTML = salesTable(sales);
    document.getElementById('sales-count-badge').textContent = `${sales.length} records`;
    bindSaleDetails();
  }

  periodSel.addEventListener('change', () => {
    const isCustom = periodSel.value === 'custom';
    fromIn.classList.toggle('hidden', !isCustom);
    toIn.classList.toggle('hidden', !isCustom);
    refresh();
  });
  fromIn.addEventListener('change', refresh);
  toIn.addEventListener('change', refresh);

  fromIn.classList.add('hidden');
  toIn.classList.add('hidden');
  refresh();
}

function bindSaleDetails() {
  document.querySelectorAll('.sale-row[data-id]').forEach(row => {
    row.addEventListener('click', () => {
      const sale = SaleDB.getById(row.dataset.id);
      if (!sale) return;
      const body = document.getElementById('sale-detail-body');
      if (body) {
        const itemRows = (sale.items || []).map(i => `
          <tr>
            <td>${i.category}</td>
            <td>${i.brand}</td>
            <td>${i.skuName}</td>
            <td>${i.size}</td>
            <td>${i.qty} ${i.unit}</td>
            <td>${formatCurrency(i.rate)}</td>
            <td>${formatCurrency(i.discount)}</td>
            <td class="text-bold">${formatCurrency(i.qty * i.rate - (i.discount || 0))}</td>
          </tr>
        `).join('');

        body.innerHTML = `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.75rem;margin-bottom:1rem;">
            <div><div class="form-label">Date</div><div>${formatDate(sale.date)}</div></div>
            <div><div class="form-label">Payment</div><div><span class="badge badge-neutral">${sale.paymentMode}</span></div></div>
            <div><div class="form-label">Customer</div><div>${sale.customerName || '—'}</div></div>
            <div><div class="form-label">Phone</div><div>${sale.customerPhone || '—'}</div></div>
          </div>
          <div class="table-wrap" style="border:1px solid var(--color-border);border-radius:var(--radius-sm);margin-bottom:1rem;">
            <table>
              <thead><tr><th>Cat.</th><th>Brand</th><th>SKU</th><th>Size</th><th>Qty</th><th>Rate</th><th>Disc.</th><th>Amount</th></tr></thead>
              <tbody>${itemRows}</tbody>
            </table>
          </div>
          <div style="display:flex;justify-content:flex-end;">
            <div style="width:260px;">
              <div style="display:flex;justify-content:space-between;padding:0.3rem 0;font-size:0.85rem;color:var(--color-text-2);"><span>Gross</span><span>${formatCurrency(sale.grossAmount)}</span></div>
              <div style="display:flex;justify-content:space-between;padding:0.3rem 0;font-size:0.85rem;color:var(--color-text-2);"><span>Discount</span><span>- ${formatCurrency(sale.discount)}</span></div>
              <hr class="divider" style="margin:0.3rem 0;">
              <div style="display:flex;justify-content:space-between;padding:0.3rem 0;font-weight:600;"><span>Net Amount</span><span>${formatCurrency(sale.totalAmount)}</span></div>
            </div>
          </div>
        `;
      }
      openModal('sale-detail-modal');
    });
  });
}
