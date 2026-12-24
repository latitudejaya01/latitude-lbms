-- 0021: Halaman publik Work Order & Invoice + Approval Work Order
-- Semua idempotent. Jalankan di Supabase SQL Editor.

-- Kolom approval Work Order (acc dari customer)
alter table orders add column if not exists wo_status text;
alter table orders add column if not exists wo_decided_at timestamptz;
alter table orders add column if not exists wo_customer_note text;

-- ====== WORK ORDER publik (read-only, untuk customer) ======
create or replace function get_public_wo(p_id uuid)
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
    'status', o.status,
    'order_date', o.order_date,
    'deadline', o.deadline,
    'alamat_kirim', o.alamat_kirim,
    'metode_kirim', o.metode_kirim,
    'spec_note', o.spec_note,
    'size_chart_note', o.size_chart_note,
    'wo_status', o.wo_status,
    'wo_customer_note', o.wo_customer_note,
    'instansi', c.instansi,
    'nama_pic', c.nama_pic,
    'items', coalesce((
      select jsonb_agg(jsonb_build_object(
        'product_name', i.product_name,
        'material_name', i.material_name,
        'qty', i.qty
      ) order by i.id)
      from order_items i where i.order_id = o.id
    ), '[]'::jsonb),
    'sizes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'no', n.no, 'nama', n.nama, 'size', n.size,
        'no_punggung', n.no_punggung, 'catatan', n.catatan
      ) order by n.no)
      from order_name_list n where n.order_id = o.id
    ), '[]'::jsonb)
  ) end
  from orders o
  left join customers c on c.id = o.customer_id
  where o.id = p_id;
$$;

-- Customer menyetujui / minta revisi Work Order
create or replace function submit_wo_approval(p_id uuid, p_decision text, p_note text)
returns void
language sql
security definer
set search_path = public
as $$
  update orders set
    wo_status = case when p_decision in ('setuju','revisi') then p_decision else wo_status end,
    wo_decided_at = now(),
    wo_customer_note = nullif(p_note, '')
  where id = p_id;
$$;

-- ====== INVOICE publik (read-only, untuk customer) ======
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
    'paid', coalesce((select sum(amount) from payments where order_id = o.id), 0),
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

grant execute on function get_public_wo(uuid) to anon, authenticated;
grant execute on function submit_wo_approval(uuid, text, text) to anon, authenticated;
grant execute on function get_public_invoice(uuid) to anon, authenticated;
