-- =====================================================================
-- Migration 0005 — Fitur lanjutan:
-- 1) Pengaturan perusahaan (branding) + 5) kelola pengguna & kode daftar
--    + mencatat pembayaran oleh sales.
-- Jalankan setelah 0001–0004. Aman diulang (idempotent).
-- =====================================================================

-- Pengaturan perusahaan (satu baris, id=1)
create table if not exists public.company_settings (
  id             int primary key default 1,
  nama           text not null default 'Latitude Project',
  tagline        text default 'Konveksi & Custom Apparel',
  alamat         text,
  kota           text,
  kontak         text,
  email          text,
  instagram      text,
  bank_name      text,
  bank_no        text,
  bank_atasnama  text,
  signup_code    text,
  updated_at     timestamptz not null default now(),
  constraint company_singleton check (id = 1)
);

insert into public.company_settings
  (id, nama, tagline, alamat, kota, kontak, instagram, bank_name, bank_no, bank_atasnama, signup_code)
values
  (1, 'Latitude Project', 'Konveksi & Custom Apparel',
   'Kavling BBM Asri, RT 03 RW 04 No. 2A, Sukmajaya',
   'Kota Depok, Jawa Barat 16412',
   '+62 896-3817-0918', '@latitude.project',
   'BCA', '7475208617', 'IHSAN FADHILAH', 'LATITUDE2026')
on conflict (id) do nothing;

alter table public.company_settings enable row level security;
drop policy if exists company_read on public.company_settings;
create policy company_read on public.company_settings for select using (auth.uid() is not null);
drop policy if exists company_owner_write on public.company_settings;
create policy company_owner_write on public.company_settings for all
  using (has_role('owner')) with check (has_role('owner'));

-- Owner dapat mengelola semua profil (untuk menu Kelola Pengguna)
drop policy if exists profiles_owner_all on public.profiles;
create policy profiles_owner_all on public.profiles for all
  using (has_role('owner')) with check (has_role('owner'));

-- Sales boleh mencatat pembayaran (DP/pelunasan) dari halaman order
drop policy if exists sales_payments on public.payments;
create policy sales_payments on public.payments for all
  using (has_role('sales')) with check (has_role('sales'));

-- Validasi kode undangan saat pendaftaran — tanpa membocorkan kodenya ke publik
create or replace function public.check_signup_code(code text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(
    select 1 from public.company_settings
    where id = 1 and coalesce(signup_code,'') <> '' and signup_code = code
  );
$$;
grant execute on function public.check_signup_code(text) to anon, authenticated;
