// pages/inventory.js — Inventory Manager Dashboard

import { InventoryDB, SKUDB, OutletDB, StockLogDB, formatCurrency, formatDate, today } from '../db.js';
import { toast, bindModalClose, openModal, closeModal, confirm } from '../components/modals.js';
import { ICONS } from '../components/nav.js';

let currentUser = null;

export function renderInventoryPage(user) {
  currentUser = user;
  const outlets = OutletDB.getAll();

  return `
    <div class="page-content">
      <div class="page-header">
        <div class="page-title">Inventory Management</div>
        <div class="page-subtitle">Track and manage stock across all outlets in real time</div>
      </div>
      <div class="tabs">
        <button class="tab-btn active" data-tab-target="inv-tab-overview">Overview</button>
        <button class="tab-btn" data-tab-target="inv-tab-stock">Stock Levels</button>
        <button class="tab-btn" data-tab-target="inv-tab-log">Stock Log</button>
      </div>

      <div class="tab-pane active" id="inv-tab-overview">${renderInvOverview(outlets)}</div>
      <div class="tab-pane" id="inv-tab-stock">${renderStockLevels(outlets)}</div>
      <div class="tab-pane" id="inv-tab-log">${renderStockLog(outlets)}</div>
    </div>

    ${renderAddStockModal(outlets)}
    ${renderTransferModal(outlets)}
    ${renderThresholdModal()}
  `;
}

