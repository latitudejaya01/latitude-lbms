-- =====================================================================
-- 0019 — Foto katalog, Resi pengiriman, Voucher/Diskon
-- Jalankan di Supabase: SQL Editor > New query > Run. Aman diulang.
-- =====================================================================

-- ---------- FOTO PRODUK (katalog) ----------
alter table public.products add column if not exists image_path text;

-- Bucket PUBLIK untuk foto katalog (boleh dilihat siapa saja)
insert into storage.buckets (id, name, public) values ('catalog', 'catalog', true)
on conflict (id) do nothing;
drop policy if exists catalog_read on storage.objects;
create policy catalog_read on storage.objects for select using (bucket_id = 'catalog');
drop policy if exists catalog_write on storage.objects;
create policy catalog_write on storage.objects for all to authenticated
  using (bucket_id = 'catalog') with check (bucket_id = 'catalog');

-- Katalog publik ikut mengembalikan foto (ganti signature → DROP dulu)
drop function if exists public.public_catalog();
create or replace function public.public_catalog()
returns table(nama text, kategori text, base_price numeric, image_path text)
language sql security definer set search_path = public as $$
  select nama, kategori, base_price, image_path from public.products
  where is_active = true order by kategori nulls last, nama;
$$;
grant execute on function public.public_catalog() to anon, authenticated;

-- ---------- RESI / PENGIRIMAN ----------
alter table public.orders add column if not exists resi text;
alter table public.orders add column if not exists kurir text;

-- ---------- VOUCHER / DISKON ----------
create table if not exists public.vouchers (
  id         uuid primary key default gen_random_uuid(),
  kode       text not null unique,
  tipe       text not null default 'nominal',   -- 'nominal' | 'persen'
  nilai      numeric(16,2) not null default 0,
  aktif      boolean not null default true,
  max_pakai  int,
  terpakai   int not null default 0,
  expired    date,
  created_at timestamptz not null default now()
);
alter table public.vouchers enable row level security;
drop policy if exists vouchers_auth on public.vouchers;
create policy vouchers_auth on public.vouchers for all using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.vouchers to authenticated;

-- Status publik (/track) ikut menampilkan resi & kurir (ganti signature → DROP dulu)
drop function if exists public.get_public_order_status(uuid);
create or replace function public.get_public_order_status(p_id uuid)
returns table(
  work_order_no text, status text, order_date date, deadline date,
  total numeric, paid numeric, nama text, instansi text,
  bank_name text, bank_no text, bank_atasnama text, perusahaan text,
  resi text, kurir text
)
language sql stable security definer set search_path = public as $$
  select
    o.work_order_no, o.status::text, o.order_date, o.deadline, o.total,
    coalesce((select sum(p.amount) from public.payments p where p.order_id = o.id and p.type in ('dp','pelunasan')), 0),
    c.nama_pic, c.instansi,
    (select cs.bank_name     from public.company_settings cs where cs.id = 1),
    (select cs.bank_no       from public.company_settings cs where cs.id = 1),
    (select cs.bank_atasnama from public.company_settings cs where cs.id = 1),
    (select cs.nama          from public.company_settings cs where cs.id = 1),
    o.resi, o.kurir
  from public.orders o
  join public.customers c on c.id = o.customer_id
  where o.id = p_id;
$$;
grant execute on function public.get_public_order_status(uuid) to anon, authenticated;
