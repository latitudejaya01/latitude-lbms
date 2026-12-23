-- =====================================================================
-- 0015 — Size Chart: pustaka per jenis produk + override per order
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent). Gambar pakai bucket 'designs' (0012).
-- =====================================================================

-- Pustaka size chart per jenis produk (Jersey, PDH, Kaos, ...). Global, upload sekali.
create table if not exists public.size_charts (
  id          uuid primary key default gen_random_uuid(),
  jenis       text not null unique,          -- "Jersey", "PDH", dst
  path        text,                           -- gambar size chart di bucket 'designs'
  keterangan  text,
  updated_at  timestamptz not null default now()
);

alter table public.size_charts enable row level security;
drop policy if exists size_charts_auth on public.size_charts;
create policy size_charts_auth on public.size_charts for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.size_charts to authenticated;

-- Override per order (opsional): kalau diisi, dipakai menggantikan size chart pustaka.
alter table public.orders add column if not exists size_chart_path text;
alter table public.orders add column if not exists size_chart_note text;
