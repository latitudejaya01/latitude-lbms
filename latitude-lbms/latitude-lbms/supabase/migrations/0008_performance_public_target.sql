-- =====================================================================
-- 0008 — Kinerja Sales + Link Publik Status Order + Target Bulanan
-- Jalankan di Supabase SQL Editor. Aman diulang (idempotent).
-- =====================================================================

-- 1) Atribusi order ke sales pembuatnya
alter table public.orders add column if not exists created_by uuid references public.profiles(id) on delete set null;

-- 2) Target omzet bulanan + persentase komisi (disetel Owner di Pengaturan)
alter table public.company_settings add column if not exists target_bulanan numeric(16,2) not null default 0;
alter table public.company_settings add column if not exists komisi_persen  numeric(5,2)  not null default 0;

-- 3) Fungsi status order PUBLIK (dipakai halaman /track tanpa login).
--    SECURITY DEFINER → bisa dibaca anon, tapi hanya field yang aman.
create or replace function public.get_public_order_status(p_id uuid)
returns table(
  work_order_no text, status text, order_date date, deadline date,
  total numeric, paid numeric, nama text, instansi text,
  bank_name text, bank_no text, bank_atasnama text, perusahaan text
)
language sql stable security definer set search_path = public as $$
  select
    o.work_order_no, o.status::text, o.order_date, o.deadline, o.total,
    coalesce((select sum(p.amount) from public.payments p where p.order_id = o.id and p.type in ('dp','pelunasan')), 0),
    c.nama_pic, c.instansi,
    (select cs.bank_name    from public.company_settings cs where cs.id = 1),
    (select cs.bank_no      from public.company_settings cs where cs.id = 1),
    (select cs.bank_atasnama from public.company_settings cs where cs.id = 1),
    (select cs.nama         from public.company_settings cs where cs.id = 1)
  from public.orders o
  join public.customers c on c.id = o.customer_id
  where o.id = p_id;
$$;
grant execute on function public.get_public_order_status(uuid) to anon, authenticated;
