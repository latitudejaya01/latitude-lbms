-- =====================================================================
-- 0028 — Samakan perhitungan "sudah dibayar" di halaman Status & Invoice.
-- Sebelumnya: Status hanya hitung dp+pelunasan, Invoice hitung SEMUA (termasuk refund).
-- Sekarang keduanya: semua pembayaran KECUALI refund (sama dgn aplikasi).
-- =====================================================================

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
    coalesce((select sum(p.amount) from public.payments p where p.order_id = o.id and p.type <> 'refund'), 0),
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

create or replace function get_public_invoice(p_id uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select case when o.id is null then null else jsonb_build_object(
    'id', o.id,
    'work_order_no', o.work_order_no,
    'perusahaan', (select nama from company_settings limit 1),
    'bank_name', (select bank_name from company_settings limit 1),
    'bank_no', (select bank_no from company_settings limit 1),
    'bank_atasnama', (select bank_atasnama from company_settings limit 1),
    'instansi', c.instansi,
    'nama_pic', c.nama_pic,
    'order_date', o.order_date,
    'due_date', o.due_date,
    'total', o.total,
    'discount', o.discount,
    'tax_percent', o.tax_percent,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', i.product_name,
        'qty', i.qty,
        'unit_price', i.unit_price,
        'line_total', i.line_total
      ) order by i.id)
      from order_items i where i.order_id = o.id
    ), '[]'::jsonb),
    'paid', coalesce((select sum(amount) from payments where order_id = o.id and type <> 'refund'), 0),
    'payments', coalesce((
      select jsonb_agg(jsonb_build_object(
        'type', p.type, 'amount', p.amount, 'method', p.method, 'paid_at', p.paid_at
      ) order by p.paid_at)
      from payments p where p.order_id = o.id
    ), '[]'::jsonb)
  ) end
  from orders o
  left join customers c on c.id = o.customer_id
  where o.id = p_id;
$$;
grant execute on function get_public_invoice(uuid) to anon, authenticated;
