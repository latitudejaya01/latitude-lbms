-- 0023: Portal pelanggan (RPC) + Quality Control per order. Idempotent.

-- QC per order
alter table orders add column if not exists qc_status text;        -- 'pending' | 'lolos' | 'revisi'
alter table orders add column if not exists qc_note text;
alter table orders add column if not exists qc_checked_at timestamptz;
alter table orders add column if not exists qc_checklist jsonb;    -- [{label, ok}]

-- Portal pelanggan: semua order milik satu customer (read-only, anon)
create or replace function get_public_customer_portal(p_id uuid)
returns jsonb
language sql
security definer
stable
set search_path = public
as $$
  select case when c.id is null then null else jsonb_build_object(
    'id', c.id,
    'nama_pic', c.nama_pic,
    'instansi', c.instansi,
    'perusahaan', (select nama from company_settings limit 1),
    'total_belanja', coalesce((select sum(o.total) from orders o where o.customer_id = c.id), 0),
    'jumlah_order', (select count(*) from orders o where o.customer_id = c.id),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id,
        'work_order_no', o.work_order_no,
        'status', o.status,
        'order_date', o.order_date,
        'deadline', o.deadline,
        'total', o.total,
        'paid', coalesce((select sum(amount) from payments p where p.order_id = o.id), 0),
        'resi', o.resi,
        'kurir', o.kurir
      ) order by o.order_date desc)
      from orders o where o.customer_id = c.id
    ), '[]'::jsonb)
  ) end
  from customers c where c.id = p_id;
$$;

grant execute on function get_public_customer_portal(uuid) to anon, authenticated;
