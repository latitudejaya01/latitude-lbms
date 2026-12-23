-- =====================================================================
-- 0009 — Riwayat Aktivitas (Audit Log) + Invoice Pro (diskon/PPN/jatuh tempo)
-- Jalankan di Supabase SQL Editor. Aman diulang.
-- =====================================================================

-- 1) Riwayat aktivitas
create table if not exists public.activity_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid references public.profiles(id) on delete set null,
  user_name  text,
  action     text not null,   -- buat | ubah | hapus | bayar | status | lainnya
  entity     text,            -- order | customer | pembayaran | pengeluaran | produksi
  label      text,            -- keterangan singkat
  created_at timestamptz not null default now()
);
create index if not exists idx_activity_created on public.activity_log(created_at desc);
alter table public.activity_log enable row level security;
drop policy if exists activity_all_auth on public.activity_log;
create policy activity_all_auth on public.activity_log for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant all on public.activity_log to anon, authenticated;

-- 2) Invoice pro: diskon, PPN, jatuh tempo
alter table public.orders add column if not exists discount    numeric(16,2) not null default 0;
alter table public.orders add column if not exists tax_percent numeric(5,2)  not null default 0;
alter table public.orders add column if not exists due_date    date;
