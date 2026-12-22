-- =====================================================================
-- Migration 0003 — Profil pengguna dibuat OTOMATIS saat daftar.
-- Menghapus langkah manual isi tabel profiles (sumber error paling umum).
-- User PERTAMA otomatis menjadi 'owner'; berikutnya 'sales' (ubah di profiles bila perlu).
-- Jalankan setelah 0001 & 0002.
-- =====================================================================

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  first_user boolean;
begin
  select not exists (select 1 from public.profiles) into first_user;
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    case when first_user then 'owner'::user_role else 'sales'::user_role end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();
