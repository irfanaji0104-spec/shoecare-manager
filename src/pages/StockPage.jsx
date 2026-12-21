import { useMemo, useState } from 'react';
import {
  Boxes,
  History,
  Info,
  Minus,
  Pencil,
  Plus,
  Printer,
  Save,
  Trash2,
} from 'lucide-react';
import {
  STOCK_CATEGORIES,
  STOCK_UNITS,
} from '../lib/constants';
import { formatDateTime } from '../lib/format';
import { getStockStatus } from '../lib/domain';
import {
  Badge,
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SearchInput,
} from '../components/ui';
import StockLabelModal from '../components/StockLabelModal';

const STOCK_STATUS_FILTERS = [
  { id: 'semua', label: 'Semua Status' },
  { id: 'kritis', label: 'Kritis' },
  { id: 'menipis', label: 'Menipis' },
  { id: 'aman', label: 'Aman' },
];

const STATUS_ORDER = { kritis: 0, menipis: 1, aman: 2 };

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* ------------------------ Modal tambah/edit bahan ------------------------ */

function ItemFormModal({ modal, items, onClose, onSave }) {
  const editing = modal.mode === 'edit';
  const initial = modal.item;
  const [form, setForm] = useState(() => ({
    name: initial?.name || '',
    category: initial?.category || STOCK_CATEGORIES[0],
    unit: initial?.unit || STOCK_UNITS[0],
    stock: initial ? String(initial.stock) : '',
    minStock: initial ? String(initial.minStock) : '',
  }));
  const [errors, setErrors] = useState({});

  const setField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    const name = form.name.trim();
    const minStock = Number(form.minStock);
    const stock = Number(form.stock);

    if (!name) nextErrors.name = 'Nama bahan wajib diisi.';
    else if (
      items.some(
        (item) =>
          item.id !== initial?.id && item.name.trim().toLowerCase() === name.toLowerCase(),
      )
    ) {
      nextErrors.name = 'Nama bahan sudah ada. Gunakan nama lain.';
    }
    if (!STOCK_CATEGORIES.includes(form.category)) nextErrors.category = 'Kategori wajib dipilih.';
    if (!STOCK_UNITS.includes(form.unit)) nextErrors.unit = 'Satuan wajib dipilih.';
    if (form.minStock === '' || !Number.isFinite(minStock) || minStock < 0) {
      nextErrors.minStock = 'Batas minimum harus berupa angka 0 atau lebih.';
    }
    if (!editing && (form.stock === '' || !Number.isFinite(stock) || stock < 0)) {
      nextErrors.stock = 'Stok awal harus berupa angka 0 atau lebih.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSave({
      name,
      category: form.category,
      unit: form.unit,
      minStock: Math.round(minStock),
      stock: editing ? initial.stock : Math.round(stock),
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Edit Bahan' : 'Tambah Bahan Baru'}
      subtitle={editing ? 'Perbarui identitas bahan dan batas stok minimum.' : 'Daftarkan bahan habis pakai yang dipakai di toko.'}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="item-form" className="btn btn-primary">
            <Save size={17} />
            {editing ? 'Simpan Perubahan' : 'Simpan Bahan'}
          </button>
        </>
      }
    >
      <form id="item-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">
            <AlertCircle size={18} />
            <span>Periksa kembali data yang ditandai merah sebelum menyimpan.</span>
          </div>
        )}
        <div className="form-grid">
          <Field label="Nama Barang" htmlFor="item-name" required error={errors.name} className="span-2">
            <input
              id="item-name"
              type="text"
              className="input"
              placeholder="Contoh: Shoe Cleaner Premium"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              autoFocus
            />
          </Field>
          <Field label="Kategori" htmlFor="item-category" required error={errors.category}>
            <select
              id="item-category"
              className="input"
              value={form.category}
              onChange={(event) => setField('category', event.target.value)}
            >
              {STOCK_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Satuan" htmlFor="item-unit" required error={errors.unit}>
            <select
              id="item-unit"
              className="input"
              value={form.unit}
              onChange={(event) => setField('unit', event.target.value)}
            >
              {STOCK_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Batas Stok Minimum" htmlFor="item-min" required error={errors.minStock} hint="Sistem memberi peringatan bila stok ≤ batas ini.">
            <input
              id="item-min"
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              className="input"
              placeholder="Contoh: 5"
              value={form.minStock}
              onChange={(event) => setField('minStock', event.target.value)}
            />
          </Field>
          {!editing ? (
            <Field label="Stok Saat Ini" htmlFor="item-stock" required error={errors.stock} hint="Jumlah yang tersedia sekarang.">
              <input
                id="item-stock"
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                className="input"
                placeholder="Contoh: 10"
                value={form.stock}
                onChange={(event) => setField('stock', event.target.value)}
              />
            </Field>
          ) : (
            <div className="field">
              <span className="field-label-static">Stok Saat Ini</span>
              <div className="pay-note pay-note-neutral">
                <Info size={17} />
                <span>
                  Stok tidak diubah di sini. Gunakan tombol <strong>+</strong> / <strong>−</strong> pada tabel agar tercatat di riwayat.
                </span>
              </div>
            </div>
          )}
        </div>
      </form>
    </Modal>
  );
}

