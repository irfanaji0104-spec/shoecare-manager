import {
  DEFAULT_WA_TEMPLATES,
  EXPENSE_CATEGORIES,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  SERVICE_OPTIONS,
} from './constants';
import {
  MONTHS,
  MONTHS_SHORT,
  addDays,
  dateFromKey,
  formatDateLong,
  formatDateShort,
  formatDateTime,
  formatRupiah,
  formatShoe,
  isDateInRange,
  normalizePhone,
  pad,
  toDateKey,
  waLink,
} from './format';

/* -------------------------------------------------------------------------- */
/* Order helpers                                                              */
/* -------------------------------------------------------------------------- */

export function getPaidAmount(order) {
  const total = (order?.payments || []).reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
  return Math.max(0, total);
}

export function getRemainingAmount(order) {
  return Math.max(0, (Number(order?.price) || 0) - getPaidAmount(order));
}

export function getServiceLabel(order) {
  if (!order) return '-';
  return order.serviceType === 'Kustom' ? order.serviceName || 'Layanan Kustom' : order.serviceType;
}

export function getNextStatus(status) {
  const flow = ['antre', 'proses', 'kering', 'siap', 'selesai'];
  const index = flow.indexOf(status);
  return index >= 0 && index < flow.length - 1 ? flow[index + 1] : null;
}

export function getStatusLabel(status) {
  return ORDER_STATUS_META[status]?.label || status || '-';
}

export function getPaymentStatusLabel(status) {
  return PAYMENT_STATUS_META[status]?.label || status || '-';
}

export function isOrderOverdue(order) {
  return Boolean(order) && order.status !== 'selesai' && order.estimatedDone < toDateKey(new Date());
}

export function getServiceDefaults(serviceType) {
  return SERVICE_OPTIONS.find((service) => service.type === serviceType) || SERVICE_OPTIONS[0];
}

/** Ringkasan semua order per status, termasuk yang sudah selesai. */
export function countOrdersByStatus(orders) {
  return (orders || []).reduce((counts, order) => {
    counts[order.status] = (counts[order.status] || 0) + 1;
    return counts;
  }, {});
}

/* -------------------------------------------------------------------------- */
/* Keuangan                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Buku kas pemasukan: pembayaran order (otomatis) + pemasukan manual.
 * Setiap item berbentuk { id, date, sortAt, category, description, method, amount, source, meta }.
 */
export function buildIncomeEntries(orders, manualIncomes) {
  const entries = [];

  (orders || []).forEach((order) => {
    (order.payments || []).forEach((payment) => {
      const isAdjustment = Number(payment.amount) < 0;
      let category = payment.label || 'Pembayaran Order';
      if (payment.label === 'DP') category = 'DP Order';
      else if (payment.label === 'Pelunasan') category = 'Pelunasan Order';
      else if (isAdjustment) category = 'Koreksi Pembayaran';
      entries.push({
        id: `pay-${order.id}-${payment.id}`,
        date: toDateKey(payment.date),
        sortAt: payment.date,
        category,
        description: `${order.customerName} · ${formatShoe(order)}`,
        method: payment.method || 'Tunai',
        amount: Number(payment.amount) || 0,
        source: 'order',
        orderId: order.id,
        receiptNo: order.receiptNo,
        paymentId: payment.id,
        isAdjustment,
      });
    });
  });

  (manualIncomes || []).forEach((income) => {
    entries.push({
      id: income.id,
      date: income.date,
      sortAt: `${income.date}T12:00:00`,
      category: income.category || 'Lainnya',
      description: income.description || 'Pemasukan lain-lain',
      method: income.method || 'Tunai',
      amount: Number(income.amount) || 0,
      source: 'manual',
      manualId: income.id,
    });
  });

  return entries.sort((a, b) => (a.date === b.date ? String(b.sortAt).localeCompare(String(a.sortAt)) : b.date.localeCompare(a.date)));
}

export function buildExpenseEntries(expenses) {
  return [...(expenses || [])]
    .map((expense) => ({
      ...expense,
      amount: Number(expense.amount) || 0,
      sortAt: `${expense.date}T12:00:00`,
    }))
    .sort((a, b) => (a.date === b.date ? String(b.id).localeCompare(String(a.id)) : b.date.localeCompare(a.date)));
}

/**
 * Rekap arus kas untuk rentang tanggal.
 * Mengembalikan pemasukan, pengeluaran, total, laba bersih, dan bucket grafik.
 */
