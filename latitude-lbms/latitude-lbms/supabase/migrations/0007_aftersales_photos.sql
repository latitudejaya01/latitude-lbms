-- =====================================================================
-- 0007 — After-Sales: Foto dokumentasi customer (HD, via Supabase Storage)
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. BUCKET penyimpanan foto (privat — hanya bisa diakses setelah login)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('aftersales', 'aftersales', false)
on conflict (id) do nothing;

-- Izin: semua user yang login boleh upload / lihat / hapus di bucket ini
drop policy if exists aftersales_rw on storage.objects;
create policy aftersales_rw on storage.objects for all to authenticated
  using (bucket_id = 'aftersales')
  with check (bucket_id = 'aftersales');

-- ---------------------------------------------------------------------
-- 2. TABEL order_photos — menyimpan LINK/path foto (file asli ada di Storage)
-- ---------------------------------------------------------------------
create table if not exists public.order_photos (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  path        text not null,              -- path objek di bucket 'aftersales'
  caption     text,
  created_by  uuid references public.profiles(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index if not exists idx_order_photos_order on public.order_photos(order_id);

alter table public.order_photos enable row level security;
drop policy if exists order_photos_all_auth on public.order_photos;
create policy order_photos_all_auth on public.order_photos for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant all on public.order_photos to anon, authenticated;
