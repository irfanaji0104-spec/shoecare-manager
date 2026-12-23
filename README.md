# ShoeCare Manager

Aplikasi web untuk mengelola usaha cuci sepatu: catat order dan status pengerjaan, keuangan, stok bahan, pelanggan, notifikasi WhatsApp, pembayaran QRIS, dan cetak nota. Akses pengguna dibagi menjadi dua peran: **Pemilik (owner)** dan **Operator**.

Dibangun dengan React 18, Vite 6, dan Supabase (database Postgres + login + Row Level Security).

---

## Daftar isi

- [Fitur](#fitur)
- [Hak akses per peran](#hak-akses-per-peran)
- [Teknologi](#teknologi)
- [Cara menjalankan](#cara-menjalankan)
- [Menyiapkan Supabase](#menyiapkan-supabase)
- [Mode lokal (tanpa Supabase)](#mode-lokal-tanpa-supabase)
- [Struktur folder](#struktur-folder)
- [Keamanan data](#keamanan-data)

---

## Fitur

- **Dashboard (khusus pemilik)** — ringkasan pemasukan, pengeluaran, laba bersih, jumlah sepatu aktif, order yang lewat batas waktu (SLA), stok menipis, dan daftar order terbaru.
- **Order & Status** — papan Kanban lima tahap (Antre, Proses, Kering, Siap Ambil, Selesai) dan tampilan tabel. Bisa cari order, filter status pembayaran dan SLA, ubah status, edit, cetak nota, tampilkan QRIS, kirim kabar WhatsApp, dan ekspor CSV.
- **Buat Pesanan (operator)** — form pesanan baru: pelanggan lama/baru, detail sepatu (merek, warna, ukuran, bahan, kondisi awal), pilihan layanan (Fast Clean, Deep Clean, Unyellowing, Repaint, Kustom), estimasi selesai, pembayaran DP/lunas, dan ringkasan total otomatis. Nomor nota dibuat otomatis.
- **Keuangan (khusus pemilik)** — catat pemasukan lain dan pengeluaran, ringkasan pemasukan/pengeluaran/laba bersih per periode (hari ini, minggu ini, bulan ini, atau kustom), grafik arus kas, dan ekspor CSV.
- **Stok Bahan** — daftar bahan habis pakai, status stok (aman, menipis, kritis), catat barang masuk dan keluar, riwayat perubahan stok, serta cetak label stok ke printer thermal.
- **Pelanggan** — data pelanggan terkumpul otomatis dari order (unik per nomor WhatsApp), lengkap dengan riwayat order dan tombol hubungi via WhatsApp.
- **Pengaturan (khusus pemilik)** — identitas toko, template pesan WhatsApp, batas waktu pengerjaan (SLA), QRIS, ukuran kertas printer thermal, dan informasi penyimpanan data.
- **Notifikasi WhatsApp** — template pesan untuk konfirmasi order, proses, pengeringan, siap diambil, dan selesai. Pesan dibuka lewat link `wa.me`.
- **Pembayaran QRIS** — membuat kode QR pembayaran dinamis dari payload QRIS statis milik toko, plus kode pembayaran untuk transfer/tunai.
- **Cetak thermal** — nota dan label stok dicetak sesuai lebar kertas (mis. 58 mm).

## Hak akses per peran

| Menu / aksi | Pemilik | Operator |
| --- | :---: | :---: |
| Dashboard | Ya | Tidak |
| Order & Status — lihat, ubah status, lunasi, QRIS, nota, WhatsApp | Ya | Ya |
| Order & Status — edit dan hapus order | Ya | Tidak |
| Buat pesanan baru | Tidak | Ya |
| Keuangan | Ya | Tidak |
| Stok Bahan — lihat, catat barang masuk/keluar, riwayat | Ya | Ya |
| Stok Bahan — tambah/edit/hapus bahan, cetak label | Ya | Tidak |
| Pelanggan (lihat riwayat, buka WhatsApp) | Ya | Ya |
| Pengaturan toko, pengguna, dan data | Ya | Tidak |

Pembatasan berlaku di dua lapisan:

1. **Tampilan (React)** — menu dan tombol yang tidak boleh dipakai operator disembunyikan, dan operator diarahkan ke halaman Order.
2. **Database (Supabase RLS)** — policy Row Level Security memakai fungsi `shoecare_is_owner()` sehingga operator tetap tidak bisa mengubah data pemilik walaupun memanggil API langsung.

## Teknologi

- [React 18](https://react.dev/) + [Vite 6](https://vite.dev/) — antarmuka dan build.
- [Supabase](https://supabase.com/) (`@supabase/supabase-js`) — autentikasi email/sandi, database Postgres, dan Row Level Security.
- [lucide-react](https://lucide.dev/) — ikon.
- [qrcode](https://www.npmjs.com/package/qrcode) — membuat gambar QR untuk QRIS.
- CSS biasa (tanpa framework), dipecah per modul di `src/styles/`.

## Cara menjalankan

**Prasyarat:** Node.js 20 atau lebih baru dan npm.

```bash
# 1. Clone repository
git clone https://github.com/irfanaji0104-spec/shoecare-manager.git
cd shoecare-manager

# 2. Pasang dependensi
npm install

# 3. Salin konfigurasi environment
cp .env.example .env
# lalu isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (lihat bagian berikut)

# 4. Jalankan server pengembangan
npm run dev
```

Aplikasi terbuka di `http://127.0.0.1:5173`.

Perintah lain:

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan. |
| `npm run build` | Membuat build produksi ke folder `dist/`. |
| `npm run preview` | Menampilkan hasil build `dist/` secara lokal. |

## Menyiapkan Supabase

1. Buat project baru di [Supabase](https://supabase.com/dashboard).
2. Buka **SQL Editor → New query**, tempel seluruh isi [`supabase/schema.sql`](supabase/schema.sql), lalu jalankan. Skrip ini aman dijalankan berulang kali. Isinya: tabel `profiles` untuk peran pengguna, trigger pembuatan profil otomatis, aktivasi RLS di semua tabel, dan policy akses per peran.
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key** ke file `.env`:

   ```env
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

4. Buka **Authentication → Users → Add user** untuk membuat akun. Isi **User Metadata** dengan `{"role":"owner"}` untuk pemilik atau `{"role":"operator"}` untuk operator. Peran dibaca oleh trigger dan disimpan di tabel `profiles`.
5. Jalankan ulang `npm run dev`.

> Jangan pernah menaruh `service_role` key di file `.env` frontend. Cukup anon key, karena keamanan data dijaga oleh RLS.

## Mode lokal (tanpa Supabase)

Bila `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` kosong, aplikasi otomatis berjalan dalam mode lokal: data disimpan di `localStorage` browser dan data contoh (seed) diisi otomatis saat pertama dibuka. Mode ini berguna untuk demo dan pengembangan tanpa internet.

Akun bawaan mode lokal:

| Username | Password | Peran |
| --- | --- | --- |
| `owner` | `owner123` | Pemilik |
| `operator` | `operator123` | Operator |

Pada mode Supabase, username pendek seperti `owner` dipetakan otomatis ke `owner@shoecare.local`.

## Struktur folder

```text
├─ index.html                 # Halaman utama (entry Vite)
├─ .env.example               # Contoh isi environment
├─ vite.config.js
├─ supabase/
│  └─ schema.sql              # Skema tabel, fungsi, dan policy RLS
├─ site/                      # Konfigurasi deploy aset statis
└─ src/
   ├─ App.jsx                 # Root aplikasi, routing halaman, simpan data
   ├─ main.jsx
   ├─ components/             # Sidebar, modal order/bayar/nota/WhatsApp, form login, dll.
   ├─ pages/
   │  ├─ DashboardPage.jsx    # Ringkasan toko (pemilik)
   │  ├─ OrdersPage.jsx       # Papan Kanban & tabel order
   │  ├─ NewOrderPage.jsx     # Form buat pesanan (operator)
   │  ├─ FinancePage.jsx      # Pemasukan, pengeluaran, arus kas (pemilik)
   │  ├─ StockPage.jsx        # Stok bahan & riwayat
   │  ├─ CustomersPage.jsx    # Data pelanggan
   │  └─ SettingsPage.jsx     # Pengaturan toko, pengguna, data (pemilik)
   ├─ lib/
   │  ├─ constants.js         # Status order, layanan, template WhatsApp, SLA
   │  ├─ domain.js            # Logika bisnis (SLA, arus kas, pesan WhatsApp)
   │  ├─ format.js            # Format rupiah/tanggal, normalisasi nomor WA, CSV
   │  ├─ print.js             # Cetak nota/label ke printer thermal
   │  └─ qris.js              # Pembuatan kode QRIS dinamis
   ├─ services/
   │  ├─ auth.js              # Login/logout (Supabase Auth atau mode lokal)
   │  ├─ database.js          # Muat/simpan data (Supabase atau localStorage)
   │  └─ supabaseClient.js
   ├─ data/seed.js            # Data contoh untuk tampilan awal
   └─ styles/                 # CSS per modul
```

## Keamanan data

- Semua tabel di Supabase memakai **Row Level Security**. Hanya pengguna yang sudah login (`authenticated`) yang bisa membaca data.
- Penulisan data pemilik (keuangan, pengaturan, tambah/hapus bahan) hanya diizinkan untuk peran `owner` lewat fungsi `shoecare_is_owner()`.
- Operator boleh membaca order, mencatat order, memperbarui status order, serta mencatat stok masuk/keluar, tetapi tidak bisa menghapus order atau mengubah master bahan.
- File `.env`, `key.txt`, `node_modules`, dan `dist` tidak ikut ke repository (lihat `.gitignore`).
