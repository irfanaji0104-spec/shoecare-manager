import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Info,
  MessageCircle,
  RotateCcw,
  Save,
  Store,
} from 'lucide-react';
import {
  DEFAULT_WA_TEMPLATES,
  WA_PLACEHOLDERS,
} from '../lib/constants';
import { isValidWhatsApp } from '../lib/format';
import { Field, PageHeader } from '../components/ui';
import { databaseBackend } from '../services/database';

export default function SettingsPage({ settings, onSave }) {
  const [form, setForm] = useState(() => ({
    storeName: settings.storeName || '',
    tagline: settings.tagline || '',
    address: settings.address || '',
    phone: settings.phone || '',
    operationalHours: settings.operationalHours || '',
    confirmTemplate: settings.waTemplates?.confirm || DEFAULT_WA_TEMPLATES.confirm,
    readyTemplate: settings.waTemplates?.ready || DEFAULT_WA_TEMPLATES.ready,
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
    if (!form.storeName.trim()) nextErrors.storeName = 'Nama toko wajib diisi.';
    if (form.phone.trim() && !isValidWhatsApp(form.phone)) {
      nextErrors.phone = 'Nomor WhatsApp toko tidak valid. Contoh: 081234567890.';
    }
    if (!form.confirmTemplate.trim()) nextErrors.confirmTemplate = 'Template konfirmasi order wajib diisi.';
    if (!form.readyTemplate.trim()) nextErrors.readyTemplate = 'Template notifikasi siap ambil wajib diisi.';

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
      waTemplates: {
        confirm: form.confirmTemplate,
        ready: form.readyTemplate,
      },
    });
    setErrors({});
  };

  const resetTemplate = (field, key) => {
    setField(field, DEFAULT_WA_TEMPLATES[key]);
  };

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <div className="page-stack settings-page">
      <PageHeader
        title="Pengaturan"
        subtitle="Atur identitas toko, template WhatsApp, dan penyimpanan data."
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
                Pesan otomatis untuk tombol <strong>Kirim Konfirmasi</strong> dan <strong>Kirim Siap Ambil</strong> di nota
                order. Anda bisa memakai placeholder berikut:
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
            <div className={`template-editor ${errors.confirmTemplate ? 'has-error' : ''}`}>
              <div className="template-editor-head">
                <div>
                  <h3>
                    <span className="template-dot template-dot-confirm" />
                    Template Konfirmasi Order
                  </h3>
                  <p>Dikirim saat order baru masuk untuk mengonfirmasi rincian nota.</p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => resetTemplate('confirmTemplate', 'confirm')}
                >
                  <RotateCcw size={14} />
                  Template bawaan
                </button>
              </div>
              <label htmlFor="settings-confirm-template" className="sr-only">
                Template pesan konfirmasi order
              </label>
              <textarea
                id="settings-confirm-template"
                className="input textarea template-area"
                rows={12}
                value={form.confirmTemplate}
                onChange={(event) => setField('confirmTemplate', event.target.value)}
              />
              {errors.confirmTemplate ? (
                <span className="field-error" role="alert">
                  {errors.confirmTemplate}
                </span>
              ) : (
                <span className="field-hint">
                  Contoh: “Halo Rizky Pratama, terima kasih telah menggunakan layanan …”
                </span>
              )}
            </div>

            <div className={`template-editor ${errors.readyTemplate ? 'has-error' : ''}`}>
              <div className="template-editor-head">
                <div>
                  <h3>
                    <span className="template-dot template-dot-ready" />
                    Template Notifikasi Siap Ambil
                  </h3>
                  <p>Dikirim saat status sepatu sudah <strong>Siap Ambil</strong>.</p>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-xs"
                  onClick={() => resetTemplate('readyTemplate', 'ready')}
                >
                  <RotateCcw size={14} />
                  Template bawaan
                </button>
              </div>
              <label htmlFor="settings-ready-template" className="sr-only">
                Template notifikasi siap ambil
              </label>
              <textarea
                id="settings-ready-template"
                className="input textarea template-area"
                rows={12}
                value={form.readyTemplate}
                onChange={(event) => setField('readyTemplate', event.target.value)}
              />
              {errors.readyTemplate ? (
                <span className="field-error" role="alert">
                  {errors.readyTemplate}
                </span>
              ) : (
                <span className="field-hint">
                  Placeholder seperti <code>{'{nama}'}</code>, <code>{'{nota}'}</code>, dan <code>{'{sisa}'}</code>{' '}
                  otomatis diganti sesuai data order.
                </span>
              )}
            </div>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card-head">
            <span className="settings-icon settings-icon-slate">
              <Database size={20} />
            </span>
            <div>
              <h2>Penyimpanan Data</h2>
              <p>
                {databaseBackend === 'supabase'
                  ? 'Semua perubahan otomatis dikirim ke database Supabase.'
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
                    <strong>Bisa dibuka dari perangkat lain</strong>
                    <span>Semua perangkat memakai database yang sama selama memakai alamat aplikasi ini.</span>
                  </div>
                </div>
                <div className="storage-info-item">
                  <Database size={18} />
                  <div>
                    <strong>Akses lewat anon key</strong>
                    <span>Aplikasi memakai anon key Supabase. Jangan sebarkan alamat aplikasi ke orang yang tidak berwenang.</span>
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
          <p>Setelah menekan simpan, nama toko dan template baru langsung dipakai di seluruh aplikasi.</p>
          <button type="submit" className="btn btn-primary">
            <Save size={17} />
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </div>
  );
}
