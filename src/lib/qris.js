/**
 * Utilitas QRIS dinamis (EMVCo QR) dan kode pembayaran order.
 *
 * Bila pemilik toko menempelkan payload QRIS statis di Pengaturan, nominal
 * tagihan disisipkan ke tag 54 lalu CRC16 dihitung ulang. Bila belum ada
 * payload QRIS, aplikasi membuat kode pembayaran unik per order.
 */

function cleanPayload(value) {
  return String(value || '').replace(/[\r\n\t]+/g, '').trim();
}

export function crc16ccitt(input) {
  let crc = 0xffff;
  for (let index = 0; index < input.length; index += 1) {
    crc ^= input.charCodeAt(index) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function parseTlv(payload) {
  const entries = [];
  let index = 0;
  while (index + 4 <= payload.length) {
    const tag = payload.slice(index, index + 2);
    const length = Number(payload.slice(index + 2, index + 4));
    if (!Number.isInteger(length) || index + 4 + length > payload.length) return null;
    entries.push({ tag, value: payload.slice(index + 4, index + 4 + length) });
    index += 4 + length;
  }
  return index === payload.length ? entries : null;
}

function buildTlv(entries) {
  return entries
    .map(({ tag, value }) => `${tag}${String(value.length).padStart(2, '0')}${value}`)
    .join('');
}

/** Memeriksa apakah teks adalah payload QRIS statis yang CRC-nya benar. */
export function isValidQrisPayload(payload) {
  const clean = cleanPayload(payload);
  if (!clean.startsWith('000201') || clean.length < 20) return false;
  if (!clean.includes('5802ID')) return false;
  const entries = parseTlv(clean);
  if (!entries || entries[entries.length - 1]?.tag !== '63') return false;
  const expected = crc16ccitt(clean.slice(0, -4)).toUpperCase();
  return clean.slice(-4).toUpperCase() === expected;
}

/** Membuat QRIS dinamis dengan nominal tertentu dari payload QRIS statis. */
export function buildDynamicQris(staticPayload, amount) {
  const clean = cleanPayload(staticPayload);
  if (!isValidQrisPayload(clean)) return null;
  const value = Math.round(Number(amount) || 0);
  if (value <= 0) return null;
  const entries = parseTlv(clean);
  if (!entries) return null;
  const next = entries
    .filter((entry) => entry.tag !== '54' && entry.tag !== '63')
    .concat([{ tag: '54', value: String(value) }])
    .sort((a, b) => a.tag.localeCompare(b.tag));
  const body = `${buildTlv(next)}6304`;
  return `${body}${crc16ccitt(body)}`;
}

/** Kode pembayaran unik dan mudah dibaca untuk satu order. */
export function makePaymentCode(order) {
  const clean = String(order?.receiptNo || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const tail = clean.slice(-11) || String(order?.id || '').replace(/[^a-zA-Z0-9]/g, '').slice(-6).toUpperCase();
  return `BYR-${tail}`;
}

/**
 * Menentukan isi QR pembayaran untuk order.
 * Mengembalikan { type: 'qris' | 'code', text, code }.
 */
export function buildPaymentQr(order, settings, amount) {
  const qris = cleanPayload(settings?.qrisPayload);
  if (qris && isValidQrisPayload(qris)) {
    const dynamic = buildDynamicQris(qris, amount);
    if (dynamic) return { type: 'qris', text: dynamic, code: makePaymentCode(order) };
  }
  const code = makePaymentCode(order);
  const store = settings?.storeName || 'ShoeCare Manager';
  const text = `SHOECARE|${store}|${order?.receiptNo || '-'}|${Math.round(Number(amount) || 0)}|${code}`;
  return { type: 'code', text, code };
}
