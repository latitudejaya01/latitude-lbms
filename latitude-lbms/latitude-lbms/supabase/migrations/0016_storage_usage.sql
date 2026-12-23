-- =====================================================================
-- 0016 — Fungsi hitung pemakaian storage (untuk indikator di dashboard)
-- Jalankan di Supabase: SQL Editor > New query > tempel seluruh file > Run.
-- Aman dijalankan ulang (idempotent).
-- =====================================================================

-- Jumlah file & total byte per bucket (designs + aftersales).
create or replace function public.storage_usage()
returns table(bucket text, files bigint, bytes bigint)
language sql security definer set search_path = public, storage as $$
  select o.bucket_id::text,
         count(*)::bigint,
         coalesce(sum((o.metadata->>'size')::bigint), 0)::bigint
  from storage.objects o
  where o.bucket_id in ('designs', 'aftersales')
  group by o.bucket_id;
$$;

grant execute on function public.storage_usage() to authenticated;
