import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Info,
  Printer,
  Save,
  User,
} from 'lucide-react';
import {
  MATERIAL_OPTIONS,
  PAYMENT_METHODS,
  PAYMENT_STATUS_META,
  SERVICE_OPTIONS,
} from '../lib/constants';
import {
  addDays,
  formatDateShort,
  formatRupiah,
  isValidWhatsApp,
  normalizePhone,
  toDateKey,
} from '../lib/format';
import { getServiceDefaults } from '../lib/domain';
import { Field, PageHeader } from '../components/ui';
import ReceiptModal from '../components/ReceiptModal';

function buildEmptyForm() {
  const defaultService = SERVICE_OPTIONS[0];
  return {
    selectedCustomerId: '',
    customerName: '',
    whatsapp: '',
    brand: '',
    color: '',
    size: '',
    material: MATERIAL_OPTIONS[0],
    condition: '',
    serviceType: defaultService.type,
    serviceName: '',
    price: String(defaultService.price),
    estimatedDone: toDateKey(addDays(new Date(), defaultService.days)),
    paymentStatus: 'belum',
    paymentAmount: '',
    paymentMethod: 'Tunai',
  };
}

export default function NewOrderPage({ orders, settings, onCreate, onNavigate }) {
  const [form, setForm] = useState(buildEmptyForm);
  const [errors, setErrors] = useState({});
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [lastOrder, setLastOrder] = useState(null);
  const formRef = useRef(null);

  const customers = useMemo(() => {
    const map = new Map();
    [...orders]
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .forEach((item) => {
        const key = normalizePhone(item.whatsapp);
        if (!key) return;
        if (!map.has(key)) map.set(key, { id: key, name: item.customerName, whatsapp: item.whatsapp, count: 0 });
        map.get(key).count += 1;
      });
    return Array.from(map.values());
  }, [orders]);

  const priceNumber = Number(form.price) || 0;
  const paidAmount =
    form.paymentStatus === 'lunas'
      ? Math.max(0, priceNumber)
      : form.paymentStatus === 'dp'
        ? Math.max(0, Math.min(Number(form.paymentAmount) || 0, Math.max(0, priceNumber)))
        : 0;
  const remaining = Math.max(0, priceNumber - paidAmount);

  const selectedService = SERVICE_OPTIONS.find((service) => service.type === form.serviceType) || SERVICE_OPTIONS[0];
  const serviceLabel = form.serviceType === 'Kustom' ? form.serviceName.trim() || 'Layanan Kustom' : form.serviceType;
  const shoeSummary = [form.brand.trim(), form.color.trim()].filter(Boolean).join(' ');
  const shoeMeta = [
    form.size.trim() ? `Uk. ${form.size.trim()}` : '',
    form.size.trim() || form.brand.trim() ? form.material : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const setField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const clearErrors = (...fields) => {
    setErrors((previous) => {
      if (!fields.some((field) => previous[field])) return previous;
      const next = { ...previous };
      fields.forEach((field) => delete next[field]);
      return next;
    });
  };

  const handleCustomerSelect = (id) => {
    if (!id) {
      setForm((previous) => ({ ...previous, selectedCustomerId: '' }));
      return;
    }
    const customer = customers.find((item) => item.id === id);
    if (!customer) return;
    setForm((previous) => ({
      ...previous,
      selectedCustomerId: id,
      customerName: customer.name,
      whatsapp: customer.whatsapp,
    }));
    clearErrors('customerName', 'whatsapp');
  };

  const handleServiceChange = (serviceType) => {
    const defaults = getServiceDefaults(serviceType);
    const isCustom = serviceType === 'Kustom';
    setForm((previous) => ({
      ...previous,
      serviceType,
      serviceName: isCustom ? previous.serviceName : '',
      price: isCustom ? '' : String(defaults.price),
      estimatedDone: toDateKey(addDays(new Date(), defaults.days)),
    }));
    clearErrors('serviceName', 'price', 'estimatedDone');
  };

  const setHalfDp = (ratio) => {
    if (priceNumber <= 0) return;
    setField('paymentAmount', String(Math.max(1, Math.round(priceNumber * ratio))));
  };

  const resetForm = () => {
    setForm(buildEmptyForm());
    setErrors({});
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedName = form.customerName.trim();
    const trimmedPhone = form.whatsapp.trim();

    if (!trimmedName) nextErrors.customerName = 'Nama pelanggan wajib diisi.';
    if (!trimmedPhone) nextErrors.whatsapp = 'Nomor WhatsApp wajib diisi.';
    else if (!isValidWhatsApp(trimmedPhone)) nextErrors.whatsapp = 'Nomor WhatsApp tidak valid. Contoh: 081234567890.';

    if (!form.brand.trim()) nextErrors.brand = 'Merek sepatu wajib diisi.';
    if (!form.color.trim()) nextErrors.color = 'Warna sepatu wajib diisi.';
    if (!String(form.size).trim()) nextErrors.size = 'Ukuran wajib diisi.';
    if (form.serviceType === 'Kustom' && !form.serviceName.trim()) {
      nextErrors.serviceName = 'Nama layanan kustom wajib diisi.';
    }
    if (form.price === '' || !Number.isFinite(priceNumber) || priceNumber <= 0) {
      nextErrors.price = 'Harga layanan harus lebih dari Rp 0.';
    }
    if (!form.estimatedDone) nextErrors.estimatedDone = 'Estimasi tanggal selesai wajib diisi.';
    else if (form.estimatedDone < toDateKey(new Date())) {
      nextErrors.estimatedDone = 'Estimasi tidak boleh sebelum hari ini.';
    }
    if (form.paymentStatus === 'dp') {
      const dp = Number(form.paymentAmount);
      if (form.paymentAmount === '' || !Number.isFinite(dp) || dp <= 0) {
        nextErrors.paymentAmount = 'Jumlah DP wajib diisi dan lebih dari Rp 0.';
      } else if (priceNumber > 0 && dp >= priceNumber) {
        nextErrors.paymentAmount = 'DP harus lebih kecil dari total biaya. Gunakan Lunas bila dibayar penuh.';
      }
    }
    return nextErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      window.requestAnimationFrame(() => {
        formRef.current?.querySelector('.has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    const order = onCreate({
      customerName: form.customerName.trim(),
      whatsapp: form.whatsapp.trim(),
      shoe: {
        brand: form.brand.trim(),
        color: form.color.trim(),
        size: String(form.size).trim(),
        material: form.material,
        condition: form.condition.trim(),
      },
      serviceType: form.serviceType,
      serviceName: form.serviceType === 'Kustom' ? form.serviceName.trim() : form.serviceType,
      price: Math.round(priceNumber),
      estimatedDone: form.estimatedDone,
      paymentStatus: form.paymentStatus,
      paymentAmount: paidAmount,
      paymentMethod: form.paymentMethod,
    });

    if (!order) return;
    setLastOrder(order);
    setReceiptOrder(order);
    resetForm();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <div className="page-stack">
      <PageHeader
        title="Buat Pesanan"
        subtitle="Catat pesanan baru di meja kasir. Nomor nota dibuat otomatis setelah pesanan disimpan."
        actions={
          <button type="button" className="btn btn-outline" onClick={() => onNavigate('orders')}>
            <ArrowLeft size={16} />
            Kembali ke Order
          </button>
        }
      />

      {lastOrder && !receiptOrder && (
        <div className="order-success" role="status">
          <div>
            <CheckCircle2 size={17} aria-hidden="true" />
            <span>
              Order <strong>{lastOrder.receiptNo}</strong> untuk {lastOrder.customerName} tersimpan.
            </span>
          </div>
          <div className="order-success-actions">
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setReceiptOrder(lastOrder)}>
              <Printer size={15} />
              Cetak Nota
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('orders')}>
              Buka Order &amp; Status
            </button>
          </div>
        </div>
      )}

      <form className="new-order-layout" onSubmit={handleSubmit} noValidate ref={formRef}>
        <div className="new-order-main">
          {hasErrors && (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} />
              <span>Periksa kembali data yang ditandai merah sebelum menyimpan.</span>
            </div>
          )}

          {/* 1. Pelanggan */}
          <section className="new-order-section">
            <div className="new-order-section-head">
              <span className="step-num">01</span>
              <div>
                <h2>Pelanggan</h2>
                <p>Pelanggan lama terisi otomatis. Pelanggan baru tersimpan berdasarkan nomor WhatsApp.</p>
              </div>
            </div>
            <div className="form-grid">
              {customers.length > 0 && (
                <Field label="Pelanggan lama" htmlFor="order-customer-select" className="span-2">
                  <select
                    id="order-customer-select"
                    className="input"
                    value={form.selectedCustomerId}
                    onChange={(event) => handleCustomerSelect(event.target.value)}
                  >
                    <option value="">Pelanggan baru</option>
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} · {customer.whatsapp} ({customer.count}x order)
                      </option>
                    ))}
                  </select>
                </Field>
              )}
              <Field label="Nama pelanggan" htmlFor="order-name" required error={errors.customerName}>
                <input
                  id="order-name"
                  type="text"
                  className="input"
                  placeholder="Contoh: Rizky Pratama"
                  value={form.customerName}
                  onChange={(event) => setField('customerName', event.target.value)}
                  autoFocus
                />
              </Field>
              <Field label="Nomor WhatsApp" htmlFor="order-wa" required error={errors.whatsapp} hint="Format 08xx atau 628xx.">
                <input
                  id="order-wa"
                  type="tel"
                  inputMode="tel"
                  className="input"
                  placeholder="081234567890"
                  value={form.whatsapp}
                  onChange={(event) => setField('whatsapp', event.target.value)}
                  maxLength={20}
                />
              </Field>
            </div>
          </section>

          {/* 2. Sepatu */}
          <section className="new-order-section">
            <div className="new-order-section-head">
              <span className="step-num">02</span>
              <div>
                <h2>Detail sepatu</h2>
                <p>Catat identitas sepatu dan kondisi awal saat diterima.</p>
              </div>
            </div>
            <div className="form-grid">
              <Field label="Merek" htmlFor="order-brand" required error={errors.brand}>
                <input
                  id="order-brand"
                  type="text"
                  className="input"
                  placeholder="Contoh: Nike, Adidas, Vans"
                  value={form.brand}
                  onChange={(event) => setField('brand', event.target.value)}
                />
              </Field>
              <Field label="Warna" htmlFor="order-color" required error={errors.color}>
                <input
                  id="order-color"
                  type="text"
                  className="input"
                  placeholder="Contoh: putih abu"
                  value={form.color}
                  onChange={(event) => setField('color', event.target.value)}
                />
              </Field>
              <Field label="Ukuran" htmlFor="order-size" required error={errors.size}>
                <input
                  id="order-size"
                  type="text"
                  inputMode="decimal"
                  className="input"
                  placeholder="Contoh: 42"
                  maxLength={6}
                  value={form.size}
                  onChange={(event) => setField('size', event.target.value)}
                />
              </Field>
              <Field label="Jenis bahan" htmlFor="order-material" required>
                <select
                  id="order-material"
                  className="input"
                  value={form.material}
                  onChange={(event) => setField('material', event.target.value)}
                >
                  {MATERIAL_OPTIONS.map((material) => (
                    <option key={material} value={material}>
                      {material}
                    </option>
                  ))}
                </select>
              </Field>
              <Field
                label="Catatan kondisi awal"
                htmlFor="order-condition"
                className="span-2"
                hint="Opsional. Tulis minus, lecet, noda, atau keluhan lain dari pelanggan."
              >
                <textarea
                  id="order-condition"
                  className="input textarea"
                  rows={2}
                  placeholder="Contoh: ada lecet di tumit kanan, sol bawah kotor"
                  value={form.condition}
                  onChange={(event) => setField('condition', event.target.value)}
                />
              </Field>
            </div>
          </section>

          {/* 3. Layanan */}
          <section className="new-order-section">
            <div className="new-order-section-head">
              <span className="step-num">03</span>
              <div>
                <h2>Layanan dan estimasi</h2>
                <p>Pilih layanan. Harga dan estimasi terisi otomatis dan masih bisa diubah.</p>
              </div>
            </div>
            <div className="service-grid" role="group" aria-label="Pilihan layanan">
              {SERVICE_OPTIONS.map((service) => {
                const active = form.serviceType === service.type;
                return (
                  <button
                    key={service.type}
                    type="button"
                    className={`service-option ${active ? 'active' : ''}`}
                    onClick={() => handleServiceChange(service.type)}
                    aria-pressed={active}
                  >
                    <strong>{service.type}</strong>
                    <span className="service-price">
                      {service.price > 0 ? formatRupiah(service.price) : 'Harga sendiri'}
                    </span>
                    <small>{service.description}</small>
                    <span className="service-days">Estimasi {service.days} hari</span>
                  </button>
                );
              })}
            </div>
            <div className="form-grid" style={{ marginTop: 12 }}>
              {form.serviceType === 'Kustom' && (
                <Field label="Nama layanan kustom" htmlFor="order-service-name" required error={errors.serviceName} className="span-2">
                  <input
                    id="order-service-name"
                    type="text"
                    className="input"
                    placeholder="Contoh: Repaint + Unyellowing"
                    value={form.serviceName}
                    onChange={(event) => setField('serviceName', event.target.value)}
                  />
                </Field>
              )}
              <Field label="Harga layanan" htmlFor="order-price" required error={errors.price}>
                <div className="input-prefix">
                  <span>Rp</span>
                  <input
                    id="order-price"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="500"
                    value={form.price}
                    onChange={(event) => setField('price', event.target.value)}
                  />
                </div>
              </Field>
              <Field
                label="Estimasi selesai"
                htmlFor="order-estimate"
                required
                error={errors.estimatedDone}
                hint="Tidak boleh sebelum hari ini."
              >
                <input
                  id="order-estimate"
                  type="date"
                  className="input"
                  value={form.estimatedDone}
                  min={toDateKey(new Date())}
                  onChange={(event) => setField('estimatedDone', event.target.value)}
                />
              </Field>
            </div>
          </section>

          {/* 4. Pembayaran */}
          <section className="new-order-section">
            <div className="new-order-section-head">
              <span className="step-num">04</span>
              <div>
                <h2>Pembayaran</h2>
                <p>Uang yang dicatat di sini langsung masuk ke tab Keuangan.</p>
              </div>
            </div>
            <div className="form-grid">
              <div className="field span-2">
                <span className="field-label-static">Status pembayaran</span>
                <div className="segmented" role="group" aria-label="Status pembayaran">
                  {Object.entries(PAYMENT_STATUS_META).map(([key, meta]) => (
                    <button
                      key={key}
                      type="button"
                      className={`segmented-item ${form.paymentStatus === key ? `active active-${meta.tone}` : ''}`}
                      onClick={() => {
                        setField('paymentStatus', key);
                        if (key !== 'dp') setField('paymentAmount', '');
                      }}
                      aria-pressed={form.paymentStatus === key}
                    >
                      {meta.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.paymentStatus === 'dp' && (
                <Field label="Jumlah DP (Rp)" htmlFor="order-dp" required error={errors.paymentAmount}>
                  <div className="input-prefix">
                    <span>Rp</span>
                    <input
                      id="order-dp"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      step="500"
                      placeholder="Contoh: 30000"
                      value={form.paymentAmount}
                      onChange={(event) => setField('paymentAmount', event.target.value)}
                    />
                  </div>
                  <div className="quick-amounts">
                    <button type="button" onClick={() => setHalfDp(0.3)}>
                      30%
                    </button>
                    <button type="button" onClick={() => setHalfDp(0.5)}>
                      50%
                    </button>
                    {priceNumber > 0 && (
                      <button type="button" onClick={() => setField('paymentAmount', String(Math.max(1, priceNumber - 1000)))}>
                        Kurang Rp 1.000
                      </button>
                    )}
                  </div>
                </Field>
              )}

              {form.paymentStatus !== 'belum' && (
                <div className="field">
                  <span className="field-label-static">Metode bayar</span>
                  <div className="segmented" role="group" aria-label="Metode bayar">
                    {PAYMENT_METHODS.map((method) => (
                      <button
                        key={method}
                        type="button"
                        className={`segmented-item ${form.paymentMethod === method ? 'active' : ''}`}
                        onClick={() => setField('paymentMethod', method)}
                        aria-pressed={form.paymentMethod === method}
                      >
                        {method}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {form.paymentStatus === 'lunas' && (
                <div className="span-2">
                  <div className="pay-note pay-note-success" style={{ marginBottom: 0 }}>
                    <BadgeCheck size={17} />
                    <span>
                      Pembayaran penuh <strong>{formatRupiah(priceNumber)}</strong> dicatat sebagai <strong>Lunas</strong>.
                    </span>
                  </div>
                </div>
              )}
              {form.paymentStatus === 'belum' && (
                <div className="span-2">
                  <div className="pay-note" style={{ marginBottom: 0 }}>
                    <Info size={17} />
                    <span>
                      Belum ada uang masuk. Sisa tagihan pelanggan <strong>{formatRupiah(priceNumber)}</strong>.
                    </span>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>

        <aside className="order-summary" aria-label="Ringkasan pesanan">
          <div className="order-summary-head">
            <h2>Ringkasan</h2>
            <span className="nota-tag">Nota otomatis</span>
          </div>

          <div className="summary-block">
            <span>Pelanggan</span>
            <strong>{form.customerName.trim() || 'Belum diisi'}</strong>
            {form.whatsapp.trim() && <small>{form.whatsapp.trim()}</small>}
          </div>

          <div className="summary-block">
            <span>Sepatu</span>
            <strong>{shoeSummary || 'Belum diisi'}</strong>
            {shoeMeta && <small>{shoeMeta}</small>}
          </div>

          <div className="summary-block">
            <span>Layanan</span>
            <strong>{serviceLabel}</strong>
            <small>Estimasi selesai {formatDateShort(form.estimatedDone)}</small>
          </div>

          <div className="summary-rows">
            <div>
              <span>Total biaya</span>
              <strong>{formatRupiah(priceNumber)}</strong>
            </div>
            <div>
              <span>Dibayar ({PAYMENT_STATUS_META[form.paymentStatus]?.label})</span>
              <strong>{formatRupiah(paidAmount)}</strong>
            </div>
            <div className="summary-total">
              <span>Sisa tagihan</span>
              <strong>{formatRupiah(remaining)}</strong>
            </div>
          </div>

          <div className="summary-actions">
            <button type="submit" className="btn btn-primary btn-block">
              <Save size={16} />
              Simpan &amp; Buat Nota
            </button>
            <button type="button" className="btn btn-ghost btn-block btn-sm" onClick={resetForm}>
              Kosongkan form
            </button>
          </div>
          <p className="summary-note">
            Setelah disimpan, nota digital terbuka untuk dicetak atau dikirim ke WhatsApp pelanggan.
          </p>
        </aside>
      </form>

      <ReceiptModal
        open={Boolean(receiptOrder)}
        order={receiptOrder}
        settings={settings}
        onClose={() => setReceiptOrder(null)}
      />
    </div>
  );
}
