// db.js — Kamrup Tiles Data Layer (localStorage)

const DB_VERSION = 'kt_v1';

// ─── Keys ────────────────────────────────────────────────────────────────────
const KEYS = {
  outlets: 'kt_outlets',
  users: 'kt_users',
  skus: 'kt_skus',
  inventory: 'kt_inventory',
  sales: 'kt_sales',
  stockLogs: 'kt_stockLogs',
  initialized: 'kt_initialized',
};

// ─── Generic helpers ──────────────────────────────────────────────────────────
function getAll(key) {
  try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
}
function setAll(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}
function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// ─── Outlets ──────────────────────────────────────────────────────────────────
export const OutletDB = {
  getAll: () => getAll(KEYS.outlets),
  getById: (id) => getAll(KEYS.outlets).find(o => o.id === id),
  add(outlet) {
    const all = getAll(KEYS.outlets);
    const rec = { id: genId(), ...outlet };
    setAll(KEYS.outlets, [...all, rec]);
    return rec;
  },
  update(id, changes) {
    const all = getAll(KEYS.outlets).map(o => o.id === id ? { ...o, ...changes } : o);
    setAll(KEYS.outlets, all);
  },
  delete(id) {
    setAll(KEYS.outlets, getAll(KEYS.outlets).filter(o => o.id !== id));
  },
};

// ─── Users ────────────────────────────────────────────────────────────────────
export const UserDB = {
  getAll: () => getAll(KEYS.users),
  getById: (id) => getAll(KEYS.users).find(u => u.id === id),
  getByEmail: (email) => getAll(KEYS.users).find(u => u.email.toLowerCase() === email.toLowerCase()),
  add(user) {
    const all = getAll(KEYS.users);
    const rec = { id: genId(), active: true, ...user };
    setAll(KEYS.users, [...all, rec]);
    return rec;
  },
  update(id, changes) {
    const all = getAll(KEYS.users).map(u => u.id === id ? { ...u, ...changes } : u);
    setAll(KEYS.users, all);
  },
  delete(id) {
    setAll(KEYS.users, getAll(KEYS.users).filter(u => u.id !== id));
  },
  authenticate(email, password) {
    const user = UserDB.getByEmail(email);
    if (user && user.password === password && user.active !== false) return user;
    return null;
  },
};

// ─── SKUs ─────────────────────────────────────────────────────────────────────
export const SKUDB = {
  getAll: () => getAll(KEYS.skus),
  getById: (id) => getAll(KEYS.skus).find(s => s.id === id),
  add(sku) {
    const all = getAll(KEYS.skus);
    const rec = { id: genId(), ...sku };
    setAll(KEYS.skus, [...all, rec]);
    return rec;
  },
  update(id, changes) {
    const all = getAll(KEYS.skus).map(s => s.id === id ? { ...s, ...changes } : s);
    setAll(KEYS.skus, all);
  },
  delete(id) {
    setAll(KEYS.skus, getAll(KEYS.skus).filter(s => s.id !== id));
  },
};

// ─── Inventory ────────────────────────────────────────────────────────────────
export const InventoryDB = {
  getAll: () => getAll(KEYS.inventory),
  getByOutlet: (outletId) => getAll(KEYS.inventory).filter(i => i.outletId === outletId),
  getByOutletAndSku: (outletId, skuId) =>
    getAll(KEYS.inventory).find(i => i.outletId === outletId && i.skuId === skuId),
  ensureRecord(outletId, skuId) {
    let rec = InventoryDB.getByOutletAndSku(outletId, skuId);
    if (!rec) {
      const all = getAll(KEYS.inventory);
      rec = { id: genId(), outletId, skuId, qty: 0, lowStockThreshold: 10 };
      setAll(KEYS.inventory, [...all, rec]);
    }
    return rec;
  },
  addStock(outletId, skuId, qty) {
    const rec = InventoryDB.ensureRecord(outletId, skuId);
    const all = getAll(KEYS.inventory).map(i =>
      i.outletId === outletId && i.skuId === skuId ? { ...i, qty: i.qty + qty } : i
    );
    setAll(KEYS.inventory, all);
    return rec;
  },
  deductStock(outletId, skuId, qty) {
    const all = getAll(KEYS.inventory).map(i => {
      if (i.outletId === outletId && i.skuId === skuId) {
        return { ...i, qty: Math.max(0, i.qty - qty) };
      }
      return i;
    });
    setAll(KEYS.inventory, all);
  },
  setThreshold(outletId, skuId, threshold) {
    const all = getAll(KEYS.inventory).map(i =>
      i.outletId === outletId && i.skuId === skuId ? { ...i, lowStockThreshold: threshold } : i
    );
    setAll(KEYS.inventory, all);
  },
  getLowStock() {
    return getAll(KEYS.inventory).filter(i => i.qty <= i.lowStockThreshold);
  },
  update(id, changes) {
    const all = getAll(KEYS.inventory).map(i => i.id === id ? { ...i, ...changes } : i);
    setAll(KEYS.inventory, all);
  },
};