export function buildCashflow(orders, manualIncomes, expenses, startKey, endKey) {
  const incomeEntries = buildIncomeEntries(orders, manualIncomes)
    .filter((entry) => isDateInRange(entry.date, startKey, endKey))
    .map((entry) => ({ ...entry, type: 'income' }));
  const expenseEntries = buildExpenseEntries(expenses)
    .filter((entry) => isDateInRange(entry.date, startKey, endKey))
    .map((entry) => ({ ...entry, type: 'expense' }));

  const totalIncome = incomeEntries.reduce((sum, entry) => sum + entry.amount, 0);
  const totalExpense = expenseEntries.reduce((sum, entry) => sum + entry.amount, 0);

  return {
    incomeEntries,
    expenseEntries,
    totalIncome,
    totalExpense,
    net: totalIncome - totalExpense,
    buckets: buildCashflowBuckets([...incomeEntries, ...expenseEntries], startKey, endKey),
  };
}

/** Bucket harian untuk rentang <= 45 hari, bulanan untuk rentang lebih panjang. */
export function buildCashflowBuckets(entries, startKey, endKey) {
  const start = dateFromKey(startKey);
  const end = dateFromKey(endKey);
  const dayCount = Math.round((end - start) / 86400000) + 1;
  const buckets = [];

  if (dayCount <= 45) {
    const map = new Map();
    for (let index = 0; index < dayCount; index += 1) {
      const date = addDays(start, index);
      const key = toDateKey(date);
      map.set(key, {
        key,
        label: `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`,
        fullLabel: formatDateLong(date),
        income: 0,
        expense: 0,
      });
      buckets.push(key);
    }
    entries.forEach((entry) => {
      const bucket = map.get(entry.date);
      if (!bucket) return;
      if (entry.type === 'income') bucket.income += entry.amount;
      else bucket.expense += entry.amount;
    });
    return buckets.map((key) => map.get(key));
  }

  const map = new Map();
  let cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  const last = new Date(end.getFullYear(), end.getMonth(), 1);
  while (cursor <= last) {
    const key = `${cursor.getFullYear()}-${pad(cursor.getMonth() + 1)}`;
    map.set(key, {
      key,
      label: `${MONTHS_SHORT[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(-2)}`,
      fullLabel: `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`,
      income: 0,
      expense: 0,
    });
    buckets.push(key);
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  entries.forEach((entry) => {
    const bucket = map.get(String(entry.date).slice(0, 7));
    if (!bucket) return;
    if (entry.type === 'income') bucket.income += entry.amount;
    else bucket.expense += entry.amount;
  });
  return buckets.map((key) => map.get(key));
}

/* -------------------------------------------------------------------------- */
/* Pelanggan (diturunkan otomatis dari order, unik berdasarkan nomor WA)      */
/* -------------------------------------------------------------------------- */

export function buildCustomers(orders) {
  const groups = new Map();

  [...(orders || [])]
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
    .forEach((order) => {
      const key = normalizePhone(order.whatsapp) || `unknown-${order.id}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(order);
    });

  return Array.from(groups.entries())
    .map(([phone, customerOrders]) => {
      const sorted = [...customerOrders].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      const latest = sorted[0];
      return {
        id: phone,
        phone,
        name: latest.customerName,
        whatsapp: latest.whatsapp,
        orders: sorted,
        orderCount: sorted.length,
        totalSpent: sorted.reduce((sum, order) => sum + getPaidAmount(order), 0),
        totalOrderValue: sorted.reduce((sum, order) => sum + (Number(order.price) || 0), 0),
        lastVisit: sorted.reduce((latestDate, order) => (String(order.createdAt) > String(latestDate) ? order.createdAt : latestDate), latest.createdAt),
      };
    })
    .sort((a, b) => String(b.lastVisit).localeCompare(String(a.lastVisit)));
}

/* -------------------------------------------------------------------------- */
/* Stok bahan                                                                 */
/* -------------------------------------------------------------------------- */

export function getStockStatus(item) {
  const stock = Number(item?.stock) || 0;
  const minStock = Number(item?.minStock) || 0;
  if (stock <= 0 || (minStock > 0 && stock <= minStock / 2)) {
    return { key: 'kritis', label: 'Kritis', tone: 'danger' };
  }
  if (minStock > 0 && stock <= minStock) {
    return { key: 'menipis', label: 'Menipis', tone: 'warning' };
  }
  return { key: 'aman', label: 'Aman', tone: 'success' };
}

export function isLowStock(item) {
  return getStockStatus(item).key !== 'aman';
}

/* -------------------------------------------------------------------------- */
/* Template pesan WhatsApp                                                    */
/* -------------------------------------------------------------------------- */

function fillTemplate(template, values) {
  return String(template || '').replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}

export function getTemplateValues(order, settings) {
  const cleanSettings = settings || {};
  const paid = getPaidAmount(order);
  const remaining = Math.max(0, (Number(order.price) || 0) - paid);
  return {
    nama: order.customerName || 'Pelanggan',
    nota: order.receiptNo || '-',
    sepatu: formatShoe(order),
    layanan: getServiceLabel(order),
    total: formatRupiah(order.price),
    status_bayar: `${getPaymentStatusLabel(order.paymentStatus)} (dibayar ${formatRupiah(paid)})`,
    sisa: remaining > 0 ? formatRupiah(remaining) : 'Rp 0 (Lunas)',
    estimasi: formatDateLong(order.estimatedDone),
    toko: cleanSettings.storeName || 'ShoeCare Manager',
    alamat: cleanSettings.address || '-',
    telepon: cleanSettings.phone || '-',
    jam: cleanSettings.operationalHours || '-',
  };
}

/** type: 'confirm' | 'ready' */
export function buildOrderMessage(order, settings, type = 'confirm') {
  const templates = { ...DEFAULT_WA_TEMPLATES, ...(settings?.waTemplates || {}) };
  const template = templates[type] || templates.confirm;
  return fillTemplate(template, getTemplateValues(order, settings));
}

export function buildOrderWaLink(order, settings, type = 'confirm') {
  return waLink(order.whatsapp, buildOrderMessage(order, settings, type));
}

export function buildCustomerChatLink(customer, settings) {
  const message = `Halo ${customer.name} 👋\n\nKami dari *${settings?.storeName || 'ShoeCare Manager'}*. Ada yang bisa kami bantu terkait perawatan sepatu Anda? 👟\n\nTerima kasih!`;
  return waLink(customer.whatsapp, message);
}

/* -------------------------------------------------------------------------- */
/* Export CSV                                                                 */
/* -------------------------------------------------------------------------- */

export function getOrdersCsvData(orders) {
  const headers = [
    'Nomor Nota',
    'Tanggal Order',
    'Nama Pelanggan',
    'No WhatsApp',
    'Merek',
    'Warna',
    'Ukuran',
    'Bahan',
    'Kondisi Awal',
    'Jenis Layanan',
    'Nama Layanan',
    'Harga',
    'Status Order',
    'Status Bayar',
    'Sudah Dibayar',
    'Sisa Bayar',
    'Metode Bayar Terakhir',
    'Estimasi Selesai',
  ];
  const rows = (orders || []).map((order) => {
    const paid = getPaidAmount(order);
    const lastPayment = [...(order.payments || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    return [
      order.receiptNo,
      formatDateTime(order.createdAt),
      order.customerName,
      order.whatsapp,
      order.shoe?.brand || '',
      order.shoe?.color || '',
      order.shoe?.size || '',
      order.shoe?.material || '',
      order.shoe?.condition || '',
      order.serviceType,
      getServiceLabel(order),
      Number(order.price) || 0,
      getStatusLabel(order.status),
      getPaymentStatusLabel(order.paymentStatus),
      paid,
      getRemainingAmount(order),
      lastPayment?.method || '',
      formatDateShort(order.estimatedDone),
    ];
  });
  return { headers, rows };
}

export function getFinanceCsvData(incomeEntries, expenseEntries) {
  const headers = ['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Metode Bayar', 'Nominal', 'Sumber', 'Nomor Nota'];
  const rows = [
    ...(incomeEntries || []).map((entry) => ({
      date: entry.date,
      type: 'Pemasukan',
      category: entry.category,
      description: entry.description,
      method: entry.method,
      amount: entry.amount,
      source: entry.source === 'order' ? 'Order Otomatis' : 'Pemasukan Manual',
      receiptNo: entry.receiptNo || '',
    })),
    ...(expenseEntries || []).map((entry) => ({
      date: entry.date,
      type: 'Pengeluaran',
      category: entry.category,
      description: entry.description,
      method: entry.method,
      amount: -Math.abs(entry.amount),
      source: 'Pengeluaran Operasional',
      receiptNo: '',
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return {
    headers,
    rows: rows.map((row) => [
      formatDateShort(row.date),
      row.type,
      row.category,
      row.description,
      row.method,
      row.amount,
      row.source,
      row.receiptNo,
    ]),
  };
}

export const EXPENSE_CATEGORY_OPTIONS = EXPENSE_CATEGORIES;
