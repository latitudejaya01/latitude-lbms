# Panduan Setup & Deploy LBMS — Langkah demi Langkah

Panduan lengkap menjalankan Latitude Business Management System dari nol sampai online.
Tidak perlu pengalaman coding mendalam — ikuti urut dari atas.

> Butuh ±30–45 menit. Siapkan: laptop, koneksi internet, dan email.

---

## BAGIAN A — Buat Database (Supabase)

### A1. Daftar & buat project
1. Buka **https://supabase.com** → **Start your project** → masuk dengan Google/GitHub.
2. **New project**:
   - Name: `latitude-lbms`
   - Database Password: buat password kuat, **simpan** (dipakai bila akses DB langsung).
   - Region: **Southeast Asia (Singapore)** (paling dekat).
3. Klik **Create new project**, tunggu ±2 menit sampai siap.

### A2. Jalankan skema database
1. Sidebar kiri → **SQL Editor** → **New query**.
2. Buka file `supabase/migrations/0001_init.sql`, **salin seluruh isinya**, tempel, klik **Run** (atau Ctrl/Cmd+Enter).
   - Muncul "Success. No rows returned" = berhasil (27 tabel, trigger, RLS terpasang).
3. **New query** lagi → salin isi `supabase/migrations/0002_order_name_list.sql` → **Run**.
   - Ini menambah tabel daftar nama untuk Work Order penuh.
4. **New query** lagi → salin isi `supabase/migrations/0003_auto_profile.sql` → **Run**.
   - Ini membuat profil pengguna **otomatis** saat daftar, dan **user pertama otomatis jadi Owner**.

### A3. Ambil kunci API
1. Sidebar → **Project Settings** (ikon gerigi) → **API**.
2. Catat dua nilai ini:
   - **Project URL** → contoh `https://abcd1234.supabase.co`
   - **Project API keys → anon / public** → string panjang `eyJ...`
   > Jangan pakai `service_role` key untuk aplikasi ini.

### A4. Buat akun pengguna pertama (Owner) — OTOMATIS
1. Sidebar → **Authentication → Users → Add user → Create new user**.
   - Email & password (mis. email kamu). Centang **Auto Confirm User**. Create.
2. Selesai. Berkat migration 0003, **profil otomatis dibuat** dan **user pertama ini
   otomatis menjadi Owner** — tidak perlu isi tabel manual.

> Untuk anggota tim lain: cukup **Add user** di Authentication. Mereka otomatis dapat
> peran `sales`. Untuk mengubah peran (mis. jadi `finance`/`marketing`/`produksi`/`gudang`),
> buka **Table Editor → profiles**, edit kolom `role` pada baris orang itu.

---

## BAGIAN B — Jalankan Aplikasi di Komputer

### B1. Prasyarat
- Install **Node.js** versi 18 atau 20 dari https://nodejs.org (pilih LTS).
- Cek di terminal: `node -v` (harus muncul v18/v20).

### B2. Konfigurasi
Di folder project, lewat terminal:
```bash
npm install
cp .env.example .env.local
```
Buka `.env.local`, isi dengan nilai dari langkah **A3**:
```
NEXT_PUBLIC_SUPABASE_URL=https://abcd1234.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
```
Simpan.

### B3. Jalankan
```bash
npm run dev
```
Buka **http://localhost:3000** → login dengan email & password dari **A4**.
Menu akan menyesuaikan peran. Coba: tambah customer → buat order (nomor WO otomatis)
→ buka detailnya → isi daftar nama → cetak Work Order & Invoice.

---

## BAGIAN C — Online-kan (Deploy ke Vercel)

### C1. Taruh kode di GitHub
1. Buat akun **https://github.com** (jika belum) → **New repository** → nama `latitude-lbms` → Private → Create.
2. Di folder project:
```bash
git init
git add .
git commit -m "LBMS awal"
git branch -M main
git remote add origin https://github.com/USERNAME/latitude-lbms.git
git push -u origin main
```
(Ganti `USERNAME`.)

### C2. Deploy
1. Buka **https://vercel.com** → **Sign up** dengan GitHub.
2. **Add New → Project** → **Import** repo `latitude-lbms`.
3. Bagian **Environment Variables**, tambahkan dua variabel (sama persis dengan `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Klik **Deploy**. Tunggu ±2 menit → dapat URL `https://latitude-lbms-xxxx.vercel.app`.
5. (Opsional) **Settings → Domains** untuk pasang domain sendiri.

> Update ke depan: cukup `git push`, Vercel otomatis deploy ulang.

---

## Troubleshooting
- **Login gagal "Invalid credentials"** → pastikan user dibuat di Authentication & barisnya ada di `profiles` (A4).
- **Halaman kosong / data tidak muncul** → cek `.env.local` benar, dan migration 0001 sudah di-Run.
- **"relation ... does not exist"** → migration belum dijalankan; ulangi A2.
- **Build error di Vercel** → pastikan 2 environment variable sudah diisi di Vercel (C1 langkah 3).
- **Role tidak bisa akses modul** → itu normal (RLS). Ubah `role` di tabel `profiles` bila perlu.

Kalau tersangkut di langkah mana pun, kirim pesan error-nya — aku bantu arahkan.
