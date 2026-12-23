-- =====================================================================
-- 0018 — Kategori customer (Sekolah, Kampus, Perusahaan, Organisasi, dll)
-- Jalankan di Supabase: SQL Editor > New query > Run. Aman diulang.
-- =====================================================================
alter table public.customers add column if not exists kategori text;
