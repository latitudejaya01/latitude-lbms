-- =====================================================================
-- 0011 — Kontak publik untuk form /daftar (ambil nomor WA admin dari Pengaturan)
-- Jalankan di Supabase SQL Editor. Aman diulang.
-- =====================================================================
create or replace function public.get_public_contact()
returns table(nama text, kontak text)
language sql stable security definer set search_path = public as $$
  select nama, kontak from public.company_settings where id = 1;
$$;
grant execute on function public.get_public_contact() to anon, authenticated;
