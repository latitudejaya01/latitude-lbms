-- =====================================================================
-- 0013 — Header pengiriman Work Order: alamat kirim, metode kirim, admin/marketing
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

alter table public.orders add column if not exists alamat_kirim    text;
alter table public.orders add column if not exists metode_kirim    text;
alter table public.orders add column if not exists admin_marketing text;

-- Form publik juga langsung mengisi metode kirim yang dipilih customer
-- (replace fungsi 0012 dengan tambahan set metode_kirim).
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
    update public.customers set
      sumber_info = coalesce(sumber_info, nullif(btrim(coalesce(p_sumber, '')), '')),
      instansi    = coalesce(instansi,    nullif(btrim(coalesce(p_instansi, '')), '')),
      updated_at  = now()
    where id = v_cust;
  end if;

  v_notes := concat_ws(E'\n',
    'Pesanan via form online.',
    case when nullif(btrim(coalesce(p_bahan, '')),  '') is not null then 'Bahan: '       || btrim(p_bahan)   end,
    case when nullif(btrim(coalesce(p_kirim, '')),  '') is not null then 'Pengiriman: '  || btrim(p_kirim)   end,
    case when nullif(btrim(coalesce(p_desain, '')), '') is not null then 'Info desain: ' || btrim(p_desain)  end,
    case when nullif(btrim(coalesce(p_catatan, '')),'') is not null then 'Catatan: '     || btrim(p_catatan) end
  );

  insert into public.orders (customer_id, status, order_date, subtotal, discount, total, notes, metode_kirim)
  values (v_cust, 'inquiry', current_date, v_total, 0, v_total, v_notes,
          nullif(btrim(coalesce(p_kirim, '')), ''))
  returning id, work_order_no into v_oid, v_wo;

  insert into public.order_items (order_id, product_name, qty, unit_price, line_total)
  values (v_oid, btrim(p_produk), v_qty, v_price, v_total);

  return query select v_oid, v_wo;
end;
$$;

grant execute on function public.submit_public_order(text, text, text, text, text, int, numeric, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Branding: set Instagram & email resmi Latitude di company_settings
-- ---------------------------------------------------------------------
update public.company_settings
  set instagram = '@latitudeprjct',
      email     = 'latitudeapparelidn@gmail.com'
  where id = 1;