/* -------------------- Modal tambah / kurangi stok ------------------------ */

function AdjustStockModal({ modal, onClose, onConfirm }) {
  const { mode, item } = modal;
  const isIn = mode === 'in';
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});

  const qtyNumber = Number(qty);
  const previewStock =
    qty !== '' && Number.isFinite(qtyNumber) && qtyNumber >= 0
      ? isIn
        ? item.stock + Math.round(qtyNumber)
        : item.stock - Math.round(qtyNumber)
      : null;

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (qty === '' || !Number.isFinite(qtyNumber) || qtyNumber <= 0 || !Number.isInteger(qtyNumber)) {
      nextErrors.qty = 'Jumlah harus berupa angka bulat lebih dari 0.';
    } else if (!isIn && qtyNumber > item.stock) {
      nextErrors.qty = `Jumlah melebihi stok saat ini (${item.stock} ${item.unit}).`;
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onConfirm({ qty: qtyNumber, note: note.trim() });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isIn ? 'Tambah Stok (Barang Masuk)' : 'Kurangi Stok (Pemakaian)'}
      subtitle={`${item.name} · stok saat ini ${item.stock} ${item.unit}`}
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="adjust-form" className={`btn ${isIn ? 'btn-primary' : 'btn-navy'}`}>
            {isIn ? <Plus size={17} /> : <Minus size={17} />}
            {isIn ? 'Tambah Stok' : 'Kurangi Stok'}
          </button>
        </>
      }
    >
      <form id="adjust-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        <div className="adjust-current">
          <div>
            <span>Stok Saat Ini</span>
            <strong>
              {item.stock} <small>{item.unit}</small>
            </strong>
          </div>
          <Badge tone={getStockStatus(item).tone} dot>
            {getStockStatus(item).label}
          </Badge>
        </div>

        <Field
          label={isIn ? `Jumlah Masuk (${item.unit})` : `Jumlah Dipakai (${item.unit})`}
          htmlFor="adjust-qty"
          required
          error={errors.qty}
          hint={!isIn ? `Maksimal ${item.stock} ${item.unit} sesuai stok tersedia.` : undefined}
        >
          <input
            id="adjust-qty"
            type="number"
            inputMode="numeric"
            min="1"
            max={!isIn ? item.stock : undefined}
            step="1"
            className="input"
            placeholder="0"
            value={qty}
            onChange={(event) => {
              setQty(event.target.value);
              setErrors({});
            }}
            autoFocus
          />
        </Field>

        <Field label="Keterangan (opsional)" htmlFor="adjust-note">
          <input
            id="adjust-note"
            type="text"
            className="input"
            placeholder={isIn ? 'Contoh: Restock dari supplier' : 'Contoh: Pemakaian order harian'}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>

        {previewStock !== null && previewStock >= 0 && (
          <div className={`pay-note ${previewStock <= item.minStock ? 'pay-note-warning' : 'pay-note-success'}`}>
            <Info size={18} />
            <span>
              Stok setelah perubahan: <strong>{previewStock} {item.unit}</strong>
              {previewStock <= item.minStock ? ' — masih di bawah/akan mencapai batas minimum.' : '.'}
            </span>
          </div>
        )}
      </form>
    </Modal>
  );
}