function renderInvOverview(outlets) {
  const allInv = InventoryDB.getAll();
  const lowStock = InventoryDB.getLowStock();
  const skus = SKUDB.getAll();
  const skuMap = Object.fromEntries(skus.map(s => [s.id, s]));

  const totalSkus = allInv.length;
  const totalValue = 0; // No purchase price in schema, skip
  const totalLow = lowStock.length;

  const outletStockSummary = outlets.map(o => {
    const items = allInv.filter(i => i.outletId === o.id);
    const lowItems = items.filter(i => i.qty <= i.lowStockThreshold);
    const totalQty = items.reduce((a, i) => a + i.qty, 0);
    return { outlet: o, totalQty, lowCount: lowItems.length, skuCount: items.length };
  });

  const outletRows = outletStockSummary.map(s => `
    <tr>
      <td class="text-bold">${s.outlet.name}</td>
      <td>${s.skuCount} SKUs</td>
      <td>${s.totalQty} units</td>
      <td>${s.lowCount > 0
        ? `<span class="badge badge-warning">${s.lowCount} low</span>`
        : `<span class="badge badge-success">All OK</span>`}
      </td>
      <td>
        <button class="btn btn-ghost btn-sm view-outlet-stock" data-outlet-id="${s.outlet.id}">View Stock</button>
      </td>
    </tr>
  `).join('');

  const lowRows = lowStock.slice(0, 10).map(item => {
    const sku = skuMap[item.skuId];
    const outlet = outlets.find(o => o.id === item.outletId);
    if (!sku || !outlet) return '';
    return `
      <tr>
        <td>${outlet.name}</td>
        <td>${sku.name}</td>
        <td>${sku.category}</td>
        <td class="text-bold text-warning">${item.qty}</td>
        <td>${item.lowStockThreshold}</td>
        <td>${sku.unit}</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="stat-grid">
      <div class="stat-card accent">
        <div class="stat-label">Total SKUs Tracked</div>
        <div class="stat-value">${totalSkus}</div>
        <div class="stat-sub">Across ${outlets.length} outlets</div>
      </div>
      <div class="stat-card ${totalLow > 0 ? 'warning' : 'success'}">
        <div class="stat-label">Low Stock Alerts</div>
        <div class="stat-value">${totalLow}</div>
        <div class="stat-sub">Items below threshold</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Outlets Managed</div>
        <div class="stat-value">${outlets.length}</div>
        <div class="stat-sub">Active outlets</div>
      </div>
    </div>

    ${totalLow > 0 ? `
      <div class="alert alert-warning">
        ${ICONS.bell}
        <span><strong>${totalLow} SKU${totalLow > 1 ? 's' : ''}</strong> across outlets are at or below minimum stock threshold. Review and restock as needed.</span>
      </div>
    ` : ''}

    <div class="toolbar" style="margin-bottom:1rem;">
      <div class="toolbar-left"></div>
      <div class="toolbar-right">
        <button class="btn btn-primary" id="open-add-stock-btn">${ICONS.plus} Add Stock</button>
        <button class="btn btn-ghost" id="open-transfer-btn">${ICONS.transfer} Transfer Stock</button>
      </div>
    </div>

    <div class="col-grid-2">
      <div class="card">
        <div class="card-header"><div class="card-title">Outlet Stock Summary</div></div>
        <div class="card-body no-pad">
          <div class="table-wrap">
            <table>
              <thead><tr><th>Outlet</th><th>SKUs</th><th>Total Qty</th><th>Alerts</th><th></th></tr></thead>
              <tbody>${outletRows}</tbody>
            </table>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-header">
          <div class="card-title">Low Stock Items</div>
          <span class="badge badge-warning">${totalLow} items</span>
        </div>
        <div class="card-body no-pad">
          ${totalLow === 0
            ? `<div class="table-empty">No low-stock alerts. All items above thresholds.</div>`
            : `<div class="table-wrap">
              <table>
                <thead><tr><th>Outlet</th><th>SKU</th><th>Category</th><th>Qty</th><th>Min.</th><th>Unit</th></tr></thead>
                <tbody>${lowRows}</tbody>
              </table>
            </div>`}
        </div>
      </div>
    </div>
  `;
}

function renderStockLevels(outlets) {
  return `
    <div class="toolbar">
      <div class="toolbar-left">
        <select class="form-control" id="stock-outlet-filter" style="width:auto;">
          <option value="">All Outlets</option>
          ${outlets.map(o => `<option value="${o.id}">${o.name}</option>`).join('')}
        </select>
        <select class="form-control" id="stock-cat-filter" style="width:auto;">
          <option value="">All Categories</option>
          ${[...new Set(SKUDB.getAll().map(s => s.category))].map(c => `<option>${c}</option>`).join('')}
        </select>
      </div>
      <div class="toolbar-right">
        <button class="btn btn-primary" id="open-add-stock-btn2">${ICONS.plus} Add Stock</button>
        <button class="btn btn-ghost" id="open-transfer-btn2">${ICONS.transfer} Transfer</button>
      </div>
    </div>
    <div class="card">
      <div class="card-body no-pad">
        <div class="table-wrap" id="stock-table-wrap">
          ${renderStockTable('', '', outlets)}
        </div>
      </div>
    </div>
  `;
}

function renderStockTable(outletFilter, catFilter, outlets) {
  const allInv = InventoryDB.getAll();
  const skus = SKUDB.getAll();
  const skuMap = Object.fromEntries(skus.map(s => [s.id, s]));
  const outletMap = Object.fromEntries(outlets.map(o => [o.id, o]));

  let items = allInv;
  if (outletFilter) items = items.filter(i => i.outletId === outletFilter);
  if (catFilter) items = items.filter(i => skuMap[i.skuId]?.category === catFilter);

  if (!items.length) return `<div class="table-empty">No inventory records match the selected filters.</div>`;

  const rows = items.map(item => {
    const sku = skuMap[item.skuId];
    const outlet = outletMap[item.outletId];
    if (!sku || !outlet) return '';
    const isLow = item.qty <= item.lowStockThreshold;
    return `
      <tr class="${isLow ? 'low-stock' : ''}">
        <td>${outlet.name}</td>
        <td>${sku.category}</td>
        <td>${sku.brand}</td>
        <td>${sku.name}</td>
        <td>${sku.size}</td>
        <td class="text-bold">${item.qty}</td>
        <td>${sku.unit}</td>
        <td>
          <div class="flex-center gap-1">
            <span>${item.lowStockThreshold}</span>
            <button class="btn-icon set-threshold-btn" data-inv-id="${item.id}" data-current="${item.lowStockThreshold}" title="Set threshold">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="13" height="13"><path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"/></svg>
            </button>
          </div>
        </td>
        <td>${isLow ? `<span class="badge badge-warning">Low</span>` : `<span class="badge badge-success">OK</span>`}</td>
      </tr>
    `;
  }).join('');

  return `
    <table>
      <thead>
        <tr>
          <th>Outlet</th><th>Category</th><th>Brand</th><th>SKU</th><th>Size</th>
          <th>Qty</th><th>Unit</th><th>Min. Threshold</th><th>Status</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderStockLog(outlets) {
  const outletMap = Object.fromEntries(outlets.map(o => [o.id, o]));
  const skus = SKUDB.getAll();
  const skuMap = Object.fromEntries(skus.map(s => [s.id, s]));
  const logs = StockLogDB.getRecent(100);

  if (!logs.length) return `<div class="card"><div class="table-empty">No stock log entries yet.</div></div>`;

  const typeLabel = { add: 'Add', deduct: 'Sale Deduct', transfer: 'Transfer' };
  const typeBadge = { add: 'badge-success', deduct: 'badge-neutral', transfer: 'badge-info' };

  const rows = logs.map(log => {
    const sku = skuMap[log.skuId];
    const outlet = outletMap[log.outletId];
    const toOutlet = log.toOutletId ? outletMap[log.toOutletId] : null;
    return `
      <tr>
        <td>${formatDate(log.date)}</td>
        <td><span class="badge ${typeBadge[log.type] || 'badge-neutral'}">${typeLabel[log.type] || log.type}</span></td>
        <td>${outlet?.name || log.outletId}</td>
        <td>${toOutlet ? `→ ${toOutlet.name}` : '—'}</td>
        <td>${sku?.name || log.skuId}</td>
        <td class="text-bold">${log.qty}</td>
        <td class="text-muted" style="font-size:0.8rem;">${log.note || '—'}</td>
      </tr>
    `;
  }).join('');

  return `
    <div class="card">
      <div class="card-header">
        <div class="card-title">Stock Activity Log</div>
        <span class="badge badge-neutral">Last 100 entries</span>
      </div>
      <div class="card-body no-pad">
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Type</th><th>Outlet</th><th>To Outlet</th><th>SKU</th><th>Qty</th><th>Note</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderAddStockModal(outlets) {
  const skus = SKUDB.getAll();
  return `
    <div class="modal-backdrop" id="add-stock-modal">
      <div class="modal modal-md">
        <div class="modal-header">
          <span class="modal-title">Add Stock</span>
          <button class="modal-close btn-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <form id="add-stock-form" novalidate>
            <div class="form-group">
              <label class="form-label" for="as-outlet">Outlet <span class="required">*</span></label>
              <select id="as-outlet" class="form-control" required>
                <option value="">Select outlet…</option>
                ${outlets.map(o => `<option value="${o.id}">${o.name}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="as-sku">SKU / Tile <span class="required">*</span></label>
              <select id="as-sku" class="form-control" required>
                <option value="">Select SKU…</option>
                ${skus.map(s => `<option value="${s.id}">${s.name} (${s.size})</option>`).join('')}
              </select>
            </div>
            <div class="form-grid form-grid-2">
              <div class="form-group">
                <label class="form-label" for="as-qty">Quantity <span class="required">*</span></label>
                <input type="number" id="as-qty" class="form-control" min="1" step="1" placeholder="0" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="as-date">Date <span class="required">*</span></label>
                <input type="date" id="as-date" class="form-control" value="${today()}" required>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="as-note">Note</label>
              <input type="text" id="as-note" class="form-control" placeholder="e.g. Supplier delivery">
            </div>
            <div id="add-stock-error" class="alert alert-danger hidden"></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" data-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="add-stock-submit">${ICONS.plus} Add Stock</button>
        </div>
      </div>
    </div>
  `;
}

function renderTransferModal(outlets) {
  const skus = SKUDB.getAll();
  return `
    <div class="modal-backdrop" id="transfer-modal">
      <div class="modal modal-md">
        <div class="modal-header">
          <span class="modal-title">Transfer Stock Between Outlets</span>
          <button class="modal-close btn-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <form id="transfer-form" novalidate>
            <div class="form-grid form-grid-2">
              <div class="form-group">
                <label class="form-label" for="tr-from">From Outlet <span class="required">*</span></label>
                <select id="tr-from" class="form-control" required>
                  <option value="">Select…</option>
                  ${outlets.map(o => `<option value="${o.id}">${o.name}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="tr-to">To Outlet <span class="required">*</span></label>
                <select id="tr-to" class="form-control" required>
                  <option value="">Select…</option>
                  ${outlets.map(o => `<option value="${o.id}">${o.name}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="tr-sku">SKU / Tile <span class="required">*</span></label>
              <select id="tr-sku" class="form-control" required>
                <option value="">Select SKU…</option>
                ${skus.map(s => `<option value="${s.id}">${s.name} (${s.size})</option>`).join('')}
              </select>
            </div>
            <div class="form-group" id="tr-avail-wrap" style="display:none;">
              <div class="alert alert-info" style="margin:0;">
                ${ICONS.box}
                <span id="tr-avail-text">Available at source outlet: —</span>
              </div>
            </div>
            <div class="form-grid form-grid-2">
              <div class="form-group">
                <label class="form-label" for="tr-qty">Quantity to Transfer <span class="required">*</span></label>
                <input type="number" id="tr-qty" class="form-control" min="1" step="1" placeholder="0" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="tr-date">Date <span class="required">*</span></label>
                <input type="date" id="tr-date" class="form-control" value="${today()}" required>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="tr-note">Note</label>
              <input type="text" id="tr-note" class="form-control" placeholder="Optional reason for transfer">
            </div>
            <div id="transfer-error" class="alert alert-danger hidden"></div>
          </form>
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" data-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="transfer-submit">${ICONS.transfer} Transfer</button>
        </div>
      </div>
    </div>
  `;
}

function renderThresholdModal() {
  return `
    <div class="modal-backdrop" id="threshold-modal">
      <div class="modal modal-sm">
        <div class="modal-header">
          <span class="modal-title">Set Low Stock Threshold</span>
          <button class="modal-close btn-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.75" stroke="currentColor" width="18" height="18"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
          </button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label" for="th-value">Minimum Stock Level</label>
            <input type="number" id="th-value" class="form-control" min="0" step="1">
            <div class="form-hint">An alert will show when stock drops to or below this level.</div>
          </div>
          <input type="hidden" id="th-inv-id">
        </div>
        <div class="modal-footer">
          <button class="btn btn-ghost" data-dismiss="modal">Cancel</button>
          <button class="btn btn-primary" id="threshold-submit">Save Threshold</button>
        </div>
      </div>
    </div>
  `;
}

export function bindInventoryEvents(user) {
  currentUser = user;
  const outlets = OutletDB.getAll();

  bindModalClose();
  bindTabSwitching();
  bindAddStockButtons(outlets);
  bindAddStockForm(outlets);
  bindTransferButtons(outlets);
  bindTransferForm(outlets);
  bindStockFilters(outlets);
  bindThresholdButtons();
  bindViewOutletStock(outlets);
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

function bindAddStockButtons(outlets) {
  ['open-add-stock-btn', 'open-add-stock-btn2'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', () => openModal('add-stock-modal'));
  });
}

function bindAddStockForm(outlets) {
  document.getElementById('add-stock-submit')?.addEventListener('click', () => {
    const outletId = document.getElementById('as-outlet').value;
    const skuId = document.getElementById('as-sku').value;
    const qty = parseInt(document.getElementById('as-qty').value);
    const date = document.getElementById('as-date').value;
    const note = document.getElementById('as-note').value.trim();
    const errEl = document.getElementById('add-stock-error');
    errEl.classList.add('hidden');

    if (!outletId || !skuId || isNaN(qty) || qty < 1 || !date) {
      errEl.textContent = 'Please fill in all required fields with valid values.';
      errEl.classList.remove('hidden');
      return;
    }

    InventoryDB.addStock(outletId, skuId, qty);
    StockLogDB.add({ type: 'add', outletId, skuId, qty, date, userId: currentUser.id, note: note || 'Manual stock addition' });
    closeModal('add-stock-modal');
    document.getElementById('add-stock-form').reset();
    document.getElementById('as-date').value = today();
    toast('Stock added successfully!', 'success');
    refreshStockDisplay(outlets);
  });
}

function bindTransferButtons(outlets) {
  ['open-transfer-btn', 'open-transfer-btn2'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', () => openModal('transfer-modal'));
  });
}

function bindTransferForm(outlets) {
  // Show available stock when from+sku selected
  function updateAvail() {
    const fromId = document.getElementById('tr-from').value;
    const skuId = document.getElementById('tr-sku').value;
    const wrap = document.getElementById('tr-avail-wrap');
    if (fromId && skuId) {
      const inv = InventoryDB.getByOutletAndSku(fromId, skuId);
      const sku = SKUDB.getById(skuId);
      document.getElementById('tr-avail-text').textContent =
        `Available at source outlet: ${inv?.qty ?? 0} ${sku?.unit || 'units'}`;
      wrap.style.display = '';
    } else {
      wrap.style.display = 'none';
    }
  }
  document.getElementById('tr-from')?.addEventListener('change', updateAvail);
  document.getElementById('tr-sku')?.addEventListener('change', updateAvail);

  document.getElementById('transfer-submit')?.addEventListener('click', () => {
    const fromId = document.getElementById('tr-from').value;
    const toId   = document.getElementById('tr-to').value;
    const skuId  = document.getElementById('tr-sku').value;
    const qty    = parseInt(document.getElementById('tr-qty').value);
    const date   = document.getElementById('tr-date').value;
    const note   = document.getElementById('tr-note').value.trim();
    const errEl  = document.getElementById('transfer-error');
    errEl.classList.add('hidden');

    if (!fromId || !toId || !skuId || isNaN(qty) || qty < 1 || !date) {
      errEl.textContent = 'Please fill in all required fields.'; errEl.classList.remove('hidden'); return;
    }
    if (fromId === toId) {
      errEl.textContent = 'Source and destination outlets must be different.'; errEl.classList.remove('hidden'); return;
    }

    const sourceInv = InventoryDB.getByOutletAndSku(fromId, skuId);
    if (!sourceInv || sourceInv.qty < qty) {
      errEl.textContent = `Insufficient stock at source outlet. Available: ${sourceInv?.qty ?? 0}`;
      errEl.classList.remove('hidden'); return;
    }

    InventoryDB.deductStock(fromId, skuId, qty);
    InventoryDB.addStock(toId, skuId, qty);
    StockLogDB.add({
      type: 'transfer', outletId: fromId, toOutletId: toId, skuId, qty, date,
      userId: currentUser.id,
      note: note || `Transfer from ${OutletDB.getById(fromId)?.name} to ${OutletDB.getById(toId)?.name}`,
    });

    closeModal('transfer-modal');
    document.getElementById('transfer-form').reset();
    document.getElementById('tr-date').value = today();
    document.getElementById('tr-avail-wrap').style.display = 'none';
    toast('Stock transferred successfully!', 'success');
    refreshStockDisplay(outlets);
  });
}

function bindStockFilters(outlets) {
  ['stock-outlet-filter', 'stock-cat-filter'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => {
      const outletFilter = document.getElementById('stock-outlet-filter')?.value || '';
      const catFilter    = document.getElementById('stock-cat-filter')?.value || '';
      const wrap = document.getElementById('stock-table-wrap');
      if (wrap) wrap.innerHTML = renderStockTable(outletFilter, catFilter, outlets);
      bindThresholdButtons();
    });
  });
}

function bindThresholdButtons() {
  document.querySelectorAll('.set-threshold-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('th-inv-id').value = btn.dataset.invId;
      document.getElementById('th-value').value = btn.dataset.current;
      openModal('threshold-modal');
    });
  });

  document.getElementById('threshold-submit')?.addEventListener('click', () => {
    const invId = document.getElementById('th-inv-id').value;
    const val   = parseInt(document.getElementById('th-value').value);
    if (isNaN(val) || val < 0) { toast('Please enter a valid threshold value.', 'danger'); return; }
    InventoryDB.update(invId, { lowStockThreshold: val });
    closeModal('threshold-modal');
    toast('Threshold updated.', 'success');
    const outlets = OutletDB.getAll();
    refreshStockDisplay(outlets);
  });
}

function bindViewOutletStock(outlets) {
  document.querySelectorAll('.view-outlet-stock').forEach(btn => {
    btn.addEventListener('click', () => {
      // Switch to stock tab and filter by outlet
      document.querySelector('.tab-btn[data-tab-target="inv-tab-stock"]')?.click();
      const filterSel = document.getElementById('stock-outlet-filter');
      if (filterSel) {
        filterSel.value = btn.dataset.outletId;
        filterSel.dispatchEvent(new Event('change'));
      }
    });
  });
}

function refreshStockDisplay(outlets) {
  const outletFilter = document.getElementById('stock-outlet-filter')?.value || '';
  const catFilter    = document.getElementById('stock-cat-filter')?.value || '';
  const wrap = document.getElementById('stock-table-wrap');
  if (wrap) { wrap.innerHTML = renderStockTable(outletFilter, catFilter, outlets); bindThresholdButtons(); }

  // Refresh overview stats
  const overviewTab = document.getElementById('inv-tab-overview');
  if (overviewTab && overviewTab.classList.contains('active')) {
    overviewTab.innerHTML = renderInvOverview(outlets);
    bindAddStockButtons(outlets);
    bindTransferButtons(outlets);
    bindViewOutletStock(outlets);
  }
}
