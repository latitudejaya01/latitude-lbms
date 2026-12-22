-- =====================================================================
-- 0006 — Catatan Produksi & Komplain  +  Rincian Ukuran / Daftar Nama
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ORDER_NOTES — catatan produksi, log komplain, catatan bebas per order
--    kind: 'produksi' | 'komplain' | 'catatan'
--    status: 'proses' | 'selesai'  (dipakai terutama untuk komplain)
-- ---------------------------------------------------------------------
create table if not exists public.order_notes (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  kind        text not null default 'catatan',
  body        text not null,
  tindakan    text,
  status      text not null default 'proses',
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists idx_order_notes_order on public.order_notes(order_id);
create index if not exists idx_order_notes_kind  on public.order_notes(kind);

alter table public.order_notes enable row level security;
drop policy if exists order_notes_all_auth on public.order_notes;
create policy order_notes_all_auth on public.order_notes for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant all on public.order_notes to anon, authenticated;

-- ---------------------------------------------------------------------
-- 2. RINCIAN UKURAN / DAFTAR NAMA — perluas tabel order_name_list
--    Jersey : No | Nama Punggung | No Punggung | Ukuran | Catatan
--    Lainnya: No | Nama Patch    |      -      | Ukuran | Catatan
--    (nama punggung / nama patch sama-sama disimpan di kolom "nama")
-- ---------------------------------------------------------------------
alter table public.order_name_list add column if not exists no_punggung text;
alter table public.order_name_list add column if not exists catatan     text;
alter table public.order_name_list add column if not exists tipe        text;  -- 'jersey' | 'patch'
