import { DB_VERSION, DEFAULT_SETTINGS, DEFAULT_SLA, DEFAULT_WA_TEMPLATES, STORAGE_KEY } from '../lib/constants';
import { createSeedDatabase } from '../data/seed';
import { isSupabaseConfigured, supabase } from './supabaseClient';

/**
 * Lapisan penyimpanan (data adapter) untuk ShoeCare Manager.
 *
 * Bila VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY diisi, data disimpan di
 * Supabase (Postgres) dan hanya bisa diakses setelah login.
 * Bila belum diisi, aplikasi memakai localStorage browser sebagai mode lokal.
 *
 * Peran "operator" memuat dan menyimpan order serta stok bahan (ubah jumlah
 * stok dan riwayat). Tabel keuangan, pemasukan manual, pengeluaran, dan
 * pengaturan hanya tersedia untuk peran "owner", baik di aplikasi maupun
 * lewat RLS di database.
 */

export const databaseBackend = isSupabaseConfigured ? 'supabase' : 'local';
export const isSupabaseEnabled = databaseBackend === 'supabase';

const SETTINGS_ROW_ID = 'default';
let activeRole = 'owner';

/** Mengatur peran aktif untuk pemuatan dan penyimpanan data. */
export function setDatabaseRole(role) {
  activeRole = role === 'owner' ? 'owner' : 'operator';
}

function isOwner() {
  return activeRole === 'owner';
}

const OPERATOR_COLLECTIONS = new Set(['orders', 'stockItems', 'stockHistory']);

function getAllowedCollections() {
  return isOwner()
    ? COLLECTIONS
    : COLLECTIONS.filter((collection) => OPERATOR_COLLECTIONS.has(collection.key));
}

export function normalizeDatabase(input) {
  const source = input && typeof input === 'object' ? input : {};
  const rawSettings = source.settings && typeof source.settings === 'object' ? source.settings : {};
  return {
    version: DB_VERSION,
    settings: {
      ...DEFAULT_SETTINGS,
      ...rawSettings,
      sla: {
        ...DEFAULT_SLA,
        ...(rawSettings.sla || {}),
      },
      waTemplates: {
        ...DEFAULT_WA_TEMPLATES,
        ...(rawSettings.waTemplates || {}),
      },
    },
    orders: Array.isArray(source.orders) ? source.orders : [],
    manualIncomes: Array.isArray(source.manualIncomes) ? source.manualIncomes : [],
    expenses: Array.isArray(source.expenses) ? source.expenses : [],
    stockItems: Array.isArray(source.stockItems) ? source.stockItems : [],
    stockHistory: Array.isArray(source.stockHistory) ? source.stockHistory : [],
  };
}

export function createEmptyDatabase() {
  return normalizeDatabase({});
}

/* ----------------------- Pemetaan state ↔ baris tabel ---------------------- */

function orderToRow(order) {
  return {
    id: order.id,
    receipt_no: order.receiptNo ?? null,
    created_at: order.createdAt ?? null,
    customer_name: order.customerName ?? '',
    whatsapp: order.whatsapp ?? '',
    shoe: order.shoe ?? {},
    service_type: order.serviceType ?? '',
    service_name: order.serviceName ?? '',
    price: Number(order.price) || 0,
    estimated_done: order.estimatedDone ?? null,
    status: order.status ?? 'antre',
    status_since: order.statusSince ?? order.createdAt ?? null,
    payment_status: order.paymentStatus ?? 'belum',
    payments: Array.isArray(order.payments) ? order.payments : [],
  };
}

function orderFromRow(row) {
  return {
    id: row.id,
    receiptNo: row.receipt_no ?? '',
    createdAt: row.created_at ?? '',
    customerName: row.customer_name ?? '',
    whatsapp: row.whatsapp ?? '',
    shoe: row.shoe && typeof row.shoe === 'object' ? row.shoe : { brand: '', color: '', size: '', material: '', condition: '' },
    serviceType: row.service_type ?? '',
    serviceName: row.service_name ?? '',
    price: Number(row.price) || 0,
    estimatedDone: row.estimated_done ?? '',
    status: row.status ?? 'antre',
    statusSince: row.status_since ?? row.created_at ?? '',
    paymentStatus: row.payment_status ?? 'belum',
    payments: Array.isArray(row.payments) ? row.payments : [],
  };
}