// ─── Sales ────────────────────────────────────────────────────────────────────
export const SaleDB = {
  getAll: () => getAll(KEYS.sales),
  getById: (id) => getAll(KEYS.sales).find(s => s.id === id),
  getByOutlet: (outletId) => getAll(KEYS.sales).filter(s => s.outletId === outletId),
  getByDateRange(from, to, outletId = null) {
    return getAll(KEYS.sales).filter(s => {
      const d = s.date.slice(0, 10);
      const inRange = d >= from && d <= to;
      return outletId ? inRange && s.outletId === outletId : inRange;
    });
  },
  add(sale) {
    const all = getAll(KEYS.sales);
    const rec = { id: genId(), createdAt: new Date().toISOString(), ...sale };
    setAll(KEYS.sales, [...all, rec]);
    // Deduct inventory for each item
    if (rec.items && rec.items.length) {
      rec.items.forEach(item => {
        InventoryDB.deductStock(rec.outletId, item.skuId, Number(item.qty));
        StockLogDB.add({
          type: 'deduct',
          outletId: rec.outletId,
          skuId: item.skuId,
          qty: Number(item.qty),
          date: rec.date,
          userId: rec.userId,
          note: `Sale #${rec.id}`,
        });
      });
    }
    return rec;
  },
  delete(id) {
    setAll(KEYS.sales, getAll(KEYS.sales).filter(s => s.id !== id));
  },
};

// ─── Stock Logs ───────────────────────────────────────────────────────────────
export const StockLogDB = {
  getAll: () => getAll(KEYS.stockLogs),
  getRecent: (n = 50) => getAll(KEYS.stockLogs).slice(-n).reverse(),
  getByOutlet: (outletId) =>
    getAll(KEYS.stockLogs).filter(l => l.outletId === outletId || l.toOutletId === outletId),
  add(log) {
    const all = getAll(KEYS.stockLogs);
    const rec = { id: genId(), createdAt: new Date().toISOString(), ...log };
    setAll(KEYS.stockLogs, [...all, rec]);
    return rec;
  },
};

