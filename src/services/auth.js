import { isSupabaseConfigured, supabase } from './supabaseClient';

/**
 * Layanan autentikasi ShoeCare Manager.
 *
 * Mode Supabase memakai Supabase Auth (email + sandi). Username pendek seperti
 * "owner" otomatis dipetakan ke "owner@shoecare.local".
 * Mode lokal (tanpa Supabase) memakai akun bawaan yang disimpan di browser.
 */

const LOCAL_ACCOUNTS_KEY = 'shoecare-manager:accounts';
const LOCAL_SESSION_KEY = 'shoecare-manager:session';
const DEFAULT_LOCAL_PASSWORDS = { owner: 'owner123', operator: 'operator123' };

export const ROLE_LABELS = {
  owner: 'Pemilik',
  operator: 'Operator',
};

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

export function usernameToEmail(value) {
  const clean = normalizeUsername(value);
  if (!clean) return '';
  return clean.includes('@') ? clean : `${clean}@shoecare.local`;
}

function emailToUsername(email) {
  return String(email || '').split('@')[0] || '';
}

function toRole(value) {
  return value === 'owner' ? 'owner' : 'operator';
}

async function hashPassword(password) {
  const text = `shoecare-manager::${password}`;
  if (globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

/* ------------------------------ Mode lokal -------------------------------- */

function readLocalAccounts() {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    return {};
  }
}

function writeLocalAccounts(accounts) {
  try {
    window.localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch (error) {
    // Abaikan: mode lokal tetap berjalan selama sesi ini.
  }
}

async function ensureLocalAccounts() {
  const accounts = readLocalAccounts();
  let changed = false;
  for (const [username, role] of [
    ['owner', 'owner'],
    ['operator', 'operator'],
  ]) {
    if (!accounts[username]) {
      accounts[username] = {
        username,
        role,
        hash: await hashPassword(DEFAULT_LOCAL_PASSWORDS[role]),
      };
      changed = true;
    }
  }
  if (changed) writeLocalAccounts(accounts);
  return accounts;
}

function readLocalSession() {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_SESSION_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed?.username || !parsed?.role) return null;
    return {
      user: {
        id: `local-${parsed.username}`,
        email: `${parsed.username}@shoecare.local`,
        username: parsed.username,
      },
      role: toRole(parsed.role),
    };
  } catch (error) {
    return null;
  }
}

/* ------------------------------ Mode Supabase ----------------------------- */

function mapAuthError(error) {
  const message = String(error?.message || '');
  if (/invalid login credentials/i.test(message)) return new Error('Username atau sandi salah.');
  if (/email not confirmed/i.test(message)) {
    return new Error('Email akun belum dikonfirmasi. Hubungi pemilik toko.');
  }
  if (/rate limit|too many/i.test(message)) {
    return new Error('Terlalu banyak percobaan masuk. Coba lagi beberapa menit lagi.');
  }
  if (/failed to fetch|network/i.test(message)) {
    return new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.');
  }
  return new Error(message || 'Gagal masuk. Coba lagi.');
}

async function fetchSupabaseProfile(user) {
  if (!user) return null;
  let role = user.app_metadata?.role;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .maybeSingle();
    if (!error && data?.role) role = data.role;
  } catch (error) {
    // Pakai role dari metadata bila profil tidak bisa dibaca.
  }
  return {
    user: {
      id: user.id,
      email: user.email || '',
      username: emailToUsername(user.email),
    },
    role: toRole(role),
  };
}

/* -------------------------------- API publik ------------------------------- */

/** Membaca sesi yang sudah tersimpan. Mengembalikan null bila belum masuk. */
export async function getSession() {
  if (!isSupabaseConfigured) return readLocalSession();
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data?.session?.user) return null;
    return fetchSupabaseProfile(data.session.user);
  } catch (error) {
    return null;
  }
}

/** Masuk dengan username/email dan sandi. */
export async function signIn(username, password) {
  const usernameClean = normalizeUsername(username);
  if (!usernameClean) throw new Error('Username wajib diisi.');
  if (!password) throw new Error('Sandi wajib diisi.');

  if (!isSupabaseConfigured) {
    const accounts = await ensureLocalAccounts();
    const account = accounts[usernameClean];
    if (!account) throw new Error('Username atau sandi salah.');
    const hash = await hashPassword(password);
    if (hash !== account.hash) throw new Error('Username atau sandi salah.');
    const session = {
      user: {
        id: `local-${usernameClean}`,
        email: `${usernameClean}@shoecare.local`,
        username: usernameClean,
      },
      role: toRole(account.role),
    };
    try {
      window.localStorage.setItem(
        LOCAL_SESSION_KEY,
        JSON.stringify({ username: session.user.username, role: session.role }),
      );
    } catch (error) {
      // Abaikan.
    }
    return session;
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(usernameClean),
    password,
  });
  if (error) throw mapAuthError(error);
  return fetchSupabaseProfile(data.user);
}

/** Keluar dari aplikasi dan hapus sesi. */
export async function signOut() {
  if (!isSupabaseConfigured) {
    try {
      window.localStorage.removeItem(LOCAL_SESSION_KEY);
    } catch (error) {
      // Abaikan.
    }
    return;
  }
  try {
    await supabase.auth.signOut();
  } catch (error) {
    // Bila server tidak terjangkau, tetap hapus sesi di perangkat ini.
    await supabase.auth.signOut({ scope: 'local' });
  }
}

/** Mendaftarkan callback saat sesi berakhir (misalnya keluar dari tab lain). */
export function onSignedOut(callback) {
  if (!isSupabaseConfigured) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') callback();
  });
  return () => data?.subscription?.unsubscribe?.();
}

/** Mengganti sandi akun yang sedang masuk. */
export async function changePassword(newPassword) {
  if (String(newPassword || '').length < 8) {
    throw new Error('Sandi baru minimal 8 karakter.');
  }
  if (!isSupabaseConfigured) {
    const session = readLocalSession();
    if (!session) throw new Error('Sesi sudah berakhir. Silakan masuk lagi.');
    const accounts = await ensureLocalAccounts();
    const username = session.user.username;
    if (!accounts[username]) throw new Error('Akun tidak ditemukan.');
    accounts[username] = { ...accounts[username], hash: await hashPassword(newPassword) };
    writeLocalAccounts(accounts);
    return;
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    const message = String(error.message || '');
    if (/should be different|same password/i.test(message)) {
      throw new Error('Sandi baru harus berbeda dari sandi lama.');
    }
    if (/weak|length/i.test(message)) throw new Error('Sandi terlalu lemah. Gunakan minimal 8 karakter.');
    throw new Error(message || 'Gagal mengganti sandi.');
  }
}
