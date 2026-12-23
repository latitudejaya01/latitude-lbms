-- =====================================================================
-- 0012 — Form publik jadi Customer + Sales Order OTOMATIS, + upload mentahan
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Kolom "tahu Latitude dari mana" di customers
-- ---------------------------------------------------------------------
alter table public.customers add column if not exists sumber_info text;

-- ---------------------------------------------------------------------
-- 2. BUCKET 'designs' — file mentahan logo/desain dari customer
--    Privat: upload boleh anon (form publik), baca/hapus hanya yg login.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('designs', 'designs', false)
on conflict (id) do nothing;

-- anon & authenticated boleh UPLOAD ke bucket designs
drop policy if exists designs_insert_public on storage.objects;
create policy designs_insert_public on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'designs');

-- user login boleh lihat / unduh / hapus (buat signed URL, hapus file)
drop policy if exists designs_rw_auth on storage.objects;
create policy designs_rw_auth on storage.objects for all to authenticated
  using (bucket_id = 'designs')
  with check (bucket_id = 'designs');

-- ---------------------------------------------------------------------
-- 3. TABEL order_designs — catatan file mentahan per order (file di Storage)
-- ---------------------------------------------------------------------
create table if not exists public.order_designs (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references public.orders(id) on delete cascade,
  path        text not null,                 -- path objek di bucket 'designs'
  filename    text,                          -- nama file asli
  source      text not null default 'customer',
  created_at  timestamptz not null default now()
);
create index if not exists idx_order_designs_order on public.order_designs(order_id);

alter table public.order_designs enable row level security;
drop policy if exists order_designs_read_auth on public.order_designs;
create policy order_designs_read_auth on public.order_designs for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, delete on public.order_designs to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. RPC submit_public_order — 1 panggilan: buat/temukan customer + order + item
--    Dipakai form publik /daftar. SECURITY DEFINER = jalan tanpa login.
-- ---------------------------------------------------------------------
create or replace function public.submit_public_order(
  p_nama     text,
  p_instansi text,
  p_whatsapp text,
  p_sumber   text,
  p_produk   text,
  p_qty      int,
  p_harga    numeric,
  p_bahan    text,
  p_kirim    text,
  p_desain   text,
  p_catatan  text
) returns table(order_id uuid, wo text)
language plpgsql security definer set search_path = public as $$
declare
  v_cust  uuid;
  v_wa    text := nullif(btrim(coalesce(p_whatsapp, '')), '');
  v_qty   int  := greatest(coalesce(p_qty, 0), 0);
  v_price numeric := greatest(coalesce(p_harga, 0), 0);
  v_total numeric := v_qty * v_price;
  v_code  text;
  v_n     int;
  v_notes text;
  v_oid   uuid;
  v_wo    text;
begin
  if coalesce(btrim(p_nama), '') = '' then raise exception 'Nama wajib diisi'; end if;
  if coalesce(btrim(coalesce(p_produk, '')), '') = '' then raise exception 'Produk wajib diisi'; end if;
  if v_qty <= 0 then raise exception 'Jumlah pesanan wajib diisi'; end if;

  -- cari customer berdasarkan nomor WA (hanya angka); kalau belum ada → buat baru
  if v_wa is not null then
    select id into v_cust from public.customers
      where regexp_replace(coalesce(whatsapp, ''), '[^0-9]', '', 'g') = regexp_replace(v_wa, '[^0-9]', '', 'g')
      limit 1;
  end if;

  if v_cust is null then
    select count(*) into v_n from public.customers;
    v_code := 'CUST-' || lpad((v_n + 1)::text, 3, '0');
    insert into public.customers
      (customer_code, nama_pic, instansi, whatsapp, produk_minat, source, sumber_info, potensi_value, status, notes)
    values
      (v_code, btrim(p_nama), nullif(btrim(coalesce(p_instansi, '')), ''), v_wa,
       nullif(btrim(coalesce(p_produk, '')), ''), 'Form Online',
       nullif(btrim(coalesce(p_sumber, '')), ''), v_total, 'deal',
       'Didaftarkan via form online')
    returning id into v_cust;
  else
    -- lengkapi data yang masih kosong, jangan timpa yang sudah ada
    update public.customers set
      sumber_info = coalesce(sumber_info, nullif(btrim(coalesce(p_sumber, '')), '')),
      instansi    = coalesce(instansi,    nullif(btrim(coalesce(p_instansi, '')), '')),
      updated_at  = now()
    where id = v_cust;
  end if;

  -- ringkasan detail pesanan → disimpan di catatan order
  v_notes := concat_ws(E'\n',
    'Pesanan via form online.',
    case when nullif(btrim(coalesce(p_bahan, '')),  '') is not null then 'Bahan: '       || btrim(p_bahan)   end,
    case when nullif(btrim(coalesce(p_kirim, '')),  '') is not null then 'Pengiriman: '  || btrim(p_kirim)   end,
    case when nullif(btrim(coalesce(p_desain, '')), '') is not null then 'Info desain: ' || btrim(p_desain)  end,
    case when nullif(btrim(coalesce(p_catatan, '')),'') is not null then 'Catatan: '     || btrim(p_catatan) end
  );

  insert into public.orders (customer_id, status, order_date, subtotal, discount, total, notes)
  values (v_cust, 'inquiry', current_date, v_total, 0, v_total, v_notes)
  returning id, work_order_no into v_oid, v_wo;

  insert into public.order_items (order_id, product_name, qty, unit_price, line_total)
  values (v_oid, btrim(p_produk), v_qty, v_price, v_total);

  return query select v_oid, v_wo;
end;
$$;

grant execute on function public.submit_public_order(text, text, text, text, text, int, numeric, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. RPC record_order_design — catat file mentahan yang sudah di-upload
-- ---------------------------------------------------------------------
create or replace function public.record_order_design(
  p_order_id uuid,
  p_path     text,
  p_filename text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_order_id is null or coalesce(btrim(p_path), '') = '' then
    raise exception 'Data file tidak lengkap';
  end if;
  insert into public.order_designs (order_id, path, filename, source)
  values (p_order_id, btrim(p_path), nullif(btrim(coalesce(p_filename, '')), ''), 'customer');
end;
$$;

grant execute on function public.record_order_design(uuid, text, text) to anon, authenticated;
