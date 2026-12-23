-- =====================================================================
-- 0014 — Slot Logo/Desain per order (5 slot) untuk ditaruh di Work Order
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent). File gambar pakai bucket 'designs' (0012).
-- =====================================================================

create table if not exists public.order_logos (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  slot        smallint not null check (slot between 1 and 5),
  path        text,                          -- path gambar logo di bucket 'designs' (boleh kosong)
  keterangan  text,                          -- posisi/teknik/ukuran/warna, dll
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (order_id, slot)
);
create index if not exists idx_order_logos_order on public.order_logos(order_id);

alter table public.order_logos enable row level security;
drop policy if exists order_logos_auth on public.order_logos;
create policy order_logos_auth on public.order_logos for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.order_logos to authenticated;
