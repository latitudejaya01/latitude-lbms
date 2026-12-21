# Latitude Business Management System (LBMS) — Tahap 1

Aplikasi web manajemen bisnis konveksi **Latitude Project**. Dibangun dengan
**Next.js (App Router) + TypeScript + Tailwind CSS + Supabase (PostgreSQL + Auth + RLS)**.

Sudah termasuk:
- **Login & hak akses per peran**, **Dashboard Owner**
- **Customer & CRM** — list, tambah, **edit & hapus**
- **Sales & Order** — list, tambah (nomor WO, invoice & piutang **otomatis**),
  **halaman detail** + pipeline + maju status + hapus, serta **cetak Work Order & Invoice** (PDF)
- **Keuangan (Tahap 2)** — catat pembayaran (DP/pelunasan) & pengeluaran (HPP/Opex),
  **laba rugi & arus kas** otomatis, pantau DP titipan, piutang, utang
- **Produksi & Inventory (Tahap 3)** — job produksi (progres, status, QC), stok bahan
  dengan alert menipis, tambah bahan & mutasi stok masuk/keluar
- **Data ukuran & daftar nama per order** — input massal (tempel), rekap per size,
  tercetak penuh di Work Order
- **Marketing & Social Media (Tahap 4)** — database prospek + kampanye + funnel konversi,
  kalender konten sosial media dengan status
- **Analisis & AI (Tahap 5)** — produk terlaris, tren penjualan, **pengingat deadline**,
  rekomendasi otomatis, dan **Asisten Analisis AI** (opsional, pakai ANTHROPIC_API_KEY)

> Panduan setup lengkap langkah demi langkah ada di **`SETUP_GUIDE.md`**.

---

## 1. Prasyarat
- Node.js 18+ dan npm
- Akun [Supabase](https://supabase.com) (gratis) dan [Vercel](https://vercel.com) (untuk deploy)

## 2. Setup database (Supabase)
1. Buat project baru di Supabase.
2. Buka **SQL Editor → New query**, tempel isi `supabase/migrations/0001_init.sql`, lalu **Run**.
   Ini membuat 27 tabel, enum, index, view, trigger (termasuk **nomor WO otomatis** dan
   **auto-buat invoice + piutang**), serta **Row Level Security** per peran.
   Lalu jalankan `supabase/migrations/0002_order_name_list.sql` (tabel daftar nama WO)
   dan `supabase/migrations/0003_auto_profile.sql` (profil otomatis; user pertama = Owner).
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key**.

## 3. Konfigurasi aplikasi
```bash
npm install
cp .env.example .env.local   # lalu isi dua nilai di bawah
```
`.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...
```

## 4. Membuat pengguna pertama (Owner)
1. Supabase Dashboard → **Authentication → Users → Add user** (isi email & password).
2. Supabase → **Table editor → profiles → Insert row**:
   - `id` = salin **User UID** dari langkah 1
   - `full_name` = nama, `role` = `owner`
   (Peran lain: `finance`, `marketing`, `sales`, `produksi`, `gudang`.)

> Tip: bisa juga membuat trigger `on auth.user created` untuk mengisi `profiles`
> otomatis — lihat dokumentasi Supabase. Untuk Tahap 1, isi manual sudah cukup.

## 5. Jalankan
```bash
npm run dev      # http://localhost:3000
```
Masuk dengan email & password tadi. Menu menyesuaikan peran.

## 6. Deploy ke Vercel
1. Push project ke GitHub.
2. Di Vercel: **New Project → Import** repo tsb.
3. Tambahkan 2 environment variable yang sama seperti `.env.local`.
4. Deploy. Atur domain bila perlu.

---

## Struktur
```
app/
  login/                 Halaman masuk
  (app)/                 Rute terproteksi (butuh login)
    dashboard/           Dashboard Owner (KPI real-time)
    customers/           Customer & CRM (list + tambah)
    orders/              Sales & Order (list + tambah, WO/invoice otomatis)
components/              Sidebar, Topbar, form tambah, dsb.
lib/
  supabase/              Client (browser), server, middleware
  auth.ts  format.ts  nav.ts  types.ts
supabase/migrations/     0001_init.sql (skema database lengkap)
middleware.ts            Proteksi rute + refresh sesi
```

## Keamanan
- Setiap query melewati **RLS** di PostgreSQL — akses dipaksakan di level data, bukan
  hanya di tampilan. Owner akses penuh; peran lain terbatas sesuai modul.
- Jangan pernah menaruh **service_role key** di aplikasi ini (cukup anon key).

## Roadmap lanjutan
- ✅ Tahap 1 — Core System (login, dashboard, CRM, order, cetak WO/invoice)
- ✅ Tahap 2 — Keuangan (pembayaran, HPP, laba rugi, arus kas)
- ✅ Tahap 3 — Produksi & Inventory (job, QC, stok, mutasi)
- ✅ Tahap 4 — Marketing & Social Media (prospek, kampanye, konten)
- ✅ Tahap 5 — Analisis & AI (insights, pengingat deadline, rekomendasi, AI opsional)

Seluruh 5 tahap roadmap sudah terpasang. Pengembangan lanjutan: integrasi WhatsApp,
notifikasi terjadwal (Vercel Cron), dan ekspor PDF/Excel laporan.
