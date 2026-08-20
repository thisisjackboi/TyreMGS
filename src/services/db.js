// src/services/db.js — Simplified Central State for Kamrup Tyres (2 Roles: Outlet Staff & Head Office Owner)

const DB_KEY = 'KAMRUP_TYRES_DATA_V2';

export const TYRE_CATEGORIES = [
  { id: 'car', label: 'Passenger Car', icon: '🚗' },
  { id: 'suv', label: 'SUV & 4x4', icon: '🚙' },
  { id: 'two_wheeler', label: '2-Wheeler (Bike/Scooter)', icon: '🏍️' },
  { id: 'commercial', label: 'Truck & Commercial', icon: '🚚' },
  { id: 'tractor', label: 'Tractor & Agri', icon: '🚜' }
];

export const TYRE_BRANDS = [
  'MRF',
  'Apollo',
  'CEAT',
  'Bridgestone',
  'Michelin',
  'Goodyear',
  'JK Tyre'
];

export const INITIAL_SKUS = [
  {
    id: 'tyre_1',
    name: 'MRF ZLX Comfort Radial',
    category: 'Passenger Car',
    brand: 'MRF',
    size: '185/65 R15',
    type: 'Tubeless',
    warranty: '5 Years',
    mrp: 5450,
    rate: 4650,
    image: '/images/tyre_car_radial.jpg'
  },
  {
    id: 'tyre_2',
    name: 'Apollo Apterra AT2 4x4',
    category: 'SUV & 4x4',
    brand: 'Apollo',
    size: '265/65 R17',
    type: 'Tubeless',
    warranty: '5 Years',
    mrp: 11800,
    rate: 9950,
    image: '/images/tyre_suv_allterrain.jpg'
  },
  {
    id: 'tyre_3',
    name: 'Bridgestone Turanza T005',
    category: 'Passenger Car',
    brand: 'Bridgestone',
    size: '205/55 R16',
    type: 'Tubeless',
    warranty: '5 Years',
    mrp: 7890,
    rate: 6850,
    image: '/images/tyre_car_radial.jpg'
  },
  {
    id: 'tyre_4',
    name: 'CEAT SecuraDrive Radial',
    category: 'Passenger Car',
    brand: 'CEAT',
    size: '165/80 R14',
    type: 'Tubeless',
    warranty: '5 Years',
    mrp: 3850,
    rate: 3250,
    image: '/images/tyre_car_radial.jpg'
  },
  {
    id: 'tyre_5',
    name: 'Michelin Primacy 4 ST',
    category: 'SUV & 4x4',
    brand: 'Michelin',
    size: '215/60 R16',
    type: 'Tubeless',
    warranty: '5 Years',
    mrp: 9600,
    rate: 8400,
    image: '/images/tyre_car_radial.jpg'
  },
  {
    id: 'tyre_6',
    name: 'MRF Nylogrip Zapper',
    category: '2-Wheeler (Bike/Scooter)',
    brand: 'MRF',
    size: '90/90-17 Bike',
    type: 'Tubeless',
    warranty: '6 Years',
    mrp: 2250,
    rate: 1850,
    image: '/images/tyre_car_radial.jpg'
  },
  {
    id: 'tyre_7',
    name: 'CEAT Gripp X3 Scooter',
    category: '2-Wheeler (Bike/Scooter)',
    brand: 'CEAT',
    size: '90/100-10 Scooter',
    type: 'Tubeless',
    warranty: '5 Years',
    mrp: 1680,
    rate: 1390,
    image: '/images/tyre_car_radial.jpg'
  },
  {
    id: 'tyre_8',
    name: 'Apollo EnduRace All-Steel',
    category: 'Truck & Commercial',
    brand: 'Apollo',
    size: '295/80 R22.5',
    type: 'Radial',
    warranty: '3 Years',
    mrp: 26500,
    rate: 22800,
    image: '/images/tyre_suv_allterrain.jpg'
  },
  {
    id: 'tyre_9',
    name: 'MRF Shakti Life Farm Lug',
    category: 'Tractor & Agri',
    brand: 'MRF',
    size: '13.6-28 Rear',
    type: 'Tube Type',
    warranty: '7 Years',
    mrp: 24500,
    rate: 21200,
    image: '/images/tyre_suv_allterrain.jpg'
  },
  {
    id: 'tyre_10',
    name: 'JK Tyre Ranger H/T SUV',
    category: 'SUV & 4x4',
    brand: 'JK Tyre',
    size: '235/65 R17',
    type: 'Tubeless',
    warranty: '5 Years',
    mrp: 7900,
    rate: 6700,
    image: '/images/tyre_suv_allterrain.jpg'
  }
];

