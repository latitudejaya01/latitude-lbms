-- =====================================================================
-- 0010 — Form Customer Publik: customer isi sendiri → masuk jadi lead
-- Jalankan di Supabase SQL Editor. Aman diulang.
-- =====================================================================

-- Fungsi aman: anon boleh menyimpan data customer baru (status 'lead').
-- SECURITY DEFINER agar bisa menulis tanpa login, tapi hanya lewat fungsi ini.
create or replace function public.submit_customer_lead(
  p_nama     text,
  p_instansi text,
  p_whatsapp text,
  p_produk   text,
  p_lokasi   text,
  p_catatan  text
) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_n int;
begin
  if coalesce(btrim(p_nama), '') = '' then
    raise exception 'Nama wajib diisi';
  end if;
  select count(*) into v_n from public.customers;
  v_code := 'CUST-' || lpad((v_n + 1)::text, 3, '0');

  insert into public.customers
    (customer_code, nama_pic, instansi, whatsapp, produk_minat, lokasi, potensi_value, status, source, notes)
  values
    (v_code,
     btrim(p_nama),
     nullif(btrim(coalesce(p_instansi, '')), ''),
     nullif(btrim(coalesce(p_whatsapp, '')), ''),
     nullif(btrim(coalesce(p_produk, '')), ''),
     nullif(btrim(coalesce(p_lokasi, '')), ''),
     0,
     'lead',
     'Form Online',
     nullif(btrim(coalesce(p_catatan, '')), ''));

  return v_code;
end;
$$;

grant execute on function public.submit_customer_lead(text, text, text, text, text, text) to anon, authenticated;