function incomeToRow(income) {
  return {
    id: income.id,
    date: income.date ?? null,
    category: income.category ?? '',
    description: income.description ?? '',
    amount: Number(income.amount) || 0,
    method: income.method ?? 'Tunai',
  };
}

function incomeFromRow(row) {
  return {
    id: row.id,
    date: row.date ?? '',
    category: row.category ?? '',
    description: row.description ?? '',
    amount: Number(row.amount) || 0,
    method: row.method ?? 'Tunai',
  };
}

function expenseToRow(expense) {
  return {
    id: expense.id,
    date: expense.date ?? null,
    category: expense.category ?? '',
    description: expense.description ?? '',
    amount: Number(expense.amount) || 0,
    method: expense.method ?? 'Tunai',
    created_at: expense.createdAt ?? null,
  };
}

function expenseFromRow(row) {
  return {
    id: row.id,
    date: row.date ?? '',
    category: row.category ?? '',
    description: row.description ?? '',
    amount: Number(row.amount) || 0,
    method: row.method ?? 'Tunai',
    createdAt: row.created_at ?? '',
  };
}

function stockItemToRow(item) {
  return {
    id: item.id,
    name: item.name ?? '',
    category: item.category ?? '',
    stock: Number(item.stock) || 0,
    unit: item.unit ?? 'pcs',
    min_stock: Number(item.minStock) || 0,
  };
}

function stockItemFromRow(row) {
  return {
    id: row.id,
    name: row.name ?? '',
    category: row.category ?? '',
    stock: Number(row.stock) || 0,
    unit: row.unit ?? 'pcs',
    minStock: Number(row.min_stock) || 0,
  };
}

function stockHistoryToRow(entry) {
  return {
    id: entry.id,
    item_id: entry.itemId ?? '',
    item_name: entry.itemName ?? '',
    unit: entry.unit ?? 'pcs',
    type: entry.type ?? 'in',
    qty: Number(entry.qty) || 0,
    note: entry.note ?? '',
    date: entry.date ?? null,
    stock_after: Number(entry.stockAfter) || 0,
  };
}

function stockHistoryFromRow(row) {
  return {
    id: row.id,
    itemId: row.item_id ?? '',
    itemName: row.item_name ?? '',
    unit: row.unit ?? 'pcs',
    type: row.type ?? 'in',
    qty: Number(row.qty) || 0,
    note: row.note ?? '',
    date: row.date ?? '',
    stockAfter: Number(row.stock_after) || 0,
  };
}

const COLLECTIONS = [
  { key: 'orders', table: 'orders', toRow: orderToRow, fromRow: orderFromRow, order: { column: 'created_at', ascending: false } },
  { key: 'manualIncomes', table: 'manual_incomes', toRow: incomeToRow, fromRow: incomeFromRow, order: { column: 'date', ascending: false } },
  { key: 'expenses', table: 'expenses', toRow: expenseToRow, fromRow: expenseFromRow, order: { column: 'date', ascending: false } },
  { key: 'stockItems', table: 'stock_items', toRow: stockItemToRow, fromRow: stockItemFromRow, order: { column: 'id', ascending: true } },
  { key: 'stockHistory', table: 'stock_history', toRow: stockHistoryToRow, fromRow: stockHistoryFromRow, order: { column: 'date', ascending: false } },
];

/* --------------------------- Mode lokal (browser) -------------------------- */

function loadLocalDatabase() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== DB_VERSION || !Array.isArray(parsed.orders)) return null;
    return normalizeDatabase(parsed);
  } catch (error) {
    console.warn('Data ShoeCare Manager gagal dibaca, memakai data contoh.', error);
    return null;
  }
}

/** Mengembalikan true bila berhasil disimpan. */
function saveLocalDatabase(database) {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(database));
    return true;
  } catch (error) {
    console.error('Data ShoeCare Manager gagal disimpan.', error);
    return false;
  }
}

export function clearDatabase() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.warn('Data ShoeCare Manager gagal dihapus.', error);
  }
}

/* ------------------------------ Mode Supabase ------------------------------ */

/** Salinan JSON state yang terakhir berhasil dikirim ke Supabase. */
let lastSynced = null;
let saveQueue = Promise.resolve();

async function fetchCollection({ table, fromRow, order }) {
  let query = supabase.from(table).select('*');
  if (order) query = query.order(order.column, { ascending: order.ascending });
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(fromRow);
}