export const INITIAL_OUTLETS = [
  {
    id: 'out_1',
    code: 'KTR-GHY-01',
    name: 'Guwahati Flagship Tyre Hub',
    city: 'Guwahati',
    address: 'GS Road, Guwahati, Assam 781005',
    phone: '+91 94350 77112',
    gstin: '18AAECK4491D1Z8',
    manager: 'Rahul Das'
  },
  {
    id: 'out_2',
    code: 'KTR-DSP-02',
    name: 'Dispur Express Fitting Station',
    city: 'Dispur',
    address: 'Capital Complex Road, Dispur 781006',
    phone: '+91 94351 88223',
    gstin: '18AAECK4491D1Z8',
    manager: 'Priya Borah'
  },
  {
    id: 'out_3',
    code: 'KTR-JRT-03',
    name: 'Jorhat Commercial Truck Depot',
    city: 'Jorhat',
    address: 'AT Road, Bypass Junction, Jorhat 785001',
    phone: '+91 94352 99334',
    gstin: '18AAECK4491D1Z8',
    manager: 'Amit Saikia'
  },
  {
    id: 'out_4',
    code: 'KTR-SLC-04',
    name: 'Silchar Highway Tyre Hub',
    city: 'Silchar',
    address: 'Rangirkhari Main Road, Silchar 788005',
    phone: '+91 94353 11445',
    gstin: '18AAECK4491D1Z8',
    manager: 'Neha Sharma'
  }
];

// Simplified to 2 primary roles: Head Office / Manager (Owner + Central Inventory + CA) and Outlet Cashier
export const INITIAL_USERS = [
  {
    id: 'u_owner',
    name: 'Kamal Barua (Head Office / Owner)',
    email: 'admin@kamrup.com',
    password: 'admin',
    role: 'owner',
    outletIds: [],
    avatar: 'KB',
    roleBadge: 'Head Office (Owner / CA / Inventory)'
  },
  {
    id: 'u_out1',
    name: 'Rahul Das (Guwahati Hub)',
    email: 'outlet1@kamrup.com',
    password: 'staff',
    role: 'outlet',
    outletIds: ['out_1'],
    avatar: 'RD',
    roleBadge: 'Outlet Cashier'
  },
  {
    id: 'u_out2',
    name: 'Priya Borah (Dispur Hub)',
    email: 'outlet2@kamrup.com',
    password: 'staff',
    role: 'outlet',
    outletIds: ['out_2'],
    avatar: 'PB',
    roleBadge: 'Outlet Cashier'
  }
];

const generateInitialInventory = () => {
  const inventory = [];
  const stockSeed = {
    out_1: { tyre_1: 45, tyre_2: 24, tyre_3: 32, tyre_4: 60, tyre_5: 18, tyre_6: 50, tyre_7: 75, tyre_8: 14, tyre_9: 8,  tyre_10: 20 },
    out_2: { tyre_1: 28, tyre_2: 12, tyre_3: 16, tyre_4: 35, tyre_5: 8,  tyre_6: 40, tyre_7: 55, tyre_8: 4,  tyre_9: 2,  tyre_10: 9 },
    out_3: { tyre_1: 30, tyre_2: 40, tyre_3: 15, tyre_4: 25, tyre_5: 12, tyre_6: 20, tyre_7: 30, tyre_8: 65, tyre_9: 45, tyre_10: 28 },
    out_4: { tyre_1: 18, tyre_2: 10, tyre_3: 8,  tyre_4: 22, tyre_5: 6,  tyre_6: 25, tyre_7: 35, tyre_8: 12, tyre_9: 6,  tyre_10: 8 }
  };

  Object.entries(stockSeed).forEach(([outId, skus]) => {
    Object.entries(skus).forEach(([skuId, qty]) => {
      inventory.push({
        id: `inv_${outId}_${skuId}`,
        outletId: outId,
        skuId: skuId,
        quantity: qty,
        minThreshold: 10,
        lastUpdated: new Date().toISOString()
      });
    });
  });
  return inventory;
};

