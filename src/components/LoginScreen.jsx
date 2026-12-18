import { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Footprints, LogIn } from 'lucide-react';
import { databaseBackend } from '../services/database';

export default function LoginScreen({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!username.trim()) {
      setError('Username wajib diisi.');
      return;
    }
    if (!password) {
      setError('Sandi wajib diisi.');
      return;
    }
    setSubmitting(true);
    try {
      await onLogin(username.trim(), password);
    } catch (loginError) {
      setError(loginError?.message || 'Gagal masuk. Coba lagi.');
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            <Footprints size={20} />
          </span>
          <div>
            <strong>ShoeCare Manager</strong>
            <span>Aplikasi internal toko cuci sepatu</span>
          </div>
        </div>

        <div className="auth-head">
          <h1>Masuk ke aplikasi</h1>
          <p>Gunakan akun toko yang diberikan pemilik. Setiap akses tercatat lewat akun masing-masing.</p>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {error && (
            <div className="form-alert" role="alert">
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <div className="field">
            <label htmlFor="login-username">Username</label>
            <input
              id="login-username"
              type="text"
              className="input"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="Contoh: owner"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoFocus
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Sandi</label>
            <div className="auth-password">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                className="input"
                autoComplete="current-password"
                placeholder="Masukkan sandi"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <button
                type="button"
                className="icon-btn auth-password-toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
                title={showPassword ? 'Sembunyikan sandi' : 'Tampilkan sandi'}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-block auth-submit" disabled={submitting}>
            <LogIn size={17} />
            {submitting ? 'Memeriksa akun…' : 'Masuk'}
          </button>
        </form>

        {databaseBackend === 'local' && (
          <p className="auth-hint">
            Mode lokal: akun bawaan <code>owner</code> / <code>owner123</code> dan <code>operator</code> /{' '}
            <code>operator123</code>.
          </p>
        )}

        <p className="auth-foot">Hubungi pemilik toko bila belum punya akun atau lupa sandi.</p>
      </div>
    </div>
  );
}
