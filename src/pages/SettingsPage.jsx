import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Database,
  Info,
  MessageCircle,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Store,
} from 'lucide-react';
import {
  DEFAULT_SLA,
  DEFAULT_WA_TEMPLATES,
  WA_PLACEHOLDERS,
} from '../lib/constants';
import { isValidWhatsApp } from '../lib/format';
import { isValidQrisPayload } from '../lib/qris';
import { Field, PageHeader } from '../components/ui';
import { databaseBackend } from '../services/database';

const TEMPLATE_FIELDS = [
  { key: 'confirm', field: 'confirmTemplate', label: 'Template Konfirmasi Order', desc: 'Dikirim saat order baru masuk untuk mengonfirmasi rincian nota.', dot: 'confirm' },
  { key: 'proses', field: 'prosesTemplate', label: 'Template Dalam Proses', desc: 'Dikirim saat status berubah menjadi Proses.', dot: 'proses' },
  { key: 'kering', field: 'keringTemplate', label: 'Template Pengeringan', desc: 'Dikirim saat status berubah menjadi Kering.', dot: 'kering' },
  { key: 'ready', field: 'readyTemplate', label: 'Template Siap Ambil', desc: 'Dikirim saat status berubah menjadi Siap Ambil.', dot: 'ready' },
  { key: 'selesai', field: 'selesaiTemplate', label: 'Template Selesai', desc: 'Dikirim saat order selesai dan sudah diambil.', dot: 'selesai' },
];

const SLA_FIELDS = [
  { key: 'antre', label: 'Antre', desc: 'Batas menunggu sebelum dikerjakan' },
  { key: 'proses', label: 'Proses', desc: 'Batas pencucian dan pembersihan' },
  { key: 'kering', label: 'Kering', desc: 'Batas tahap pengeringan' },
  { key: 'siap', label: 'Siap Ambil', desc: 'Batas menunggu diambil pelanggan' },
];