const generateInitialSales = () => {
  const sales = [];
  const payModes = ['UPI / PhonePe', 'Bank Card', 'Cash Counter', 'Fleet Credit'];
  const customers = [
    { name: 'ASTC Fleet Express', phone: '9864011223', vehicleNo: 'AS-01-GB-4412' },
    { name: 'Dr. Debojit Hazarika', phone: '9435012345', vehicleNo: 'AS-01-EA-9988' },
    { name: 'Pragjyotish Logistics', phone: '9864123456', vehicleNo: 'AS-03-BC-5544' },
    { name: 'Rupjyoti Cabs', phone: '9435567890', vehicleNo: 'AS-01-FF-1122' },
    { name: 'Kalyan Baruah', phone: '9101234567', vehicleNo: 'AS-01-EH-7733' },
    { name: 'Retail Motorist', phone: '9864455667', vehicleNo: 'AS-02-D-8822' }
  ];

  const now = new Date();
  let saleCounter = 2001;

  for (let i = 28; i >= 0; i--) {
    const saleDate = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dateStr = saleDate.toISOString().slice(0, 10);

    INITIAL_OUTLETS.forEach(outlet => {
      const count = outlet.id === 'out_1' ? (i % 2 === 0 ? 3 : 2) : 1;
      for (let s = 0; s < count; s++) {
        saleCounter++;
        const sku1 = INITIAL_SKUS[(saleCounter + s) % INITIAL_SKUS.length];
        const qty1 = (sku1.category.includes('2-Wheeler')) ? 1 : ([2, 4][Math.floor(Math.random() * 2)]);
        const rate1 = sku1.rate;
        const lineTotal1 = qty1 * rate1;

        const items = [{
          skuId: sku1.id,
          skuName: `${sku1.brand} ${sku1.name}`,
          category: sku1.category,
          brand: sku1.brand,
          size: sku1.size,
          type: sku1.type,
          warranty: sku1.warranty,
          image: sku1.image,
          quantity: qty1,
          rate: rate1,
          lineTotal: lineTotal1
        }];

        const subtotal = items.reduce((acc, it) => acc + it.lineTotal, 0);
        const taxableAmount = subtotal;
        const gstAmount = Math.round(taxableAmount * 0.28); // 28% Tyre GST
        const grandTotal = taxableAmount + gstAmount;

        const cust = customers[saleCounter % customers.length];
        const pay = payModes[(saleCounter + s) % payModes.length];

        sales.push({
          id: `TYR-${outlet.code.split('-')[1]}-${String(saleCounter).slice(-4)}`,
          invoiceNo: `KTR/${new Date().getFullYear()}/${String(saleCounter).padStart(5, '0')}`,
          outletId: outlet.id,
          outletName: outlet.name,
          outletCity: outlet.city,
          outletGstin: outlet.gstin,
          createdAt: `${dateStr}T${String(10 + (s * 3)).padStart(2, '0')}:${String(15 + s * 12).padStart(2, '0')}:00.000Z`,
          date: dateStr,
          customerName: cust.name,
          customerPhone: cust.phone,
          vehicleNo: cust.vehicleNo,
          paymentMode: pay,
          items: items,
          subtotal: subtotal,
          taxableAmount: taxableAmount,
          cgst: gstAmount / 2,
          sgst: gstAmount / 2,
          gstAmount: gstAmount,
          grandTotal: grandTotal,
          status: 'PAID',
          cashier: outlet.manager
        });
      }
    });
  }

  return sales;
};

const generateInitialTransfers = () => {
  return [
    {
      id: 'TR-101',
      date: new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10),
      fromOutletId: 'out_1',
      fromOutletName: 'Guwahati Flagship Tyre Hub',
      toOutletId: 'out_2',
      toOutletName: 'Dispur Express Fitting Station',
      skuName: 'MRF ZLX (185/65 R15)',
      quantity: 12,
      note: 'Stock replenishment'
    },
    {
      id: 'TR-102',
      date: new Date(Date.now() - 4 * 86400000).toISOString().slice(0, 10),
      fromOutletId: 'out_3',
      fromOutletName: 'Jorhat Truck Depot',
      toOutletId: 'out_4',
      toOutletName: 'Silchar Highway Hub',
      skuName: 'Apollo EnduRace (295/80 R22.5)',
      quantity: 16,
      note: 'Highway truck stock balance'
    }
  ];
};

class SimpleKamrupTyresDB {
  constructor() {
    this.init();
  }

  init() {
    const raw = localStorage.getItem(DB_KEY);
    if (!raw) {
      this.resetToDefaults();
    }
  }

  resetToDefaults() {
    const freshData = {
      version: '2.0.0',
      skus: INITIAL_SKUS,
      outlets: INITIAL_OUTLETS,
      users: INITIAL_USERS,
      inventory: generateInitialInventory(),
      sales: generateInitialSales(),
      transfers: generateInitialTransfers()
    };
    localStorage.setItem(DB_KEY, JSON.stringify(freshData));
  }

