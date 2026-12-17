import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CalendarDays,
  Footprints,
  Info,
  Save,
  Sparkles,
  User,
  Wallet,
} from 'lucide-react';
import {
  MATERIAL_OPTIONS,
  ORDER_STATUSES,
  ORDER_STATUS_META,
  PAYMENT_METHODS,
  PAYMENT_STATUS_META,
  SERVICE_OPTIONS,
} from '../lib/constants';
import {
  addDays,
  formatRupiah,
  isValidWhatsApp,
  normalizePhone,
  todayKey,
  toDateKey,
} from '../lib/format';
import { getPaidAmount, getServiceDefaults } from '../lib/domain';
import { Field, Modal } from './ui';

function buildInitialForm(order) {
  if (order) {
    const lastPayment = [...(order.payments || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0];
    const paid = getPaidAmount(order);
    return {
      selectedCustomerId: '',
      customerName: order.customerName || '',
      whatsapp: order.whatsapp || '',
      brand: order.shoe?.brand || '',
      color: order.shoe?.color || '',
      size: order.shoe?.size || '',
      material: order.shoe?.material || MATERIAL_OPTIONS[0],
      condition: order.shoe?.condition || '',
      serviceType: order.serviceType || 'Fast Clean',
      serviceName: order.serviceName || '',
      price: String(order.price ?? ''),
      estimatedDone: order.estimatedDone || todayKey(),
      status: order.status || 'antre',
      paymentStatus: order.paymentStatus || 'belum',
      paymentAmount: order.paymentStatus === 'dp' ? String(paid) : '',
      paymentMethod: lastPayment?.method || 'Tunai',
    };
  }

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
    status: 'antre',
    paymentStatus: 'belum',
    paymentAmount: '',
    paymentMethod: 'Tunai',
  };
}

