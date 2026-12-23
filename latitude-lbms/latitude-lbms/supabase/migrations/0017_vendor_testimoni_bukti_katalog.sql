-- =====================================================================
-- 0017 — Vendor/Penjahit, Bukti pengeluaran, Testimoni, Katalog publik
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

-- ---------- VENDOR / PENJAHIT ----------
create table if not exists public.vendors (
  id           uuid primary key default gen_random_uuid(),
  nama         text not null,
  whatsapp     text,
  spesialisasi text,                    -- mis. jersey, bordir, sablon
  kota         text,
  catatan      text,
  aktif        boolean not null default true,
  created_at   timestamptz not null default now()
);
alter table public.vendors enable row level security;
drop policy if exists vendors_auth on public.vendors;
create policy vendors_auth on public.vendors for all using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.vendors to authenticated;

alter table public.orders add column if not exists vendor_id uuid references public.vendors(id) on delete set null;

create table if not exists public.vendor_payments (
  id         uuid primary key default gen_random_uuid(),
  vendor_id  uuid not null references public.vendors(id) on delete cascade,
  order_id   uuid references public.orders(id) on delete set null,
  amount     numeric(16,2) not null check (amount > 0),
  note       text,
  paid_at    date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists idx_vendor_payments_vendor on public.vendor_payments(vendor_id);
alter table public.vendor_payments enable row level security;
drop policy if exists vendor_payments_auth on public.vendor_payments;
create policy vendor_payments_auth on public.vendor_payments for all using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.vendor_payments to authenticated;

-- ---------- BUKTI PENGELUARAN ----------
alter table public.expenses add column if not exists bukti_path text;

-- ---------- TESTIMONI ----------
create table if not exists public.testimonials (
  id         uuid primary key default gen_random_uuid(),
  order_id   uuid references public.orders(id) on delete set null,
  nama       text not null,
  instansi   text,
  rating     smallint check (rating between 1 and 5),
  pesan      text,
  approved   boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.testimonials enable row level security;
drop policy if exists testimonials_auth on public.testimonials;
create policy testimonials_auth on public.testimonials for all using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.testimonials to authenticated;

-- Kirim testimoni dari publik (anon)
create or replace function public.submit_testimonial(p_nama text, p_instansi text, p_rating int, p_pesan text, p_order text)
returns void language plpgsql security definer set search_path = public as $$
declare v_oid uuid;
begin
  if coalesce(btrim(p_nama), '') = '' then raise exception 'Nama wajib diisi'; end if;
  begin v_oid := nullif(btrim(coalesce(p_order, '')), '')::uuid; exception when others then v_oid := null; end;
  insert into public.testimonials (order_id, nama, instansi, rating, pesan, approved)
  values (v_oid, btrim(p_nama), nullif(btrim(coalesce(p_instansi, '')), ''),
          greatest(1, least(5, coalesce(p_rating, 5))), nullif(btrim(coalesce(p_pesan, '')), ''), false);
end; $$;
grant execute on function public.submit_testimonial(text, text, int, text, text) to anon, authenticated;

-- Testimoni yang disetujui (untuk halaman publik)
create or replace function public.public_testimonials()
returns table(nama text, instansi text, rating smallint, pesan text, created_at timestamptz)
language sql security definer set search_path = public as $$
  select nama, instansi, rating, pesan, created_at
  from public.testimonials where approved = true order by created_at desc limit 30;
$$;
grant execute on function public.public_testimonials() to anon, authenticated;

-- ---------- KATALOG PUBLIK ----------
create or replace function public.public_catalog()
returns table(nama text, kategori text, base_price numeric)
language sql security definer set search_path = public as $$
  select nama, kategori, base_price from public.products
  where is_active = true order by kategori nulls last, nama;
$$;
grant execute on function public.public_catalog() to anon, authenticated;