/* --------------------------- Modal riwayat bahan ------------------------- */

function HistoryModal({ item, history, onClose }) {
  const status = getStockStatus(item);
  return (
    <Modal
      open
      onClose={onClose}
      title="Riwayat Perubahan Stok"
      subtitle={`${item.name} · ${item.category}`}
      size="md"
      footer={
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Tutup
        </button>
      }
    >
      <div className="adjust-current">
        <div>
          <span>Stok Saat Ini</span>
          <strong>
            {item.stock} <small>{item.unit}</small>
          </strong>
        </div>
        <Badge tone={status.tone} dot>
          {status.label}
        </Badge>
      </div>

      {history.length === 0 ? (
        <EmptyState compact icon={History} title="Belum ada riwayat" text="Perubahan stok bahan ini akan tercatat di sini." />
      ) : (
        <div className="history-list">
          {history.map((entry) => (
            <div key={entry.id} className="history-row">
              <span className={`history-icon history-icon-${entry.type}`}>
                {entry.type === 'out' ? <Minus size={16} /> : <Plus size={16} />}
              </span>
              <div className="history-info">
                <strong>
                  {entry.type === 'initial' ? 'Stok awal' : entry.type === 'in' ? 'Barang masuk' : 'Pemakaian'} ·{' '}
                  {entry.type === 'out' ? '−' : '+'}
                  {entry.qty} {entry.unit}
                </strong>
                <span>{entry.note || '-'}</span>
                <small>{formatDateTime(entry.date)}</small>
              </div>
              <div className="history-after">
                <span>Sisa</span>
                <strong>
                  {entry.stockAfter} {entry.unit}
                </strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}

/* ------------------------------ Halaman utama ----------------------------- */

export default function StockPage({ db, setDb, notify, role = 'owner' }) {
  const { stockItems, stockHistory, settings } = db;
  /* Operator hanya boleh mencatat barang masuk/keluar dan melihat riwayat. */
  const canManageItems = role === 'owner';
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('semua');
  const [statusFilter, setStatusFilter] = useState('semua');
  const [itemModal, setItemModal] = useState(null);
  const [adjustModal, setAdjustModal] = useState(null);
  const [historyItem, setHistoryItem] = useState(null);
  const [labelItem, setLabelItem] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const summary = useMemo(() => {
    let low = 0;
    let critical = 0;
    stockItems.forEach((item) => {
      const status = getStockStatus(item).key;
      if (status !== 'aman') low += 1;
      if (status === 'kritis') critical += 1;
    });
    return { total: stockItems.length, low, critical };
  }, [stockItems]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return stockItems
      .filter((item) => {
        if (categoryFilter !== 'semua' && item.category !== categoryFilter) return false;
        if (statusFilter !== 'semua' && getStockStatus(item).key !== statusFilter) return false;
        if (!query) return true;
        return [item.name, item.category, item.unit].join(' ').toLowerCase().includes(query);
      })
      .sort((a, b) => {
        const statusDiff = STATUS_ORDER[getStockStatus(a).key] - STATUS_ORDER[getStockStatus(b).key];
        if (statusDiff !== 0) return statusDiff;
        return a.name.localeCompare(b.name, 'id');
      });
  }, [stockItems, search, categoryFilter, statusFilter]);

  const recentHistory = useMemo(
    () => [...stockHistory].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 8),
    [stockHistory],
  );

  const selectedHistory = useMemo(() => {
    if (!historyItem) return [];
    return stockHistory
      .filter((entry) => entry.itemId === historyItem.id)
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  }, [stockHistory, historyItem]);

  const hasFilters = Boolean(search.trim()) || categoryFilter !== 'semua' || statusFilter !== 'semua';

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('semua');
    setStatusFilter('semua');
  };

  const handleSaveItem = (data) => {
    if (!canManageItems) return;
    const now = new Date();
    if (itemModal.mode === 'edit') {
      setDb((previous) => ({
        ...previous,
        stockItems: previous.stockItems.map((item) =>
          item.id === itemModal.item.id ? { ...item, ...data } : item,
        ),
        stockHistory: previous.stockHistory.map((entry) =>
          entry.itemId === itemModal.item.id ? { ...entry, itemName: data.name, unit: data.unit } : entry,
        ),
      }));
      notify(`Bahan ${data.name} berhasil diperbarui.`);
    } else {
      const newId = makeId('item');
      const newItem = { id: newId, ...data };
      const initialEntry = {
        id: makeId('hist'),
        itemId: newId,
        itemName: data.name,
        unit: data.unit,
        type: 'initial',
        qty: data.stock,
        note: 'Stok awal saat bahan didaftarkan',
        date: now.toISOString(),
        stockAfter: data.stock,
      };
      setDb((previous) => ({
        ...previous,
        stockItems: [...previous.stockItems, newItem],
        stockHistory: [initialEntry, ...previous.stockHistory],
      }));
      notify(`Bahan ${data.name} berhasil ditambahkan.`);
    }
    setItemModal(null);
  };

  const handleAdjustStock = ({ qty, note }) => {
    const { mode, item } = adjustModal;
    const isIn = mode === 'in';
    const newStock = isIn ? item.stock + qty : item.stock - qty;
    const now = new Date();
    const entry = {
      id: makeId('hist'),
      itemId: item.id,
      itemName: item.name,
      unit: item.unit,
      type: mode,
      qty,
      note: note || (isIn ? 'Barang masuk' : 'Pemakaian bahan'),
      date: now.toISOString(),
      stockAfter: newStock,
    };

    setDb((previous) => ({
      ...previous,
      stockItems: previous.stockItems.map((stockItem) =>
        stockItem.id === item.id ? { ...stockItem, stock: newStock } : stockItem,
      ),
      stockHistory: [entry, ...previous.stockHistory],
    }));
    setAdjustModal(null);
    notify(
      isIn
        ? `Stok ${item.name} bertambah ${qty} ${item.unit}.`
        : `Stok ${item.name} berkurang ${qty} ${item.unit}.`,
    );
  };

  const handleDeleteConfirm = () => {
    if (!canManageItems || !deleteTarget) return;
    const target = deleteTarget;
    setDb((previous) => ({
      ...previous,
      stockItems: previous.stockItems.filter((item) => item.id !== target.id),
      stockHistory: previous.stockHistory.filter((entry) => entry.itemId !== target.id),
    }));
    setDeleteTarget(null);
    notify(`Bahan ${target.name} telah dihapus.`);
  };

  return (
    <div className="page-stack">
      <PageHeader
        title="Stok Bahan"
        subtitle="Pantau bahan habis pakai dan catat pemakaian harian."
        actions={
          canManageItems ? (
            <button type="button" className="btn btn-primary" onClick={() => setItemModal({ mode: 'create', item: null })}>
              <Plus size={16} />
              Tambah Bahan
            </button>
          ) : null
        }
      />

      <section className="mini-stat-grid" aria-label="Ringkasan stok">
        <article className="mini-stat">
          <div>
            <span>Total bahan</span>
            <strong>{summary.total} <small>jenis</small></strong>
          </div>
        </article>
        <article className="mini-stat">
          <div>
            <span>Perlu restock</span>
            <strong>{summary.low} <small>bahan</small></strong>
          </div>
        </article>
        <article className="mini-stat">
          <div>
            <span>Stok kritis</span>
            <strong>{summary.critical} <small>bahan</small></strong>
          </div>
        </article>
      </section>

      <section className="card table-card">
        <div className="stock-toolbar">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari bahan"
            ariaLabel="Cari bahan"
            className="grow"
          />
          <select
            className="input toolbar-select"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            aria-label="Filter kategori bahan"
          >
            <option value="semua">Semua kategori</option>
            {STOCK_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
          <select
            className="input toolbar-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter status stok"
          >
            {STOCK_STATUS_FILTERS.map((status) => (
              <option key={status.id} value={status.id}>
                {status.label}
              </option>
            ))}
          </select>
        </div>

        {stockItems.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="Belum ada bahan"
            text="Tambahkan bahan habis pakai agar stok dan peringatan restock bisa dipantau."
            action={
              canManageItems ? (
                <button type="button" className="btn btn-primary" onClick={() => setItemModal({ mode: 'create', item: null })}>
                  <Plus size={17} />
                  Tambah Bahan
                </button>
              ) : null
            }
          />
        ) : filteredItems.length === 0 ? (
          <EmptyState
            icon={Boxes}
            title="Bahan tidak ditemukan"
            text="Coba ubah kata kunci atau reset filter untuk melihat semua bahan."
            action={
              hasFilters && (
                <button type="button" className="btn btn-outline" onClick={resetFilters}>
                  Reset Filter
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table stock-table">
              <thead>
                <tr>
                  <th>Nama Bahan</th>
                  <th>Kategori</th>
                  <th>Stok Saat Ini</th>
                  <th>Batas Minimum</th>
                  <th>Status</th>
                  <th className="align-right">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((item) => {
                  const status = getStockStatus(item);
                  const meterMax = Math.max(1, item.minStock * 2);
                  const meterWidth = Math.min(100, Math.round((item.stock / meterMax) * 100));
                  const meterColor =
                    status.key === 'kritis' ? '#ef4444' : status.key === 'menipis' ? '#f59e0b' : '#10b981';
                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="cell-strong">{item.name}</span>
                        <span className="cell-sub">Satuan: {item.unit}</span>
                      </td>
                      <td>
                        <span className="category-pill">{item.category}</span>
                      </td>
                      <td>
                        <div className="stock-cell">
                          <strong className={status.key === 'kritis' ? 'text-danger' : ''}>
                            {item.stock} <small>{item.unit}</small>
                          </strong>
                          <div
                            className="stock-meter"
                            role="img"
                            aria-label={`Stok ${item.stock} dari batas minimum ${item.minStock} ${item.unit}`}
                          >
                            <span style={{ width: `${meterWidth}%`, backgroundColor: meterColor }} />
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="cell-strong">
                          {item.minStock} <small>{item.unit}</small>
                        </span>
                      </td>
                      <td>
                        <Badge tone={status.tone} dot>
                          {status.label}
                        </Badge>
                      </td>
                      <td>
                        <div className="table-actions stock-actions">
                          <button
                            type="button"
                            className="stock-step stock-step-out"
                            onClick={() => setAdjustModal({ mode: 'out', item })}
                            disabled={item.stock <= 0}
                            title={item.stock <= 0 ? 'Stok sudah habis' : 'Kurangi stok (pemakaian)'}
                            aria-label={`Kurangi stok ${item.name}`}
                          >
                            <Minus size={16} />
                          </button>
                          <button
                            type="button"
                            className="stock-step stock-step-in"
                            onClick={() => setAdjustModal({ mode: 'in', item })}
                            title="Tambah stok (barang masuk)"
                            aria-label={`Tambah stok ${item.name}`}
                          >
                            <Plus size={16} />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-soft"
                            onClick={() => setHistoryItem(item)}
                            title="Lihat riwayat stok"
                            aria-label={`Riwayat stok ${item.name}`}
                          >
                            <History size={16} />
                          </button>
                          {canManageItems && (
                            <>
                              <button
                                type="button"
                                className="icon-btn icon-btn-soft"
                                onClick={() => setLabelItem(item)}
                                title="Cetak label stok ke printer thermal"
                                aria-label={`Cetak label ${item.name}`}
                              >
                                <Printer size={16} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn icon-btn-soft"
                                onClick={() => setItemModal({ mode: 'edit', item })}
                                title="Edit bahan"
                                aria-label={`Edit bahan ${item.name}`}
                              >
                                <Pencil size={16} />
                              </button>
                              <button
                                type="button"
                                className="icon-btn icon-btn-soft icon-btn-danger"
                                onClick={() => setDeleteTarget(item)}
                                title="Hapus bahan"
                                aria-label={`Hapus bahan ${item.name}`}
                              >
                                <Trash2 size={16} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card table-card">
        <div className="card-head table-card-head">
          <div>
            <h2>Riwayat perubahan stok terbaru</h2>
            <p>Catatan singkat barang masuk, pemakaian, dan stok awal.</p>
          </div>
        </div>
        {recentHistory.length === 0 ? (
          <EmptyState compact icon={History} title="Belum ada riwayat" text="Setiap perubahan stok akan tercatat di sini." />
        ) : (
          <div className="table-wrap">
            <table className="data-table history-table">
              <thead>
                <tr>
                  <th>Waktu</th>
                  <th>Bahan</th>
                  <th>Perubahan</th>
                  <th>Sisa Stok</th>
                  <th>Keterangan</th>
                </tr>
              </thead>
              <tbody>
                {recentHistory.map((entry) => (
                  <tr key={entry.id}>
                    <td>
                      <span className="cell-strong">{formatDateTime(entry.date)}</span>
                    </td>
                    <td>
                      <span className="cell-strong">{entry.itemName}</span>
                    </td>
                    <td>
                      <div className="history-change-wrap">
                        <span className={`history-change history-change-${entry.type}`}>
                          {entry.type === 'out' ? '−' : '+'}
                          {entry.qty} {entry.unit}
                        </span>
                        <span className="cell-sub">
                          {entry.type === 'in' ? 'Barang masuk' : entry.type === 'out' ? 'Pemakaian' : 'Stok awal'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="cell-strong">
                        {entry.stockAfter} {entry.unit}
                      </span>
                    </td>
                    <td>
                      <span className="history-note">{entry.note || '-'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {canManageItems && itemModal && (
        <ItemFormModal
          modal={itemModal}
          items={stockItems}
          onClose={() => setItemModal(null)}
          onSave={handleSaveItem}
        />
      )}
      {adjustModal && (
        <AdjustStockModal
          modal={adjustModal}
          onClose={() => setAdjustModal(null)}
          onConfirm={handleAdjustStock}
        />
      )}
      {historyItem && (
        <HistoryModal
          item={historyItem}
          history={selectedHistory}
          onClose={() => setHistoryItem(null)}
        />
      )}
      {canManageItems && labelItem && (
        <StockLabelModal
          item={labelItem}
          settings={settings}
          onClose={() => setLabelItem(null)}
        />
      )}
      <ConfirmDialog
        open={canManageItems && Boolean(deleteTarget)}
        title="Hapus bahan ini?"
        message={
          deleteTarget
            ? `Bahan ${deleteTarget.name} akan dihapus permanen beserta seluruh riwayat perubahannya.`
            : ''
        }
        confirmLabel="Ya, Hapus Bahan"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
