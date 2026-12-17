import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Download,
  Pencil,
  Plus,
  Save,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  MANUAL_INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../lib/constants';
import {
  downloadCsv,
  formatDateShort,
  formatPercent,
  formatRupiah,
  getMonthRange,
  getPeriodRange,
  todayKey,
} from '../lib/format';
import {
  buildCashflow,
  getFinanceCsvData,
} from '../lib/domain';
import {
  ConfirmDialog,
  EmptyState,
  Field,
  Modal,
  PageHeader,
  SearchInput,
} from '../components/ui';
import CashflowChart from '../components/CashflowChart';

const PERIOD_OPTIONS = [
  { id: 'today', label: 'Hari Ini' },
  { id: 'week', label: 'Minggu Ini' },
  { id: 'month', label: 'Bulan Ini' },
  { id: 'custom', label: 'Kustom' },
];

function makeId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/* ------------------------- Modal pemasukan manual ------------------------- */

function IncomeFormModal({ modal, onClose, onSave }) {
  const editing = modal.mode === 'edit';
  const initial = modal.item;
  const [form, setForm] = useState(() => ({
    date: initial?.date || todayKey(),
    category: initial?.category || MANUAL_INCOME_CATEGORIES[0],
    description: initial?.description || '',
    amount: initial ? String(initial.amount) : '',
    method: initial?.method || 'Tunai',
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
    const amount = Number(form.amount);
    if (!form.date) nextErrors.date = 'Tanggal wajib diisi.';
    else if (form.date > todayKey()) nextErrors.date = 'Tanggal tidak boleh di masa depan.';
    if (!MANUAL_INCOME_CATEGORIES.includes(form.category)) nextErrors.category = 'Kategori wajib dipilih.';
    if (!form.description.trim()) nextErrors.description = 'Keterangan wajib diisi.';
    if (form.amount === '' || !Number.isFinite(amount) || amount <= 0) nextErrors.amount = 'Nominal harus lebih dari Rp 0.';
    if (!PAYMENT_METHODS.includes(form.method)) nextErrors.method = 'Metode bayar wajib dipilih.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onSave({
      date: form.date,
      category: form.category,
      description: form.description.trim(),
      amount: Math.round(amount),
      method: form.method,
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Edit Pemasukan Lain' : 'Tambah Pemasukan Lain'}
      subtitle="Untuk pemasukan di luar order, misalnya penjualan produk atau jasa tambahan."
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="income-form" className="btn btn-primary">
            <Save size={17} />
            {editing ? 'Simpan Perubahan' : 'Simpan Pemasukan'}
          </button>
        </>
      }
    >
      <form id="income-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">
            <AlertCircle size={18} />
            <span>Periksa kembali data yang ditandai merah sebelum menyimpan.</span>
          </div>
        )}
        <div className="form-grid">
          <Field label="Tanggal" htmlFor="income-date" required error={errors.date}>
            <input
              id="income-date"
              type="date"
              className="input"
              value={form.date}
              max={todayKey()}
              onChange={(event) => setField('date', event.target.value)}
            />
          </Field>
          <Field label="Kategori" htmlFor="income-category" required error={errors.category}>
            <select
              id="income-category"
              className="input"
              value={form.category}
              onChange={(event) => setField('category', event.target.value)}
            >
              {MANUAL_INCOME_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Keterangan" htmlFor="income-description" required error={errors.description} className="span-2">
            <input
              id="income-description"
              type="text"
              className="input"
              placeholder="Contoh: Penjualan shoe spray & sikat"
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
            />
          </Field>
          <Field label="Nominal (Rp)" htmlFor="income-amount" required error={errors.amount}>
            <div className="input-prefix">
              <span>Rp</span>
              <input
                id="income-amount"
                type="number"
                inputMode="numeric"
                min="1"
                step="500"
                placeholder="0"
                value={form.amount}
                onChange={(event) => setField('amount', event.target.value)}
              />
            </div>
          </Field>
          <Field label="Metode Bayar" htmlFor="income-method" required error={errors.method}>
            <select
              id="income-method"
              className="input"
              value={form.method}
              onChange={(event) => setField('method', event.target.value)}
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* -------------------------- Modal pengeluaran ---------------------------- */

function ExpenseFormModal({ modal, onClose, onSave }) {
  const editing = modal.mode === 'edit';
  const initial = modal.item;
  const [form, setForm] = useState(() => ({
    date: initial?.date || todayKey(),
    category: initial?.category || EXPENSE_CATEGORIES[0],
    description: initial?.description || '',
    amount: initial ? String(initial.amount) : '',
    method: initial?.method || 'Tunai',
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
    const amount = Number(form.amount);
    if (!form.date) nextErrors.date = 'Tanggal wajib diisi.';
    else if (form.date > todayKey()) nextErrors.date = 'Tanggal tidak boleh di masa depan.';
    if (!EXPENSE_CATEGORIES.includes(form.category)) nextErrors.category = 'Kategori wajib dipilih.';
    if (!form.description.trim()) nextErrors.description = 'Keterangan wajib diisi.';
    if (form.amount === '' || !Number.isFinite(amount) || amount <= 0) nextErrors.amount = 'Nominal harus lebih dari Rp 0.';
    if (!PAYMENT_METHODS.includes(form.method)) nextErrors.method = 'Metode bayar wajib dipilih.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onSave({
      date: form.date,
      category: form.category,
      description: form.description.trim(),
      amount: Math.round(amount),
      method: form.method,
    });
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={editing ? 'Edit Pengeluaran' : 'Catat Pengeluaran'}
      subtitle="Catat biaya operasional toko agar laba bersih selalu akurat."
      size="md"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="expense-form" className="btn btn-primary">
            <Save size={17} />
            {editing ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}
          </button>
        </>
      }
    >
      <form id="expense-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">
            <AlertCircle size={18} />
            <span>Periksa kembali data yang ditandai merah sebelum menyimpan.</span>
          </div>
        )}
        <div className="form-grid">
          <Field label="Tanggal" htmlFor="expense-date" required error={errors.date}>
            <input
              id="expense-date"
              type="date"
              className="input"
              value={form.date}
              max={todayKey()}
              onChange={(event) => setField('date', event.target.value)}
            />
          </Field>
          <Field label="Kategori" htmlFor="expense-category" required error={errors.category}>
            <select
              id="expense-category"
              className="input"
              value={form.category}
              onChange={(event) => setField('category', event.target.value)}
            >
              {EXPENSE_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Keterangan" htmlFor="expense-description" required error={errors.description} className="span-2">
            <input
              id="expense-description"
              type="text"
              className="input"
              placeholder="Contoh: Beli parfum sepatu aroma lavender"
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
            />
          </Field>
          <Field label="Nominal (Rp)" htmlFor="expense-amount" required error={errors.amount}>
            <div className="input-prefix">
              <span>Rp</span>
              <input
                id="expense-amount"
                type="number"
                inputMode="numeric"
                min="1"
                step="500"
                placeholder="0"
                value={form.amount}
                onChange={(event) => setField('amount', event.target.value)}
              />
            </div>
          </Field>
          <Field label="Metode Bayar" htmlFor="expense-method" required error={errors.method}>
            <select
              id="expense-method"
              className="input"
              value={form.method}
              onChange={(event) => setField('method', event.target.value)}
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* ------------------------------ Halaman utama ----------------------------- */

export default function FinancePage({ db, setDb, notify }) {
  const { orders, manualIncomes, expenses } = db;
  const now = new Date();
  const monthRange = getMonthRange(now);
  const [period, setPeriod] = useState('month');
  const [customFrom, setCustomFrom] = useState(monthRange.startKey);
  const [customTo, setCustomTo] = useState(todayKey());
  const [tab, setTab] = useState('income');
  const [incomeSearch, setIncomeSearch] = useState('');
  const [expenseSearch, setExpenseSearch] = useState('');
  const [incomeModal, setIncomeModal] = useState(null);
  const [expenseModal, setExpenseModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const range = useMemo(
    () => getPeriodRange(period, { from: customFrom, to: customTo }),
    [period, customFrom, customTo],
  );

  const cashflow = useMemo(
    () => buildCashflow(orders, manualIncomes, expenses, range.startKey, range.endKey),
    [orders, manualIncomes, expenses, range.startKey, range.endKey],
  );

  const filteredIncome = useMemo(() => {
    const query = incomeSearch.trim().toLowerCase();
    if (!query) return cashflow.incomeEntries;
    return cashflow.incomeEntries.filter((entry) =>
      [entry.description, entry.category, entry.method, entry.receiptNo, entry.date].join(' ').toLowerCase().includes(query),
    );
  }, [cashflow.incomeEntries, incomeSearch]);

  const filteredExpenses = useMemo(() => {
    const query = expenseSearch.trim().toLowerCase();
    if (!query) return cashflow.expenseEntries;
    return cashflow.expenseEntries.filter((entry) =>
      [entry.description, entry.category, entry.method, entry.date].join(' ').toLowerCase().includes(query),
    );
  }, [cashflow.expenseEntries, expenseSearch]);

  const incomeShownTotal = filteredIncome.reduce((sum, entry) => sum + entry.amount, 0);
  const expenseShownTotal = filteredExpenses.reduce((sum, entry) => sum + entry.amount, 0);
  const net = cashflow.net;
  const margin = cashflow.totalIncome > 0 ? (net / cashflow.totalIncome) * 100 : 0;
  const hasChartData = cashflow.totalIncome !== 0 || cashflow.totalExpense !== 0;

  const openIncomeModal = (mode, item = null) => setIncomeModal({ mode, item });
  const openExpenseModal = (mode, item = null) => setExpenseModal({ mode, item });

  const handleSaveIncome = (data) => {
    if (incomeModal.mode === 'edit') {
      setDb((previous) => ({
        ...previous,
        manualIncomes: previous.manualIncomes.map((income) =>
          income.id === incomeModal.item.id ? { ...income, ...data } : income,
        ),
      }));
      notify('Pemasukan lain berhasil diperbarui.');
    } else {
      const newIncome = { id: makeId('inc'), ...data };
      setDb((previous) => ({ ...previous, manualIncomes: [newIncome, ...previous.manualIncomes] }));
      notify(`Pemasukan ${formatRupiah(data.amount)} berhasil dicatat.`);
    }
    setIncomeModal(null);
  };

  const handleSaveExpense = (data) => {
    if (expenseModal.mode === 'edit') {
      setDb((previous) => ({
        ...previous,
        expenses: previous.expenses.map((expense) =>
          expense.id === expenseModal.item.id ? { ...expense, ...data } : expense,
        ),
      }));
      notify('Pengeluaran berhasil diperbarui.');
    } else {
      const newExpense = { id: makeId('exp'), createdAt: new Date().toISOString(), ...data };
      setDb((previous) => ({ ...previous, expenses: [newExpense, ...previous.expenses] }));
      notify(`Pengeluaran ${formatRupiah(data.amount)} berhasil dicatat.`);
    }
    setExpenseModal(null);
  };

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'expense') {
      setDb((previous) => ({
        ...previous,
        expenses: previous.expenses.filter((expense) => expense.id !== deleteTarget.item.id),
      }));
      notify('Pengeluaran telah dihapus.');
    } else {
      setDb((previous) => ({
        ...previous,
        manualIncomes: previous.manualIncomes.filter((income) => income.id !== deleteTarget.item.id),
      }));
      notify('Pemasukan lain telah dihapus.');
    }
    setDeleteTarget(null);
  };

  const handleExport = () => {
    const totalRows = cashflow.incomeEntries.length + cashflow.expenseEntries.length;
    if (totalRows === 0) {
      notify('Tidak ada transaksi keuangan pada periode ini untuk diekspor.', 'info');
      return;
    }
    const { headers, rows } = getFinanceCsvData(cashflow.incomeEntries, cashflow.expenseEntries);
    downloadCsv(`keuangan-shoecare-${range.startKey}_${range.endKey}.csv`, headers, rows);
    notify(`${rows.length} transaksi berhasil diekspor ke CSV.`);
  };

  const deleteMessage = deleteTarget
    ? deleteTarget.type === 'expense'
      ? `Pengeluaran “${deleteTarget.item.description}” sebesar ${formatRupiah(deleteTarget.item.amount)} akan dihapus permanen.`
      : `Pemasukan “${deleteTarget.item.description}” sebesar ${formatRupiah(deleteTarget.item.amount)} akan dihapus permanen.`
    : '';

  return (
    <div className="page-stack">
      <PageHeader
        title="Keuangan"
        subtitle="Catat uang masuk dan keluar, lalu lihat laba bersih toko."
        actions={
          <button type="button" className="btn btn-outline" onClick={handleExport}>
            <Download size={16} />
            Export CSV
          </button>
        }
      />

      <section className="card period-card">
        <div className="period-row">
          <div className="filter-chips" role="group" aria-label="Rentang tanggal rekap">
            {PERIOD_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`filter-chip ${period === option.id ? 'active' : ''}`}
                onClick={() => setPeriod(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
          {period === 'custom' && (
            <div className="period-custom">
              <input
                type="date"
                className="input"
                value={customFrom}
                max={customTo || undefined}
                onChange={(event) => setCustomFrom(event.target.value)}
                aria-label="Tanggal mulai"
              />
              <span>s.d.</span>
              <input
                type="date"
                className="input"
                value={customTo}
                min={customFrom || undefined}
                onChange={(event) => setCustomTo(event.target.value)}
                aria-label="Tanggal akhir"
              />
            </div>
          )}
          <div className="period-label">
            <CalendarDays size={16} />
            <span>{range.label}</span>
          </div>
        </div>
      </section>

      <section className="finance-summary-grid" aria-label="Rekap arus kas">
        <article className="summary-card">
          <div className="summary-top">
            <TrendingUp size={15} />
            <span>Pemasukan</span>
          </div>
          <strong>{formatRupiah(cashflow.totalIncome)}</strong>
          <small>{cashflow.incomeEntries.length} transaksi masuk pada periode ini</small>
        </article>
        <article className="summary-card">
          <div className="summary-top">
            <TrendingDown size={15} />
            <span>Pengeluaran</span>
          </div>
          <strong>{formatRupiah(cashflow.totalExpense)}</strong>
          <small>{cashflow.expenseEntries.length} transaksi keluar pada periode ini</small>
        </article>
        <article className="summary-card summary-key">
          <div className="summary-top">
            <span>Laba bersih</span>
          </div>
          <strong className={net < 0 ? 'is-negative' : ''}>{formatRupiah(net)}</strong>
          <small>Margin {formatPercent(margin)} dari total pemasukan</small>
        </article>
      </section>

      <section className="card chart-card">
        <div className="card-head">
          <div>
            <h2>Grafik arus kas</h2>
            <p>Perbandingan pemasukan dan pengeluaran · {range.label}</p>
          </div>
          <div className="chart-legend" aria-hidden="true">
            <span>
              <i className="legend-dot legend-income" />
              Pemasukan
            </span>
            <span>
              <i className="legend-dot legend-expense" />
              Pengeluaran
            </span>
          </div>
        </div>
        {hasChartData ? (
          <CashflowChart buckets={cashflow.buckets} />
        ) : (
          <EmptyState
            compact
            icon={TrendingUp}
            title="Belum ada arus kas"
            text="Pemasukan dari order dan pengeluaran yang dicatat akan muncul sebagai grafik di sini."
          />
        )}
      </section>

      <section className="card table-card finance-table-card">
        <div className="finance-tabs-row">
          <div className="tabs" role="tablist" aria-label="Jenis transaksi keuangan">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'income'}
              className={`tab ${tab === 'income' ? 'active' : ''}`}
              onClick={() => setTab('income')}
            >
              Pemasukan
              <span>{cashflow.incomeEntries.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'expense'}
              className={`tab ${tab === 'expense' ? 'active' : ''}`}
              onClick={() => setTab('expense')}
            >
              Pengeluaran
              <span>{cashflow.expenseEntries.length}</span>
            </button>
          </div>
          <div className="finance-toolbar">
            {tab === 'income' ? (
              <SearchInput
                value={incomeSearch}
                onChange={setIncomeSearch}
                placeholder="Cari pemasukan..."
                ariaLabel="Cari pemasukan"
              />
            ) : (
              <SearchInput
                value={expenseSearch}
                onChange={setExpenseSearch}
                placeholder="Cari pengeluaran..."
                ariaLabel="Cari pengeluaran"
              />
            )}
            {tab === 'income' ? (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openIncomeModal('create')}>
                <Plus size={16} />
                Pemasukan Lain
              </button>
            ) : (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => openExpenseModal('create')}>
                <Plus size={16} />
                Catat Pengeluaran
              </button>
            )}
          </div>
        </div>

        {tab === 'income' ? (
          filteredIncome.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title={cashflow.incomeEntries.length === 0 ? 'Belum ada pemasukan' : 'Pemasukan tidak ditemukan'}
              text={
                cashflow.incomeEntries.length === 0
                  ? 'Pembayaran dari order (DP/pelunasan) otomatis tercatat di sini sesuai tanggal pembayaran.'
                  : 'Coba kata kunci lain atau kosongkan pencarian.'
              }
              action={
                cashflow.incomeEntries.length === 0 ? (
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => openIncomeModal('create')}>
                    <Plus size={16} />
                    Tambah Pemasukan Lain
                  </button>
                ) : (
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setIncomeSearch('')}>
                    Hapus Pencarian
                  </button>
                )
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Keterangan</th>
                    <th>Kategori</th>
                    <th>Metode</th>
                    <th className="align-right">Nominal</th>
                    <th className="align-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIncome.map((entry) => (
                    <tr key={entry.id}>
                      <td data-label="Tanggal">
                        <span className="cell-strong">{formatDateShort(entry.date)}</span>
                      </td>
                      <td data-label="Keterangan">
                        <span className="cell-strong">{entry.description}</span>
                        <span className="cell-sub">
                          {entry.source === 'order' ? `Otomatis dari order ${entry.receiptNo}` : 'Pemasukan manual'}
                        </span>
                      </td>
                      <td data-label="Kategori">
                        <span className={`category-pill ${entry.isAdjustment ? 'category-adjust' : ''}`}>{entry.category}</span>
                      </td>
                      <td data-label="Metode">{entry.method}</td>
                      <td data-label="Nominal" className={`align-right ${entry.amount < 0 ? 'text-danger' : 'text-success'}`}>
                        <span className="cell-strong amount-cell">
                          {entry.amount < 0 ? '' : '+'}
                          {formatRupiah(entry.amount)}
                        </span>
                      </td>
                      <td data-label="Aksi" className="align-right">
                        {entry.source === 'manual' ? (
                          <div className="table-actions">
                            <button
                              type="button"
                              className="icon-btn icon-btn-soft"
                              onClick={() => openIncomeModal('edit', manualIncomes.find((income) => income.id === entry.manualId))}
                              title="Edit pemasukan"
                              aria-label="Edit pemasukan"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              type="button"
                              className="icon-btn icon-btn-soft icon-btn-danger"
                              onClick={() => setDeleteTarget({ type: 'income', item: manualIncomes.find((income) => income.id === entry.manualId) })}
                              title="Hapus pemasukan"
                              aria-label="Hapus pemasukan"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ) : (
                          <span className="muted-dash" title="Pemasukan otomatis dari order dikelola dari halaman Order">
                            Otomatis
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr>
                    <td colSpan={4}>Total pemasukan {incomeSearch.trim() ? '(sesuai pencarian)' : 'pada periode ini'}</td>
                    <td className="align-right">{formatRupiah(incomeShownTotal)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )
        ) : filteredExpenses.length === 0 ? (
          <EmptyState
            icon={TrendingDown}
            title={cashflow.expenseEntries.length === 0 ? 'Belum ada pengeluaran' : 'Pengeluaran tidak ditemukan'}
            text={
              cashflow.expenseEntries.length === 0
                ? 'Catat biaya operasional seperti cleaner, listrik, sewa, atau gaji agar laba bersih akurat.'
                : 'Coba kata kunci lain atau kosongkan pencarian.'
            }
            action={
              cashflow.expenseEntries.length === 0 ? (
                <button type="button" className="btn btn-primary btn-sm" onClick={() => openExpenseModal('create')}>
                  <Plus size={16} />
                  Catat Pengeluaran
                </button>
              ) : (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setExpenseSearch('')}>
                  Hapus Pencarian
                </button>
              )
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Keterangan</th>
                  <th>Kategori</th>
                  <th>Metode</th>
                  <th className="align-right">Nominal</th>
                  <th className="align-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredExpenses.map((entry) => (
                  <tr key={entry.id}>
                    <td data-label="Tanggal">
                      <span className="cell-strong">{formatDateShort(entry.date)}</span>
                    </td>
                    <td data-label="Keterangan">
                      <span className="cell-strong">{entry.description}</span>
                    </td>
                    <td data-label="Kategori">
                      <span className="category-pill category-expense">{entry.category}</span>
                    </td>
                    <td data-label="Metode">{entry.method}</td>
                    <td data-label="Nominal" className="align-right">
                      <span className="cell-strong text-danger amount-cell">-{formatRupiah(entry.amount)}</span>
                    </td>
                    <td data-label="Aksi" className="align-right">
                      <div className="table-actions">
                        <button
                          type="button"
                          className="icon-btn icon-btn-soft"
                          onClick={() => openExpenseModal('edit', expenses.find((expense) => expense.id === entry.id))}
                          title="Edit pengeluaran"
                          aria-label="Edit pengeluaran"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-soft icon-btn-danger"
                          onClick={() => setDeleteTarget({ type: 'expense', item: entry })}
                          title="Hapus pengeluaran"
                          aria-label="Hapus pengeluaran"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4}>Total pengeluaran {expenseSearch.trim() ? '(sesuai pencarian)' : 'pada periode ini'}</td>
                  <td className="align-right">{formatRupiah(expenseShownTotal)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      {incomeModal && (
        <IncomeFormModal modal={incomeModal} onClose={() => setIncomeModal(null)} onSave={handleSaveIncome} />
      )}
      {expenseModal && (
        <ExpenseFormModal modal={expenseModal} onClose={() => setExpenseModal(null)} onSave={handleSaveExpense} />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget?.type === 'expense' ? 'Hapus pengeluaran ini?' : 'Hapus pemasukan ini?'}
        message={deleteMessage}
        confirmLabel="Ya, Hapus"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
