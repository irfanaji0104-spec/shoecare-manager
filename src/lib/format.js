import { RECEIPT_PREFIX } from './constants';

export const MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export const DAY_NAMES = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function pad(value, length = 2) {
  return String(value).padStart(length, '0');
}

export function startOfDay(value = new Date()) {
  const date = value instanceof Date ? new Date(value) : new Date(value);
  date.setHours(0, 0, 0, 0);
  return date;
}

export function addDays(value, amount) {
  const date = startOfDay(value);
  date.setDate(date.getDate() + amount);
  return date;
}

/** Mengubah Date / ISO string / 'YYYY-MM-DD' menjadi kunci tanggal lokal 'YYYY-MM-DD'. */
export function toDateKey(value = new Date()) {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function dateFromKey(key) {
  const [year, month, day] = String(key || '').split('-').map(Number);
  return new Date(year || 1970, (month || 1) - 1, day || 1);
}

export function todayKey() {
  return toDateKey(new Date());
}

export function nowIso() {
  return new Date().toISOString();
}

export function formatDateLong(value) {
  if (!value) return '-';
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? dateFromKey(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateShort(value) {
  if (!value) return '-';
  const date = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? dateFromKey(value) : new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatDateTime(value, withTime = true) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const text = `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
  if (!withTime) return text;
  return `${text}, ${pad(date.getHours())}.${pad(date.getMinutes())}`;
}

export function formatFullDateWithDay(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  return `${DAY_NAMES[date.getDay()]}, ${formatDateLong(date)}`;
}

export function formatNumber(value) {
  const number = Number(value) || 0;
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(Math.round(number));
}

export function formatRupiah(value) {
  const number = Math.round(Number(value) || 0);
  const sign = number < 0 ? '-' : '';
  return `${sign}Rp ${formatNumber(Math.abs(number))}`;
}

export function formatCompactRupiah(value) {
  const number = Number(value) || 0;
  const abs = Math.abs(number);
  const sign = number < 0 ? '-' : '';
  if (abs >= 1_000_000_000) return `${sign}Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(abs / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `${sign}Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(abs / 1_000_000)} jt`;
  if (abs >= 1_000) return `${sign}Rp ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(abs / 1_000)} rb`;
  return `${sign}Rp ${formatNumber(abs)}`;
}

export function formatPercent(value) {
  const number = Number(value) || 0;
  return `${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(number)}%`;
}

export function normalizePhone(value) {
  let digits = String(value || '').replace(/\D/g, '');
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function isValidWhatsApp(value) {
  const normalized = normalizePhone(value);
  return /^628[0-9]{6,11}$/.test(normalized);
}

/**
 * Buang emoji dari pesan. Link wa.me mengubah emoji (karakter UTF-8 4-byte)
 * menjadi tanda tanya (U+FFFD), jadi emoji tidak boleh ikut di URL.
 */
export function stripEmoji(message = '') {
  return String(message)
    .replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/^[ \t]+/gm, '')
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function waLink(phone, message = '') {
  return `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(stripEmoji(message))}`;
}

export function formatShoe(order) {
  const shoe = order?.shoe || {};
  return `${shoe.brand || '-'} ${shoe.color || ''} · Uk. ${shoe.size || '-'} (${shoe.material || '-'})`.trim();
}

export function formatRangeLabel(startKey, endKey) {
  const start = dateFromKey(startKey);
  const end = dateFromKey(endKey);
  if (startKey === endKey) return formatDateLong(start);
  if (start.getFullYear() === end.getFullYear()) {
    if (start.getMonth() === end.getMonth()) {
      return `${start.getDate()}–${end.getDate()} ${MONTHS[start.getMonth()]} ${start.getFullYear()}`;
    }
    return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${start.getFullYear()}`;
  }
  return `${formatDateShort(start)} – ${formatDateShort(end)}`;
}

/**
 * Rentang tanggal lokal untuk rekap keuangan.
 * period: 'today' | 'week' | 'month' | 'custom'
 */
export function getPeriodRange(period, custom = {}) {
  const today = startOfDay(new Date());
  let start = new Date(today);
  let end = new Date(today);

  if (period === 'week') {
    const day = today.getDay();
    const diffToMonday = day === 0 ? -6 : 1 - day;
    start = addDays(today, diffToMonday);
    end = addDays(start, 6);
  } else if (period === 'month') {
    start = new Date(today.getFullYear(), today.getMonth(), 1);
    end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  } else if (period === 'custom') {
    start = dateFromKey(custom.from || todayKey());
    end = dateFromKey(custom.to || todayKey());
    if (start > end) [start, end] = [end, start];
  }

  const startKey = toDateKey(start);
  const endKey = toDateKey(end);
  return {
    startKey,
    endKey,
    start,
    end,
    label: formatRangeLabel(startKey, endKey),
  };
}

export function isDateInRange(value, startKey, endKey) {
  const key = toDateKey(value);
  return Boolean(key) && key >= startKey && key <= endKey;
}

export function getMonthRange(reference = new Date()) {
  const date = reference instanceof Date ? reference : new Date(reference);
  return {
    startKey: toDateKey(new Date(date.getFullYear(), date.getMonth(), 1)),
    endKey: toDateKey(new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  };
}

export function generateReceiptNo(orders, date = new Date()) {
  const dateKey = toDateKey(date).replace(/-/g, '');
  const prefix = `${RECEIPT_PREFIX}-${dateKey}-`;
  const highest = (orders || []).reduce((max, order) => {
    if (!String(order.receiptNo || '').startsWith(prefix)) return max;
    const sequence = Number(String(order.receiptNo).slice(prefix.length));
    return Number.isFinite(sequence) && sequence > max ? sequence : max;
  }, 0);
  return `${prefix}${pad(highest + 1, 3)}`;
}

export function getInitials(name = '') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function currentTimeLabel() {
  const now = new Date();
  return `${pad(now.getHours())}.${pad(now.getMinutes())}`;
}

/** Unduh file CSV (comma-separated, UTF-8 dengan BOM agar rapi di Excel). */
export function downloadCsv(filename, headers, rows) {
  const escapeCell = (value) => {
    const text = value === null || value === undefined ? '' : String(value);
    return /[",\n\r;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const content = `\uFEFF${[headers, ...rows].map((row) => row.map(escapeCell).join(',')).join('\r\n')}`;
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