export default function SettingsPage({ settings, onSave }) {
  const [form, setForm] = useState(() => ({
    storeName: settings.storeName || '',
    tagline: settings.tagline || '',
    address: settings.address || '',
    phone: settings.phone || '',
    operationalHours: settings.operationalHours || '',
    confirmTemplate: settings.waTemplates?.confirm || DEFAULT_WA_TEMPLATES.confirm,
    prosesTemplate: settings.waTemplates?.proses || DEFAULT_WA_TEMPLATES.proses,
    keringTemplate: settings.waTemplates?.kering || DEFAULT_WA_TEMPLATES.kering,
    readyTemplate: settings.waTemplates?.ready || DEFAULT_WA_TEMPLATES.ready,
    selesaiTemplate: settings.waTemplates?.selesai || DEFAULT_WA_TEMPLATES.selesai,
    sla: Object.fromEntries(
      SLA_FIELDS.map(({ key }) => [key, String(settings.sla?.[key] ?? DEFAULT_SLA[key])]),
    ),
    receiptWidth: settings.receiptWidth === '80' ? '80' : '58',
    qrisPayload: settings.qrisPayload || '',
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

  const setSla = (key, value) => {
    setForm((previous) => ({ ...previous, sla: { ...previous.sla, [key]: value } }));
    setErrors((previous) => {
      const field = `sla-${key}`;
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (!form.storeName.trim()) nextErrors.storeName = 'Nama toko wajib diisi.';
    if (form.phone.trim() && !isValidWhatsApp(form.phone)) {
      nextErrors.phone = 'Nomor WhatsApp toko tidak valid. Contoh: 081234567890.';
    }
    TEMPLATE_FIELDS.forEach(({ field, label }) => {
      if (!String(form[field] || '').trim()) nextErrors[field] = `${label} wajib diisi.`;
    });
    SLA_FIELDS.forEach(({ key, label }) => {
      const value = Number(form.sla[key]);
      if (!Number.isFinite(value) || value <= 0 || value > 30) {
        nextErrors[`sla-${key}`] = `Batas ${label} harus angka lebih dari 0 dan maksimal 30 hari.`;
      }
    });
    const cleanQris = String(form.qrisPayload || '').replace(/[\r\n\t]+/g, '').trim();
    if (cleanQris && !isValidQrisPayload(cleanQris)) {
      nextErrors.qrisPayload = 'Payload QRIS tidak valid. Pastikan kode QRIS statis tersalin lengkap beserta CRC-nya.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      window.requestAnimationFrame(() => {
        document.querySelector('.settings-page .has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      return;
    }

    onSave({
      ...settings,
      storeName: form.storeName.trim(),
      tagline: form.tagline.trim(),
      address: form.address.trim(),
      phone: form.phone.trim(),
      operationalHours: form.operationalHours.trim(),
      waTemplates: Object.fromEntries(
        TEMPLATE_FIELDS.map(({ key, field }) => [key, String(form[field] || '')]),
      ),
      sla: Object.fromEntries(SLA_FIELDS.map(({ key }) => [key, Number(form.sla[key])])),
      receiptWidth: form.receiptWidth === '80' ? '80' : '58',
      qrisPayload: cleanQris,
    });
    setErrors({});
  };

  const resetTemplate = (field, key) => {
    setField(field, DEFAULT_WA_TEMPLATES[key]);
  };

  const hasErrors = Object.keys(errors).length > 0;
  const qrisValid = isValidQrisPayload(form.qrisPayload);

  return (
    <div className="page-stack settings-page">
      <PageHeader
        title="Pengaturan"
        subtitle="Atur identitas toko, template WhatsApp, SLA, QRIS, printer, dan penyimpanan data."
        actions={
          <button type="submit" form="settings-form" className="btn btn-primary">
            <Save size={17} />
            Simpan Pengaturan
          </button>
        }
      />

      <form id="settings-form" className="page-stack" onSubmit={handleSubmit} noValidate>
        {hasErrors && (
          <div className="form-alert" role="alert">
            <AlertCircle size={18} />
            <span>Periksa kembali data yang ditandai merah sebelum menyimpan pengaturan.</span>
          </div>
        )}

        <section className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-icon">
              <Store size={20} />
            </span>
            <div>
              <h2>Identitas Toko</h2>
              <p>Nama toko tampil di sidebar, nota digital, dan pesan WhatsApp ke pelanggan.</p>
            </div>
          </div>
          <div className="form-grid settings-grid">
            <Field label="Nama Toko" htmlFor="settings-store-name" required error={errors.storeName}>
              <input
                id="settings-store-name"
                type="text"
                className="input"
                placeholder="Contoh: ShoeCare Manager"
                value={form.storeName}
                onChange={(event) => setField('storeName', event.target.value)}
              />
            </Field>
            <Field label="Tagline" htmlFor="settings-tagline" hint="Tampil di bawah nama toko pada nota digital.">
              <input
                id="settings-tagline"
                type="text"
                className="input"
                placeholder="Contoh: Cuci Sepatu Bersih & Wangi"
                value={form.tagline}
                onChange={(event) => setField('tagline', event.target.value)}
              />
            </Field>
            <Field label="Alamat Toko" htmlFor="settings-address" className="span-2">
              <input
                id="settings-address"
                type="text"
                className="input"
                placeholder="Contoh: Jl. Melati No. 12, Bandung"
                value={form.address}
                onChange={(event) => setField('address', event.target.value)}
              />
            </Field>
            <Field label="Nomor WhatsApp Toko" htmlFor="settings-phone" error={errors.phone} hint="Gunakan format 08xx atau 628xx.">
              <input
                id="settings-phone"
                type="tel"
                inputMode="tel"
                className="input"
                placeholder="081234567890"
                value={form.phone}
                onChange={(event) => setField('phone', event.target.value)}
                maxLength={20}
              />
            </Field>
            <Field label="Jam Operasional" htmlFor="settings-hours" hint="Tampil di notifikasi siap ambil.">
              <input
                id="settings-hours"
                type="text"
                className="input"
                placeholder="Contoh: Senin–Sabtu, 09.00–20.00 WIB"
                value={form.operationalHours}
                onChange={(event) => setField('operationalHours', event.target.value)}
              />
            </Field>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-icon settings-icon-wa">
              <MessageCircle size={20} />
            </span>
            <div>
              <h2>Template Pesan WhatsApp</h2>
              <p>
                Setiap perubahan status mengirim pesan sesuai template. Anda bisa memakai placeholder berikut:
              </p>
            </div>
          </div>

          <div className="placeholder-list" aria-label="Placeholder yang tersedia">
            {WA_PLACEHOLDERS.map((placeholder) => (
              <span key={placeholder.key} className="placeholder-chip" title={placeholder.desc}>
                <code>{placeholder.key}</code>
                <small>{placeholder.desc}</small>
              </span>
            ))}
          </div>

          <div className="template-grid">
            {TEMPLATE_FIELDS.map(({ key, field, label, desc, dot }) => (
              <div key={key} className={`template-editor ${errors[field] ? 'has-error' : ''}`}>
                <div className="template-editor-head">
                  <div>
                    <h3>
                      <span className={`template-dot template-dot-${dot}`} />
                      {label}
                    </h3>
                    <p>{desc}</p>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-xs"
                    onClick={() => resetTemplate(field, key)}
                  >
                    <RotateCcw size={14} />
                    Template bawaan
                  </button>
                </div>
                <label htmlFor={`settings-${field}`} className="sr-only">
                  {label}
                </label>
                <textarea
                  id={`settings-${field}`}
                  className="input textarea template-area"
                  rows={9}
                  value={form[field]}
                  onChange={(event) => setField(field, event.target.value)}
                />
                {errors[field] ? (
                  <span className="field-error" role="alert">
                    {errors[field]}
                  </span>
                ) : (
                  <span className="field-hint">
                    Placeholder seperti <code>{'{nama}'}</code>, <code>{'{nota}'}</code>, dan <code>{'{sisa}'}</code>{' '}
                    otomatis diganti sesuai data order.
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-icon">
              <Clock size={20} />
            </span>
            <div>
              <h2>Batas Waktu Pengerjaan (SLA)</h2>
              <p>
                Batas waktu dihitung sejak order masuk ke suatu status. Peringatan muncul saat sisa waktu tinggal 25%
                dan berubah merah setelah lewat batas.
              </p>
            </div>
          </div>
          <div className="sla-grid">
            {SLA_FIELDS.map(({ key, label, desc }) => (
              <Field
                key={key}
                label={`${label} (hari)`}
                htmlFor={`settings-sla-${key}`}
                required
                error={errors[`sla-${key}`]}
                hint={desc}
              >
                <input
                  id={`settings-sla-${key}`}
                  type="number"
                  inputMode="decimal"
                  min="0.5"
                  max="30"
                  step="0.5"
                  className="input"
                  value={form.sla[key]}
                  onChange={(event) => setSla(key, event.target.value)}
                />
              </Field>
            ))}
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-icon">
              <QrCode size={20} />
            </span>
            <div>
              <h2>QRIS & Kode Pembayaran</h2>
              <p>
                Tempel payload QRIS statis dari penyedia pembayaran (GoPay Merchant, DANA, OVO, atau bank). Aplikasi
                menyisipkan nominal tagihan otomatis ke dalam QR. Bila kosong, aplikasi memakai kode pembayaran unik
                per order.
              </p>
            </div>
          </div>
          <Field
            label="Payload QRIS statis (opsional)"
            htmlFor="settings-qris"
            error={errors.qrisPayload}
            hint={
              qrisValid
                ? 'QRIS statis terdeteksi dan valid. QR pembayaran order akan memakai QRIS dinamis.'
                : 'Salin seluruh teks QRIS statis sekali jalan. Baris baru dan spasi di awal/akhir dihapus otomatis.'
            }
          >
            <textarea
              id="settings-qris"
              className="input textarea qris-input"
              rows={3}
              placeholder="00020101021126..."
              value={form.qrisPayload}
              onChange={(event) => setField('qrisPayload', event.target.value)}
              spellCheck={false}
            />
          </Field>
        </section>

        <section className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-icon">
              <Printer size={20} />
            </span>
            <div>
              <h2>Printer Thermal</h2>
              <p>Pilih lebar kertas printer thermal toko. Pengaturan ini dipakai saat mencetak nota dan label stok.</p>
            </div>
          </div>
          <div className="field">
            <span className="field-label-static">Lebar kertas</span>
            <div className="segmented segmented-narrow" role="group" aria-label="Lebar kertas thermal">
              {[
                { value: '58', label: '58 mm' },
                { value: '80', label: '80 mm' },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={`segmented-item ${form.receiptWidth === option.value ? 'active' : ''}`}
                  onClick={() => setField('receiptWidth', option.value)}
                  aria-pressed={form.receiptWidth === option.value}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <span className="field-hint">
              Pilih 58 mm untuk printer struk kecil, atau 80 mm untuk printer kasir yang lebih lebar.
            </span>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-icon settings-icon-slate">
              <Database size={20} />
            </span>
            <div>
              <h2>Penyimpanan & Keamanan Data</h2>
              <p>
                {databaseBackend === 'supabase'
                  ? 'Semua perubahan otomatis dikirim ke database Supabase. Akses data dibatasi untuk akun yang sudah masuk.'
                  : 'Database Supabase belum diatur. Data sementara tersimpan di browser perangkat ini.'}
              </p>
            </div>
          </div>
          <div className="storage-info-grid">
            {databaseBackend === 'supabase' ? (
              <>
                <div className="storage-info-item">
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>Terhubung ke Supabase</strong>
                    <span>Data order, keuangan, dan stok tersimpan di database Supabase.</span>
                  </div>
                </div>
                <div className="storage-info-item">
                  <Info size={18} />
                  <div>
                    <strong>Wajib login</strong>
                    <span>Orang tanpa akun tidak bisa membaca atau mengubah data, termasuk lewat kunci aplikasi.</span>
                  </div>
                </div>
                <div className="storage-info-item">
                  <Database size={18} />
                  <div>
                    <strong>Peran pengguna</strong>
                    <span>Pemilik melihat semua menu. Operator hanya bisa membuka order, buat pesanan, dan ubah status.</span>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="storage-info-item">
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>Langsung jalan di browser</strong>
                    <span>Mode lokal memakai localStorage. Tidak perlu server atau instalasi database.</span>
                  </div>
                </div>
                <div className="storage-info-item">
                  <Info size={18} />
                  <div>
                    <strong>Satu perangkat, satu data</strong>
                    <span>Data tidak otomatis tersinkron ke perangkat lain dan akan hilang bila data browser dibersihkan.</span>
                  </div>
                </div>
                <div className="storage-info-item">
                  <Database size={18} />
                  <div>
                    <strong>Siap disambungkan ke Supabase</strong>
                    <span>Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di file <code>.env</code> agar data tersimpan di database.</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        <div className="settings-save-row">
          <p>Setelah menekan simpan, pengaturan baru langsung dipakai di seluruh aplikasi.</p>
          <button type="submit" className="btn btn-primary">
            <Save size={17} />
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </div>
  );
}
