-- =====================================================================
-- Migration 0002 — Daftar nama & ukuran per order (untuk Work Order penuh)
-- Jalankan setelah 0001_init.sql.
-- =====================================================================

create table if not exists order_name_list (
  id        uuid primary key default gen_random_uuid(),
  order_id  uuid not null references orders(id) on delete cascade,
  no        integer,
  nama      text not null,
  size      text,
  checked   boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists idx_name_list_order on order_name_list(order_id);

alter table order_name_list enable row level security;

create policy owner_all on order_name_list for all
  using (has_role('owner')) with check (has_role('owner'));
create policy sales_name_list on order_name_list for all
  using (has_role('sales','marketing')) with check (has_role('sales','marketing'));
create policy produksi_name_list_read on order_name_list for select
  using (has_role('produksi','gudang'));