export default function OrderFormModal({ open, onClose, onSubmit, order, orders = [] }) {
  const isEdit = Boolean(order);
  const [form, setForm] = useState(() => buildInitialForm(order));
  const [errors, setErrors] = useState({});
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

  useEffect(() => {
    if (!open) return;
    setForm(buildInitialForm(order));
    setErrors({});
  }, [open, order]);

  const priceNumber = Number(form.price) || 0;
  const oldPaid = isEdit ? getPaidAmount(order) : 0;
  const newPaid =
    form.paymentStatus === 'lunas'
      ? Math.max(0, priceNumber)
      : form.paymentStatus === 'dp'
        ? Math.max(0, Math.min(Number(form.paymentAmount) || 0, Math.max(0, priceNumber)))
        : 0;
  const remaining = Math.max(0, priceNumber - newPaid);

  const setField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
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
    setErrors((previous) => {
      const next = { ...previous };
      delete next.customerName;
      delete next.whatsapp;
      return next;
    });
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
    setErrors((previous) => {
      const next = { ...previous };
      delete next.serviceName;
      delete next.price;
      delete next.estimatedDone;
      return next;
    });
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
    if (!form.material) nextErrors.material = 'Jenis bahan wajib dipilih.';
    if (form.serviceType === 'Kustom' && !form.serviceName.trim()) {
      nextErrors.serviceName = 'Nama layanan kustom wajib diisi.';
    }

    if (form.price === '' || !Number.isFinite(priceNumber) || priceNumber <= 0) {
      nextErrors.price = 'Harga layanan harus lebih dari Rp 0.';
    }

    const minimumEstimate = isEdit ? toDateKey(order.createdAt) : todayKey();
    if (!form.estimatedDone) nextErrors.estimatedDone = 'Estimasi tanggal selesai wajib diisi.';
    else if (form.estimatedDone < minimumEstimate) {
      nextErrors.estimatedDone = isEdit
        ? 'Estimasi tidak boleh sebelum tanggal order dibuat.'
        : 'Estimasi tidak boleh sebelum hari ini.';
    }

    if (isEdit && !ORDER_STATUS_META[form.status]) nextErrors.status = 'Status pengerjaan tidak valid.';

    if (form.paymentStatus === 'dp') {
      const dp = Number(form.paymentAmount);
      if (form.paymentAmount === '' || !Number.isFinite(dp) || dp <= 0) {
        nextErrors.paymentAmount = 'Jumlah DP wajib diisi dan lebih dari Rp 0.';
      } else if (priceNumber > 0 && dp >= priceNumber) {
        nextErrors.paymentAmount = 'DP harus lebih kecil dari total biaya. Gunakan status Lunas bila dibayar penuh.';
      }
    }

    if (form.paymentStatus !== 'belum' && !PAYMENT_METHODS.includes(form.paymentMethod)) {
      nextErrors.paymentMethod = 'Metode pembayaran wajib dipilih.';
    }

    return nextErrors;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      window.requestAnimationFrame(() => {
        const firstError = formRef.current?.querySelector('.has-error');
        firstError?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    onSubmit({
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
      status: form.status,
      paymentStatus: form.paymentStatus,
      paymentAmount: newPaid,
      paymentMethod: form.paymentMethod,
    });
  };

  const setHalfDp = (ratio) => {
    if (priceNumber <= 0) return;
    setField('paymentAmount', String(Math.max(1, Math.round(priceNumber * ratio))));
  };

  const generalError = Object.keys(errors).length > 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Order' : 'Buat Order Baru'}
      subtitle={
        isEdit
          ? `Perbarui data order ${order.receiptNo}. Nomor nota tidak berubah.`
          : 'Nomor nota dibuat otomatis setelah order disimpan.'
      }
      size="lg"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="order-form" className="btn btn-primary">
            <Save size={17} />
            {isEdit ? 'Simpan Perubahan' : 'Simpan Order'}
          </button>
        </>
      }
    >
      <form id="order-form" ref={formRef} className="form-stack" onSubmit={handleSubmit} noValidate>
        {generalError && (
          <div className="form-alert" role="alert">
            <AlertCircle size={18} />
            <span>Periksa kembali data yang ditandai merah sebelum menyimpan.</span>
          </div>
        )}

        {/* 1. Pelanggan */}
        <section className="form-section">
          <div className="form-section-head">
            <div className="form-section-icon">
              <User size={18} />
            </div>
            <div>
              <h3>Data Pelanggan</h3>
              <p>Pelanggan otomatis tersimpan di database berdasarkan nomor WhatsApp.</p>
            </div>
          </div>
          <div className="form-grid">
            {!isEdit && customers.length > 0 && (
              <Field label="Pelanggan Lama (opsional)" htmlFor="order-customer-select" className="span-2" hint="Pilih untuk mengisi nama & nomor WhatsApp secara otomatis.">
                <select
                  id="order-customer-select"
                  className="input"
                  value={form.selectedCustomerId}
                  onChange={(event) => handleCustomerSelect(event.target.value)}
                >
                  <option value="">— Pelanggan baru —</option>
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} · {customer.whatsapp} ({customer.count}x order)
                    </option>
                  ))}
                </select>
              </Field>
            )}
            <Field label="Nama Pelanggan" htmlFor="order-name" required error={errors.customerName}>
              <input
                id="order-name"
                type="text"
                className="input"
                placeholder="Contoh: Rizky Pratama"
                value={form.customerName}
                onChange={(event) => setField('customerName', event.target.value)}
                autoFocus={!isEdit}
              />
            </Field>
            <Field label="Nomor WhatsApp" htmlFor="order-wa" required error={errors.whatsapp} hint="Gunakan format 08xx atau 628xx.">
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

        {/* 2. Detail sepatu */}
        <section className="form-section">
          <div className="form-section-head">
            <div className="form-section-icon">
              <Footprints size={18} />
            </div>
            <div>
              <h3>Detail Sepatu</h3>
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
                placeholder="Contoh: White/Grey"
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
            <Field label="Jenis Bahan" htmlFor="order-material" required error={errors.material}>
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
              label="Catatan Kondisi Awal"
              htmlFor="order-condition"
              className="span-2"
              hint="Opsional. Tuliskan minus, lecet, noda, atau keluhan lain dari pelanggan."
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

        {/* 3. Layanan & harga */}
        <section className="form-section">
          <div className="form-section-head">
            <div className="form-section-icon">
              <Sparkles size={18} />
            </div>
            <div>
              <h3>Layanan & Estimasi</h3>
              <p>Pilih layanan. Harga dan estimasi terisi otomatis dan masih bisa diubah.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Jenis Layanan" htmlFor="order-service" required error={errors.serviceType}>
              <select
                id="order-service"
                className="input"
                value={form.serviceType}
                onChange={(event) => handleServiceChange(event.target.value)}
              >
                {SERVICE_OPTIONS.map((service) => (
                  <option key={service.type} value={service.type}>
                    {service.type === 'Kustom' ? 'Kustom (nama & harga sendiri)' : `${service.type} — ${formatRupiah(service.price)}`}
                  </option>
                ))}
              </select>
            </Field>
            {form.serviceType === 'Kustom' ? (
              <Field label="Nama Layanan Kustom" htmlFor="order-service-name" required error={errors.serviceName}>
                <input
                  id="order-service-name"
                  type="text"
                  className="input"
                  placeholder="Contoh: Repaint + Ungyellowing"
                  value={form.serviceName}
                  onChange={(event) => setField('serviceName', event.target.value)}
                />
              </Field>
            ) : (
              <Field label="Harga Layanan" htmlFor="order-price" required error={errors.price}>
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
            )}
            {form.serviceType === 'Kustom' && (
              <Field label="Harga Layanan" htmlFor="order-price" required error={errors.price}>
                <div className="input-prefix">
                  <span>Rp</span>
                  <input
                    id="order-price"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="500"
                    placeholder="0"
                    value={form.price}
                    onChange={(event) => setField('price', event.target.value)}
                  />
                </div>
              </Field>
            )}
            <Field
              label="Estimasi Selesai"
              htmlFor="order-estimate"
              required
              error={errors.estimatedDone}
              hint={isEdit ? 'Tidak boleh sebelum tanggal order dibuat.' : 'Tidak boleh sebelum hari ini.'}
            >
              <input
                id="order-estimate"
                type="date"
                className="input"
                value={form.estimatedDone}
                min={isEdit ? toDateKey(order.createdAt) : todayKey()}
                onChange={(event) => setField('estimatedDone', event.target.value)}
              />
            </Field>
            {isEdit && (
              <Field label="Status Pengerjaan" htmlFor="order-status" required error={errors.status}>
                <select
                  id="order-status"
                  className="input"
                  value={form.status}
                  onChange={(event) => setField('status', event.target.value)}
                >
                  {ORDER_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {ORDER_STATUS_META[status].label}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        </section>

        {/* 4. Pembayaran */}
        <section className="form-section">
          <div className="form-section-head">
            <div className="form-section-icon">
              <Wallet size={18} />
            </div>
            <div>
              <h3>Pembayaran</h3>
              <p>Pembayaran yang tercatat otomatis masuk ke tab Keuangan.</p>
            </div>
          </div>
          <div className="form-grid">
            <div className="field span-2">
              <span className="field-label-static">Status Pembayaran</span>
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
              {errors.paymentStatus && <span className="field-error">{errors.paymentStatus}</span>}
            </div>

            {form.paymentStatus === 'dp' && (
              <Field label="Jumlah DP / Nominal Dibayar (Rp)" htmlFor="order-dp" required error={errors.paymentAmount}>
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
              <Field label="Metode Bayar" htmlFor="order-method" required error={errors.paymentMethod}>
                <select
                  id="order-method"
                  className="input"
                  value={form.paymentMethod}
                  onChange={(event) => setField('paymentMethod', event.target.value)}
                >
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>
                      {method}
                    </option>
                  ))}
                </select>
              </Field>
            )}

            <div className="span-2">
              {form.paymentStatus === 'lunas' && (
                <div className="pay-note pay-note-success">
                  <BadgeCheck size={18} />
                  <span>
                    Pembayaran penuh <strong>{formatRupiah(priceNumber)}</strong> akan dicatat sebagai <strong>Lunas</strong>.
                  </span>
                </div>
              )}
              {form.paymentStatus === 'belum' && (
                <div className="pay-note">
                  <Info size={18} />
                  <span>
                    Belum ada uang masuk. Sisa tagihan pelanggan <strong>{formatRupiah(priceNumber)}</strong>.
                  </span>
                </div>
              )}
              {isEdit && newPaid !== oldPaid && (
                <div className="pay-note pay-note-warning">
                  <Info size={18} />
                  <span>
                    Pembayaran tercatat sebelumnya <strong>{formatRupiah(oldPaid)}</strong>. Selisih{' '}
                    <strong>{formatRupiah(newPaid - oldPaid)}</strong> akan dicatat sebagai{' '}
                    {newPaid > oldPaid ? 'pembayaran baru' : 'koreksi pembayaran'} hari ini.
                  </span>
                </div>
              )}
              <div className="pay-summary">
                <div>
                  <span>Total Biaya</span>
                  <strong>{formatRupiah(priceNumber)}</strong>
                </div>
                <div>
                  <span>{isEdit ? 'Dibayar (setelah simpan)' : 'Dibayar'}</span>
                  <strong className="text-success">{formatRupiah(newPaid)}</strong>
                </div>
                <div>
                  <span>Sisa Tagihan</span>
                  <strong className={remaining > 0 ? 'text-danger' : 'text-success'}>{formatRupiah(remaining)}</strong>
                </div>
              </div>
            </div>
          </div>
        </section>
      </form>
    </Modal>
  );
}