async function writeAllToSupabase(database) {
  const nowIso = new Date().toISOString();
  const requests = [
    supabase.from('app_settings').upsert({
      id: SETTINGS_ROW_ID,
      data: database.settings,
      updated_at: nowIso,
    }),
  ];
  COLLECTIONS.forEach(({ key, table, toRow }) => {
    const rows = database[key] || [];
    if (rows.length > 0) requests.push(supabase.from(table).upsert(rows.map(toRow)));
  });
  const results = await Promise.all(requests);
  const failed = results.find((result) => result && result.error);
  if (failed) throw failed.error;
}

function diffRows(previousRows, currentRows) {
  const previousById = new Map(previousRows.map((item) => [item.id, JSON.stringify(item)]));
  const currentById = new Map(currentRows.map((item) => [item.id, JSON.stringify(item)]));
  const changed = currentRows.filter((item) => previousById.get(item.id) !== currentById.get(item.id));
  const removed = previousRows.filter((item) => !currentById.has(item.id)).map((item) => item.id);
  return { changed, removed };
}

async function loadFromSupabase() {
  lastSynced = null;
  const collectionsAllowed = getAllowedCollections();
  const [settingsRes, ...collectionResults] = await Promise.all([
    supabase.from('app_settings').select('data').eq('id', SETTINGS_ROW_ID).maybeSingle(),
    ...collectionsAllowed.map((collection) => fetchCollection(collection)),
  ]);
  if (settingsRes.error) throw settingsRes.error;

  const collections = {};
  collectionsAllowed.forEach(({ key }, index) => {
    collections[key] = collectionResults[index];
  });

  const savedSettings = settingsRes.data?.data || null;
  const totalRows = Object.values(collections).reduce((sum, rows) => sum + rows.length, 0);

  /* Database masih kosong: isi sekali dengan data contoh (hanya pemilik). */
  if (isOwner() && !savedSettings && totalRows === 0) {
    const seeded = createSeedDatabase();
    await writeAllToSupabase(seeded);
    lastSynced = JSON.stringify(seeded);
    return seeded;
  }

  const database = normalizeDatabase({
    ...collections,
    settings: savedSettings || {},
  });
  lastSynced = JSON.stringify(database);
  return database;
}

async function writeDiffToSupabase(database) {
  const previous = lastSynced ? JSON.parse(lastSynced) : createEmptyDatabase();
  const requests = [];

  if (isOwner() && JSON.stringify(previous.settings) !== JSON.stringify(database.settings)) {
    requests.push(
      supabase.from('app_settings').upsert({
        id: SETTINGS_ROW_ID,
        data: database.settings,
        updated_at: new Date().toISOString(),
      }),
    );
  }

  getAllowedCollections().forEach(({ key, table, toRow }) => {
    const { changed, removed } = diffRows(previous[key] || [], database[key] || []);
    if (changed.length > 0) requests.push(supabase.from(table).upsert(changed.map(toRow)));
    if (removed.length > 0) requests.push(supabase.from(table).delete().in('id', removed));
  });

  if (requests.length === 0) return;

  const results = await Promise.all(requests);
  const failed = results.find((result) => result && result.error);
  if (failed) throw failed.error;
}

/* ------------------------------- API publik -------------------------------- */

/**
 * Muat data tersimpan. Di mode Supabase, database kosong akan diisi data contoh
 * satu kali oleh pemilik. Di mode lokal, data contoh juga dipakai saat browser
 * masih kosong.
 */
export async function initializeDatabase(role) {
  if (role) setDatabaseRole(role);
  if (!isSupabaseEnabled) {
    const existing = loadLocalDatabase();
    if (existing) return existing;
    const seeded = createSeedDatabase();
    saveLocalDatabase(seeded);
    return seeded;
  }
  return loadFromSupabase();
}

/** Simpan state. Mengembalikan Promise<boolean>: true bila berhasil. */
export function saveDatabase(database, role) {
  if (role) setDatabaseRole(role);
  if (!isSupabaseEnabled) return Promise.resolve(saveLocalDatabase(database));

  const task = saveQueue
    .then(async () => {
      await writeDiffToSupabase(database);
      lastSynced = JSON.stringify(database);
      return true;
    })
    .catch((error) => {
      console.error('Data ShoeCare Manager gagal disimpan ke Supabase.', error);
      return false;
    });

  saveQueue = task.then(() => undefined);
  return task;
}