// ─── Seed Data ────────────────────────────────────────────────────────────────
export function initDB() {
  if (localStorage.getItem(KEYS.initialized) === DB_VERSION) return;

  // Clear
  Object.values(KEYS).forEach(k => localStorage.removeItem(k));

  // Outlets
  const outlets = [
    { id: 'out1', name: 'Guwahati Main', address: 'GS Road, Guwahati, Assam 781005', phone: '9876543210' },
    { id: 'out2', name: 'Dispur Branch', address: 'Dispur, Guwahati, Assam 781006', phone: '9876543211' },
    { id: 'out3', name: 'Jorhat Outlet', address: 'AT Road, Jorhat, Assam 785001', phone: '9876543212' },
    { id: 'out4', name: 'Silchar Outlet', address: 'Silchar, Assam 788001', phone: '9876543213' },
  ];
  setAll(KEYS.outlets, outlets);

  // Users
  const users = [
    { id: 'u1', name: 'Admin User', email: 'admin@kamrup.com', password: 'admin123', role: 'admin', outletIds: [], active: true },
    { id: 'u2', name: 'Rahul Das', email: 'outlet1@kamrup.com', password: 'outlet123', role: 'outlet_manager', outletIds: ['out1'], active: true },
    { id: 'u3', name: 'Priya Borah', email: 'outlet2@kamrup.com', password: 'outlet123', role: 'outlet_manager', outletIds: ['out2'], active: true },
    { id: 'u4', name: 'Amit Saikia', email: 'outlet3@kamrup.com', password: 'outlet123', role: 'outlet_manager', outletIds: ['out3'], active: true },
    { id: 'u5', name: 'Neha Sharma', email: 'outlet4@kamrup.com', password: 'outlet123', role: 'outlet_manager', outletIds: ['out4'], active: true },
    { id: 'u6', name: 'Deepak Kalita', email: 'inventory@kamrup.com', password: 'inv123', role: 'inventory_manager', outletIds: ['out1', 'out2', 'out3', 'out4'], active: true },
    { id: 'u7', name: 'CA Ramesh Gupta', email: 'ca@kamrup.com', password: 'ca123', role: 'ca', outletIds: [], active: true },
  ];
  setAll(KEYS.users, users);

  // SKUs
  const skus = [
    { id: 'sku1', category: 'Floor Ceramic', brand: 'Kajaria', size: '2×2 ft', unit: 'boxes', name: 'Kajaria Floor Ceramic 2×2' },
    { id: 'sku2', category: 'Floor Ceramic', brand: 'Somany', size: '2×2 ft', unit: 'boxes', name: 'Somany Floor Ceramic 2×2' },
    { id: 'sku3', category: 'Floor Vitrified', brand: 'Kajaria', size: '2×4 ft', unit: 'boxes', name: 'Kajaria Vitrified 2×4' },
    { id: 'sku4', category: 'Floor Vitrified', brand: 'Asian Granito', size: '4×4 ft', unit: 'sq.ft', name: 'Asian Granito Vitrified 4×4' },
    { id: 'sku5', category: 'Wall Tiles', brand: 'Kajaria', size: '1×2 ft', unit: 'boxes', name: 'Kajaria Wall 1×2' },
    { id: 'sku6', category: 'Wall Tiles', brand: 'Nitco', size: '1×2 ft', unit: 'boxes', name: 'Nitco Wall 1×2' },
    { id: 'sku7', category: 'Wall Tiles', brand: 'Somany', size: '2×2 ft', unit: 'boxes', name: 'Somany Wall 2×2' },
    { id: 'sku8', category: 'Marble', brand: 'Nitco', size: '2×4 ft', unit: 'sq.ft', name: 'Nitco Marble 2×4' },
    { id: 'sku9', category: 'Marble', brand: 'Asian Granito', size: '2×2 ft', unit: 'sq.ft', name: 'Asian Granito Marble 2×2' },
    { id: 'sku10', category: 'Parking Tiles', brand: 'Somany', size: '2×2 ft', unit: 'boxes', name: 'Somany Parking 2×2' },
    { id: 'sku11', category: 'Parking Tiles', brand: 'Kajaria', size: '2×4 ft', unit: 'boxes', name: 'Kajaria Parking 2×4' },
    { id: 'sku12', category: 'Floor Vitrified', brand: 'Nitco', size: '24×48 in', unit: 'boxes', name: 'Nitco Vitrified 24×48' },
    { id: 'sku13', category: 'Floor Ceramic', brand: 'Asian Granito', size: '2×4 ft', unit: 'boxes', name: 'Asian Granito Ceramic 2×4' },
    { id: 'sku14', category: 'Wall Tiles', brand: 'Asian Granito', size: '1×2 ft', unit: 'boxes', name: 'Asian Granito Wall 1×2' },
    { id: 'sku15', category: 'Marble', brand: 'Kajaria', size: '4×4 ft', unit: 'sq.ft', name: 'Kajaria Marble 4×4' },
  ];
  setAll(KEYS.skus, skus);

  // Inventory — stock per outlet per SKU
  const inventory = [];
  const stockLevels = {
    out1: { sku1:120, sku2:80, sku3:60, sku4:200, sku5:90, sku6:45, sku7:70, sku8:150, sku9:180, sku10:55, sku11:40, sku12:35, sku13:50, sku14:30, sku15:95 },
    out2: { sku1:60, sku2:40, sku3:30, sku4:100, sku5:45, sku6:8, sku7:35, sku8:70, sku9:90, sku10:25, sku11:12, sku12:5, sku13:22, sku14:15, sku15:48 },
    out3: { sku1:45, sku2:25, sku3:20, sku4:80, sku5:30, sku6:20, sku7:25, sku8:60, sku9:70, sku10:18, sku11:14, sku12:8, sku13:16, sku14:12, sku15:32 },
    out4: { sku1:30, sku2:15, sku3:12, sku4:50, sku5:20, sku6:7, sku7:18, sku8:40, sku9:45, sku10:10, sku11:6, sku12:3, sku13:10, sku14:8, sku15:22 },
  };
  Object.entries(stockLevels).forEach(([outletId, skuQtys]) => {
    Object.entries(skuQtys).forEach(([skuId, qty]) => {
      inventory.push({
        id: genId(),
        outletId,
        skuId,
        qty,
        lowStockThreshold: [6, 7, 8, 12, 5].includes(qty) ? qty + 5 : 15,
      });
    });
  });
  // Fix thresholds for low-stock showcasing
  inventory.forEach(i => {
    if (i.outletId === 'out2' && i.skuId === 'sku6') i.lowStockThreshold = 15;
    if (i.outletId === 'out2' && i.skuId === 'sku12') i.lowStockThreshold = 15;
    if (i.outletId === 'out4' && i.skuId === 'sku6') i.lowStockThreshold = 15;
    if (i.outletId === 'out4' && i.skuId === 'sku12') i.lowStockThreshold = 20;
  });
  setAll(KEYS.inventory, inventory);

  // Seed synthetic sales — last 30 days
  const sales = [];
  const stockLogs = [];
  const payModes = ['Cash', 'UPI', 'Card', 'Credit'];
  const customers = [
    { name: 'Bikash Gogoi', phone: '9435123456' },
    { name: 'Sunita Devi', phone: '8876001234' },
    { name: 'Manish Chetry', phone: '7896543210' },
    { name: '', phone: '' },
    { name: 'Rina Baruah', phone: '9954123456' },
    { name: '', phone: '' },
    { name: 'Rakesh Jha', phone: '9101234567' },
  ];

  const now = new Date();
  const outletUsers = { out1: 'u2', out2: 'u3', out3: 'u4', out4: 'u5' };

  for (let day = 29; day >= 0; day--) {
    const d = new Date(now);
    d.setDate(d.getDate() - day);
    const dateStr = d.toISOString().slice(0, 10);

    ['out1', 'out2', 'out3', 'out4'].forEach(outletId => {
      const numSales = outletId === 'out1' ? 4 : outletId === 'out2' ? 3 : 2;
      for (let s = 0; s < numSales; s++) {
        const sku = skus[Math.floor(Math.random() * skus.length)];
        const qty = Math.floor(Math.random() * 8) + 1;
        const rateMap = { 'boxes': Math.floor(Math.random() * 800) + 400, 'sq.ft': Math.floor(Math.random() * 120) + 60 };
        const rate = rateMap[sku.unit];
        const discount = [0, 0, 0, 50, 100, 200][Math.floor(Math.random() * 6)];
        const gross = qty * rate;
        const total = Math.max(0, gross - discount);
        const customer = customers[Math.floor(Math.random() * customers.length)];
        const payMode = payModes[Math.floor(Math.random() * payModes.length)];
        const saleId = genId();

        sales.push({
          id: saleId,
          outletId,
          userId: outletUsers[outletId],
          date: dateStr + 'T' + String(9 + s).padStart(2, '0') + ':' + String(Math.floor(Math.random() * 59)).padStart(2, '0') + ':00.000Z',
          items: [{ skuId: sku.id, skuName: sku.name, category: sku.category, brand: sku.brand, size: sku.size, unit: sku.unit, qty, rate, discount: 0 }],
          customerName: customer.name,
          customerPhone: customer.phone,
          paymentMode: payMode,
          grossAmount: gross,
          discount,
          totalAmount: total,
          createdAt: new Date(dateStr).toISOString(),
        });

        stockLogs.push({
          id: genId(),
          type: 'deduct',
          outletId,
          skuId: sku.id,
          qty,
          date: dateStr,
          userId: outletUsers[outletId],
          note: `Sale #${saleId}`,
          createdAt: new Date(dateStr).toISOString(),
        });
      }
    });
  }

  // Add some "add stock" logs
  ['out1', 'out2', 'out3', 'out4'].forEach(outletId => {
    skus.slice(0, 5).forEach(sku => {
      stockLogs.push({
        id: genId(),
        type: 'add',
        outletId,
        skuId: sku.id,
        qty: Math.floor(Math.random() * 50) + 20,
        date: new Date(now.getTime() - 15 * 86400000).toISOString().slice(0, 10),
        userId: 'u6',
        note: 'Initial stock entry',
        createdAt: new Date(now.getTime() - 15 * 86400000).toISOString(),
      });
    });
  });

  // One transfer log
  stockLogs.push({
    id: genId(),
    type: 'transfer',
    outletId: 'out1',
    toOutletId: 'out2',
    skuId: 'sku1',
    qty: 20,
    date: new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10),
    userId: 'u6',
    note: 'Transfer to Dispur',
    createdAt: new Date(now.getTime() - 7 * 86400000).toISOString(),
  });

  setAll(KEYS.sales, sales);
  setAll(KEYS.stockLogs, stockLogs);

  localStorage.setItem(KEYS.initialized, DB_VERSION);
  console.log('[KamrupTiles] DB initialized with seed data.');
}

// Utility
export function formatCurrency(n) {
  return '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
export function today() {
  return new Date().toISOString().slice(0, 10);
}
export function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}