  getData() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (!raw) {
        this.resetToDefaults();
        return JSON.parse(localStorage.getItem(DB_KEY));
      }
      return JSON.parse(raw);
    } catch (e) {
      this.resetToDefaults();
      return JSON.parse(localStorage.getItem(DB_KEY));
    }
  }

  saveData(data) {
    localStorage.setItem(DB_KEY, JSON.stringify(data));
  }

  authenticate(email, password) {
    const data = this.getData();
    const user = data.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (user && user.password === password) return user;
    return null;
  }

  getOutlets() { return this.getData().outlets || []; }
  getOutlet(id) { return this.getOutlets().find(o => o.id === id); }
  getSkus() { return this.getData().skus || []; }
  getUsers() { return this.getData().users || []; }
  getSales() { return this.getData().sales || []; }
  getTransfers() { return this.getData().transfers || []; }
  getInventory() { return this.getData().inventory || []; }

  getOutletInventory(outletId) {
    const data = this.getData();
    const skus = data.skus;
    const invRecords = data.inventory.filter(i => i.outletId === outletId);
    
    return skus.map(sku => {
      const record = invRecords.find(i => i.skuId === sku.id) || {
        id: `inv_${outletId}_${sku.id}`,
        outletId,
        skuId: sku.id,
        quantity: 0,
        minThreshold: 10
      };
      return {
        ...sku,
        ...record,
        skuId: sku.id,
        isLowStock: record.quantity <= (record.minThreshold || 10)
      };
    });
  }

  // Create Sale & Deduct Stock
  createSale(saleData) {
    const data = this.getData();
    const newSale = {
      id: `TYR-${Date.now().toString().slice(-6)}`,
      invoiceNo: `KTR/${new Date().getFullYear()}/${String(data.sales.length + 2001).padStart(5, '0')}`,
      createdAt: new Date().toISOString(),
      date: new Date().toISOString().slice(0, 10),
      status: 'PAID',
      ...saleData
    };

    // Deduct stock in real-time
    newSale.items.forEach(item => {
      const invRecord = data.inventory.find(i => i.outletId === newSale.outletId && i.skuId === item.skuId);
      if (invRecord) {
        invRecord.quantity = Math.max(0, invRecord.quantity - Number(item.quantity));
        invRecord.lastUpdated = new Date().toISOString();
      }
    });

    data.sales.unshift(newSale);
    this.saveData(data);
    return newSale;
  }

  // Add Stock directly to Outlet
  addStock(outletId, skuId, quantity, note = 'Factory Consignment') {
    const data = this.getData();
    let invRecord = data.inventory.find(i => i.outletId === outletId && i.skuId === skuId);
    if (invRecord) {
      invRecord.quantity += Number(quantity);
      invRecord.lastUpdated = new Date().toISOString();
    } else {
      invRecord = {
        id: `inv_${outletId}_${skuId}`,
        outletId,
        skuId,
        quantity: Number(quantity),
        minThreshold: 10,
        lastUpdated: new Date().toISOString()
      };
      data.inventory.push(invRecord);
    }
    this.saveData(data);
    return invRecord;
  }

  // Transfer Stock between Outlets
  transferStock({ fromOutletId, toOutletId, skuId, quantity, note }) {
    const data = this.getData();
    const fromInv = data.inventory.find(i => i.outletId === fromOutletId && i.skuId === skuId);
    if (!fromInv || fromInv.quantity < quantity) {
      throw new Error(`Insufficient stock at source outlet. Available: ${fromInv ? fromInv.quantity : 0}`);
    }

    fromInv.quantity -= Number(quantity);
    fromInv.lastUpdated = new Date().toISOString();

    let toInv = data.inventory.find(i => i.outletId === toOutletId && i.skuId === skuId);
    if (toInv) {
      toInv.quantity += Number(quantity);
      toInv.lastUpdated = new Date().toISOString();
    } else {
      data.inventory.push({
        id: `inv_${toOutletId}_${skuId}`,
        outletId: toOutletId,
        skuId,
        quantity: Number(quantity),
        minThreshold: 10,
        lastUpdated: new Date().toISOString()
      });
    }

    const sku = data.skus.find(s => s.id === skuId);
    const fromOut = data.outlets.find(o => o.id === fromOutletId);
    const toOut = data.outlets.find(o => o.id === toOutletId);

    data.transfers.unshift({
      id: `TR-${Date.now().toString().slice(-4)}`,
      date: new Date().toISOString().slice(0, 10),
      fromOutletId,
      fromOutletName: fromOut ? fromOut.name : fromOutletId,
      toOutletId,
      toOutletName: toOut ? toOut.name : toOutletId,
      skuName: sku ? `${sku.brand} ${sku.name} (${sku.size})` : skuId,
      quantity: Number(quantity),
      note: note || 'Inter-outlet stock balance'
    });

    this.saveData(data);
  }
}

export const db = new SimpleKamrupTyresDB();

export const formatINR = (val) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(val || 0);
};

export const formatDate = (dateStr) => {
  if (!dateStr) return '';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
};
