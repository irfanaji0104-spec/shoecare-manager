import { useEffect, useState } from 'react';
import { AlertCircle, KeyRound, Save, ShieldCheck } from 'lucide-react';
import { ROLE_LABELS } from '../services/auth';
import { Field, Modal } from './ui';

export default function AccountModal({ open, account, onClose, onChangePassword }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPassword('');
    setConfirm('');
    setErrors({});
    setSaving(false);
  }, [open]);

  if (!open || !account) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    if (password.length < 8) nextErrors.password = 'Sandi baru minimal 8 karakter.';
    if (confirm !== password) nextErrors.confirm = 'Ulangan sandi tidak sama.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setSaving(true);
    try {
      await onChangePassword(password);
      onClose();
    } catch (error) {
      setErrors({ password: error?.message || 'Gagal mengganti sandi.' });
      setSaving(false);
    }
  };

  const roleText =
    account.role === 'owner'
      ? 'Akses penuh: order, keuangan, stok, dan pengaturan.'
      : 'Akses terbatas: order dan status pengerjaan saja.';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Akun & Keamanan"
      subtitle="Akun yang sedang dipakai dan pengaturan sandi."
      size="sm"
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="submit" form="account-form" className="btn btn-primary" disabled={saving}>
            <Save size={17} />
            {saving ? 'Menyimpan…' : 'Simpan Sandi'}
          </button>
        </>
      }
    >
      <div className="account-current">
        <span className="account-icon" aria-hidden="true">
          <ShieldCheck size={20} />
        </span>
        <div>
          <strong>{account.username}</strong>
          <span>{account.email}</span>
          <small>
            {ROLE_LABELS[account.role] || account.role} · {roleText}
          </small>
        </div>
      </div>

      <form id="account-form" className="form-stack" onSubmit={handleSubmit} noValidate>
        {Object.keys(errors).length > 0 && (
          <div className="form-alert" role="alert">
            <AlertCircle size={17} />
            <span>Periksa kembali isian sandi sebelum menyimpan.</span>
          </div>
        )}
        <Field label="Sandi baru" htmlFor="account-password" required error={errors.password} hint="Minimal 8 karakter.">
          <input
            id="account-password"
            type="password"
            className="input"
            autoComplete="new-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors((previous) => ({ ...previous, password: undefined }));
            }}
          />
        </Field>
        <Field label="Ulangi sandi baru" htmlFor="account-confirm" required error={errors.confirm}>
          <input
            id="account-confirm"
            type="password"
            className="input"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => {
              setConfirm(event.target.value);
              setErrors((previous) => ({ ...previous, confirm: undefined }));
            }}
          />
        </Field>
        <div className="pay-note pay-note-neutral">
          <KeyRound size={17} />
          <span>Gunakan sandi yang hanya diketahui Anda. Jangan pakai sandi yang sama dengan akun lain.</span>
        </div>
      </form>
    </Modal>
  );
}
