import {
  DB_VERSION,
  DEFAULT_SETTINGS,
  PAYMENT_METHODS,
  RECEIPT_PREFIX,
  SERVICE_OPTIONS,
} from '../lib/constants';
import { addDays, pad, startOfDay, toDateKey } from '../lib/format';

/**
 * Data contoh dibuat relatif terhadap tanggal hari ini, sehingga dashboard,
 * grafik, papan status, dan peringatan stok langsung terlihat hidup saat
 * aplikasi pertama kali dibuka atau database masih kosong.
 */
export function createSeedDatabase() {
  const now = new Date();
  const today = startOfDay(now);

  const dateAt = (daysAgo, hour = 9, minute = 0) => {
    const date = addDays(today, -daysAgo);
    date.setHours(hour, minute, 0, 0);
    return date;
  };
  const isoAt = (daysAgo, hour = 9, minute = 0) => dateAt(daysAgo, hour, minute).toISOString();
  const estimateKey = (offsetDays) => toDateKey(addDays(today, offsetDays));

  /* ----------------------------- Order contoh ----------------------------- */
  const rawOrders = [
    {
      d: 24, h: 9, m: 10, name: 'Budi Santoso', wa: '081298765432',
      brand: 'Adidas', color: 'Samba', size: '41', material: 'Suede',
      condition: 'Bagian depan kotor, sol mulai menguning',
      type: 'Deep Clean', price: 60000, status: 'selesai', payStatus: 'lunas', est: -21,
      payments: [{ amount: 60000, method: 'Tunai', label: 'Pelunasan' }],
    },
    {
      d: 18, h: 10, m: 0, name: 'Siti Rahmawati', wa: '085712345678',
      brand: 'New Balance', color: '574 Grey', size: '38', material: 'Mesh',
      condition: 'Kotor di jahitan dan tali',
      type: 'Fast Clean', price: 35000, status: 'selesai', payStatus: 'lunas', est: -17,
      payments: [{ amount: 35000, method: 'QRIS', label: 'Pelunasan' }],
    },
    {
      d: 8, h: 10, m: 0, name: 'Rizky Pratama', wa: '081234567890',
      brand: 'Nike', color: 'Dunk Low Grey/White', size: '42', material: 'Kulit',
      condition: 'Ada lecet di tumit kanan, sol kotor',
      type: 'Repaint', price: 150000, status: 'selesai', payStatus: 'lunas', est: -3,
      payments: [
        { amount: 75000, method: 'QRIS', label: 'DP', d: 8, h: 10, m: 0 },
        { amount: 75000, method: 'Tunai', label: 'Pelunasan', d: 3, h: 16, m: 30 },
      ],
    },
    {
      d: 3, h: 14, m: 30, name: 'Nadia Putri', wa: '081955566677',
      brand: 'Adidas', color: 'Forum Low White', size: '39', material: 'Kulit',
      condition: 'Bagian tumit lecet cat, upper masih bersih',
      type: 'Repaint', price: 150000, status: 'siap', payStatus: 'dp', est: 0,
      payments: [{ amount: 75000, method: 'Transfer', label: 'DP' }],
    },
    {
      d: 2, h: 9, m: 10, name: 'Raka Mahendra', wa: '081377788899',
      brand: 'Asics', color: 'Gel-Kayano Blue/Silver', size: '44', material: 'Mesh',
      condition: 'Sol kotor, ada noda di upper',
      type: 'Deep Clean', price: 60000, status: 'kering', payStatus: 'lunas', est: 1,
      payments: [{ amount: 60000, method: 'Tunai', label: 'Pelunasan' }],
    },
    {
      d: 1, h: 10, m: 0, name: 'Dewi Lestari', wa: '081387654321',
      brand: 'Vans', color: 'Era Navy', size: '37', material: 'Kanvas',
      condition: 'Noda kopi di bagian depan',
      type: 'Deep Clean', price: 60000, status: 'proses', payStatus: 'dp', est: 2,
      payments: [{ amount: 20000, method: 'QRIS', label: 'DP' }],
    },
    {
      d: 1, h: 15, m: 0, name: 'Bagas Saputra', wa: '085299988877',
      brand: 'Nike', color: 'Air Force 1 Triple White', size: '43', material: 'Kulit',
      condition: 'Sol kuning, upper ada noda',
      type: 'Unyellowing', price: 80000, status: 'antre', payStatus: 'belum', est: 4,
      payments: [],
    },
    {
      d: 0, h: 8, m: 30, name: 'Rizky Pratama', wa: '081234567890',
      brand: 'Jordan', color: '1 Mid Chicago', size: '42', material: 'Kulit',
      condition: 'Lecet di sisi kiri, ingin dirapikan',
      type: 'Deep Clean', price: 60000, status: 'antre', payStatus: 'lunas', est: 2,
      payments: [{ amount: 60000, method: 'QRIS', label: 'Pelunasan' }],
    },
    {
      d: 0, h: 10, m: 45, name: 'Fajar Nugroho', wa: '089612345678',
      brand: 'Adidas', color: 'NMD White', size: '43', material: 'Mesh',
      condition: 'Upper kotor, tali kotor',
      type: 'Fast Clean', price: 35000, status: 'antre', payStatus: 'belum', est: 1,
      payments: [],
    },
  ];

  const receiptCounter = {};
  const orders = rawOrders.map((raw, index) => {
    const orderId = `ord-${pad(index + 1, 3)}`;
    const createdAt = isoAt(raw.d, raw.h, raw.m);
    const dateKey = toDateKey(createdAt).replace(/-/g, '');
    receiptCounter[dateKey] = (receiptCounter[dateKey] || 0) + 1;
    const receiptNo = `${RECEIPT_PREFIX}-${dateKey}-${pad(receiptCounter[dateKey], 3)}`;
    const fallbackMethod = PAYMENT_METHODS[index % PAYMENT_METHODS.length];
    const serviceDefaults = SERVICE_OPTIONS.find((service) => service.type === raw.type) || SERVICE_OPTIONS[0];

    const payments = (raw.payments || []).map((payment, paymentIndex) => ({
      id: `pay-${pad(index + 1, 3)}-${paymentIndex + 1}`,
      date: isoAt(
        payment.d === undefined ? raw.d : payment.d,
        payment.h === undefined ? raw.h : payment.h,
        payment.m === undefined ? raw.m : payment.m,
      ),
      amount: payment.amount,
      method: payment.method || fallbackMethod,
      label: payment.label || 'Pelunasan',
    }));

    return {
      id: orderId,
      receiptNo,
      createdAt,
      customerName: raw.name,
      whatsapp: raw.wa,
      shoe: {
        brand: raw.brand,
        color: raw.color,
        size: raw.size,
        material: raw.material,
        condition: raw.condition,
      },
      serviceType: raw.type,
      serviceName: raw.serviceName || (raw.type === 'Kustom' ? '' : serviceDefaults.type),
      price: raw.price,
      estimatedDone: estimateKey(raw.est),
      status: raw.status,
      statusSince: createdAt,
      paymentStatus: raw.payStatus,
      payments,
    };
  });

  /* ------------------------ Pemasukan manual contoh ----------------------- */
  const manualIncomes = [
    {
      id: 'inc-001',
      date: estimateKey(-1),
      category: 'Penjualan Produk',
      description: 'Penjualan shoe spray & sikat pembersih',
      amount: 35000,
      method: 'QRIS',
    },
  ];

  /* -------------------------- Pengeluaran contoh -------------------------- */
  const rawExpenses = [
    { d: 0, h: 8, m: 15, category: 'Parfum & Packing', description: 'Beli parfum sepatu aroma lavender 2 botol', amount: 45000, method: 'Tunai' },
    { d: 1, h: 16, m: 20, category: 'Listrik & Air', description: 'Token listrik & isi ulang air', amount: 45000, method: 'Tunai' },
    { d: 2, h: 17, m: 0, category: 'Gaji', description: 'Gaji mingguan karyawan', amount: 600000, method: 'Transfer' },
    { d: 5, h: 9, m: 30, category: 'Parfum & Packing', description: 'Plastik packing & label nota', amount: 65000, method: 'QRIS' },
    { d: 20, h: 9, m: 0, category: 'Sewa', description: 'Sewa kios bulanan', amount: 1500000, method: 'Transfer' },
  ];

  const expenses = rawExpenses
    .map((expense, index) => ({
      id: `exp-${pad(index + 1, 3)}`,
      date: estimateKey(-expense.d),
      category: expense.category,
      description: expense.description,
      amount: expense.amount,
      method: expense.method,
      createdAt: isoAt(expense.d, expense.h, expense.m),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  /* ----------------------------- Stok contoh ------------------------------ */
  const stockItems = [
    { id: 'item-001', name: 'Shoe Cleaner Premium', category: 'Cleaner & Sabun', stock: 3, unit: 'botol', minStock: 5 },
    { id: 'item-002', name: 'Sikat Lembut Sepatu', category: 'Sikat', stock: 12, unit: 'pcs', minStock: 4 },
    { id: 'item-003', name: 'Lap Microfiber', category: 'Lap & Kain', stock: 18, unit: 'pcs', minStock: 10 },
    { id: 'item-004', name: 'Parfum Sepatu Lavender', category: 'Parfum', stock: 2, unit: 'botol', minStock: 4 },
    { id: 'item-005', name: 'Silica Gel', category: 'Packing', stock: 45, unit: 'pack', minStock: 20 },
    { id: 'item-006', name: 'Shoe Deodorizer Spray', category: 'Parfum', stock: 0, unit: 'botol', minStock: 3 },
  ];

  const rawHistory = [
    { itemId: 'item-001', d: 6, h: 14, m: 0, type: 'out', qty: 1, note: 'Pemakaian order harian', stockAfter: 4 },
    { itemId: 'item-001', d: 2, h: 11, m: 0, type: 'out', qty: 1, note: 'Pemakaian Deep Clean', stockAfter: 3 },
    { itemId: 'item-002', d: 9, h: 9, m: 0, type: 'in', qty: 5, note: 'Restock dari supplier', stockAfter: 12 },
    { itemId: 'item-004', d: 4, h: 10, m: 0, type: 'out', qty: 1, note: 'Pemakaian finishing parfum', stockAfter: 3 },
    { itemId: 'item-004', d: 1, h: 16, m: 0, type: 'out', qty: 1, note: 'Pemakaian finishing parfum', stockAfter: 2 },
    { itemId: 'item-005', d: 3, h: 9, m: 0, type: 'in', qty: 25, note: 'Restock silica gel', stockAfter: 45 },
    { itemId: 'item-006', d: 10, h: 17, m: 0, type: 'out', qty: 1, note: 'Pemakaian terakhir', stockAfter: 0 },
  ];

  const stockHistory = rawHistory
    .map((entry, index) => {
      const item = stockItems.find((stockItem) => stockItem.id === entry.itemId);
      return {
        id: `hist-${pad(index + 1, 3)}`,
        itemId: entry.itemId,
        itemName: item?.name || 'Bahan',
        unit: item?.unit || 'pcs',
        type: entry.type,
        qty: entry.qty,
        note: entry.note,
        date: isoAt(entry.d, entry.h, entry.m),
        stockAfter: entry.stockAfter,
      };
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  return {
    version: DB_VERSION,
    settings: {
      ...DEFAULT_SETTINGS,
      waTemplates: { ...DEFAULT_SETTINGS.waTemplates },
    },
    orders,
    manualIncomes,
    expenses,
    stockItems,
    stockHistory,
  };
}
