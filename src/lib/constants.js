export const STORAGE_KEY = 'shoecare-manager:v1';
export const DB_VERSION = 1;
export const RECEIPT_PREFIX = 'SC';

export const ORDER_STATUSES = ['antre', 'proses', 'kering', 'siap', 'selesai'];

export const ORDER_STATUS_META = {
  antre: { label: 'Antre', tone: 'neutral', description: 'Menunggu dikerjakan', color: '#9a9387' },
  proses: { label: 'Proses', tone: 'info', description: 'Sedang dicuci & dibersihkan', color: '#46708c' },
  kering: { label: 'Kering', tone: 'warning', description: 'Dalam proses pengeringan', color: '#b2782e' },
  siap: { label: 'Siap Ambil', tone: 'teal', description: 'Selesai, menunggu diambil', color: '#126b52' },
  selesai: { label: 'Selesai', tone: 'success', description: 'Sudah diambil pelanggan', color: '#6b7d6e' },
};

export const PAYMENT_STATUS_META = {
  belum: { label: 'Belum Bayar', tone: 'danger' },
  dp: { label: 'DP', tone: 'warning' },
  lunas: { label: 'Lunas', tone: 'success' },
};

export const PAYMENT_METHODS = ['Tunai', 'QRIS', 'Transfer'];

export const SERVICE_OPTIONS = [
  { type: 'Fast Clean', price: 35000, days: 1, description: 'Pembersihan cepat bagian atas & sol' },
  { type: 'Deep Clean', price: 60000, days: 3, description: 'Pembersihan menyeluruh hingga ke dalam' },
  { type: 'Unyellowing', price: 80000, days: 4, description: 'Mencerahkan kembali sol yang menguning' },
  { type: 'Repaint', price: 150000, days: 5, description: 'Pengecatan ulang warna sepatu' },
  { type: 'Kustom', price: 0, days: 3, description: 'Nama & harga layanan sesuai kesepakatan' },
];

export const MATERIAL_OPTIONS = [
  'Kanvas',
  'Suede',
  'Kulit',
  'Mesh',
  'Nubuck',
  'Sintetis',
  'Lainnya',
];

export const EXPENSE_CATEGORIES = [
  'Cleaner/Sabun',
  'Parfum & Packing',
  'Listrik & Air',
  'Sewa',
  'Gaji',
  'Peralatan',
  'Lainnya',
];

export const MANUAL_INCOME_CATEGORIES = [
  'Jasa Tambahan',
  'Penjualan Produk',
  'Tips',
  'Lainnya',
];

export const STOCK_CATEGORIES = [
  'Cleaner & Sabun',
  'Sikat',
  'Lap & Kain',
  'Parfum',
  'Packing',
  'Aksesori',
  'Lainnya',
];

export const STOCK_UNITS = [
  'botol',
  'pcs',
  'pack',
  'liter',
  'ml',
  'tube',
  'lembar',
  'roll',
  'pasang',
  'set',
  'kotak',
];

// Catatan: template tidak memakai emoji karena link wa.me mengubah emoji
// menjadi tanda tanya (U+FFFD) saat pesan dikirim lewat URL.
export const DEFAULT_WA_TEMPLATES = {
  confirm: `Halo {nama},

Terima kasih telah menggunakan layanan *{toko}*. Berikut konfirmasi order Anda:

- No. Nota: *{nota}*
- Sepatu: {sepatu}
- Layanan: {layanan}
- Total biaya: {total}
- Status bayar: {status_bayar}
- Sisa bayar: {sisa}
- Estimasi selesai: {estimasi}

Kami akan mengabari begitu sepatu siap diambil. Terima kasih!`,
  proses: `Halo {nama},

Sepatu *{sepatu}* dengan nomor nota *{nota}* sedang *DALAM PROSES PENGERJAAN* di {toko}.

- Layanan: {layanan}
- Estimasi selesai: {estimasi}
- Sisa bayar: {sisa}

Kami akan mengabari lagi setelah sepatu selesai dan siap diambil. Terima kasih!`,
  kering: `Halo {nama},

Sepatu *{sepatu}* dengan nomor nota *{nota}* sedang *DALAM TAHAP PENGERINGAN* di {toko}.

- Estimasi selesai: {estimasi}

Kami akan mengabari lagi begitu sepatu siap diambil. Terima kasih!`,
  ready: `Halo {nama},

Kabar baik! Sepatu *{sepatu}* dengan nomor nota *{nota}* sudah *SIAP DIAMBIL* di {toko}.

- Total biaya: {total}
- Status bayar: {status_bayar}
- Sisa bayar: {sisa}

- Alamat: {alamat}
- Jam operasional: {jam}

Silakan datang membawa nota ini. Terima kasih telah mempercayakan sepatu Anda kepada kami!`,
  selesai: `Halo {nama},

Terima kasih! Order *{nota}* untuk sepatu *{sepatu}* sudah *SELESAI* dan diambil di {toko}.

Kami tunggu kedatangan Anda lagi untuk perawatan sepatu berikutnya. Terima kasih!`,
};

/** Batas waktu pengerjaan per status (hari). Tidak dipakai untuk status selesai. */
export const DEFAULT_SLA = {
  antre: 1,
  proses: 2,
  kering: 1,
  siap: 2,
};

export const WA_PLACEHOLDERS = [
  { key: '{nama}', desc: 'Nama pelanggan' },
  { key: '{nota}', desc: 'Nomor nota' },
  { key: '{sepatu}', desc: 'Merek, warna, ukuran, bahan' },
  { key: '{layanan}', desc: 'Jenis layanan' },
  { key: '{total}', desc: 'Total biaya' },
  { key: '{status_bayar}', desc: 'Status pembayaran' },
  { key: '{sisa}', desc: 'Sisa pembayaran' },
  { key: '{estimasi}', desc: 'Estimasi tanggal selesai' },
  { key: '{toko}', desc: 'Nama toko' },
  { key: '{alamat}', desc: 'Alamat toko' },
  { key: '{telepon}', desc: 'Nomor WhatsApp toko' },
  { key: '{jam}', desc: 'Jam operasional' },
  { key: '{status}', desc: 'Status order saat ini' },
];

export const DEFAULT_SETTINGS = {
  storeName: 'ShoeCare Manager',
  tagline: 'Cuci Sepatu Bersih, Wangi, dan Terawat',
  address: 'Jl. Melati No. 12, Bandung',
  phone: '081234567890',
  operationalHours: 'Senin–Sabtu, 09.00–20.00 WIB',
  sla: { ...DEFAULT_SLA },
  receiptWidth: '58',
  qrisPayload: '',
  waTemplates: { ...DEFAULT_WA_TEMPLATES },
};
