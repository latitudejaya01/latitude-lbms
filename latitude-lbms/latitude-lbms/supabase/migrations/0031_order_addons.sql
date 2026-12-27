-- 0031: Biaya Tambahan (Add-on) per order — mis. lengan panjang, oversize XXXL, dll.
-- Menempel ke sebuah produk (product_ref), menambah biaya, tampil di invoice & WO,
-- TANPA dihitung sebagai produk/ukuran terpisah.

create table if not exists public.order_addons (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_ref text,                       -- untuk produk apa (opsional, mis. "Jersey")
  label text not null,                    -- mis. "Lengan panjang", "Oversize XXXL"
  qty int not null default 1,
  unit_price numeric not null default 0,
  line_total numeric generated always as (qty * unit_price) stored,
  created_at timestamptz not null default now()
);

create index if not exists order_addons_order_idx on public.order_addons(order_id);

alter table public.order_addons enable row level security;

drop policy if exists owner_all on public.order_addons;
create policy owner_all on public.order_addons for all
  using (has_role('owner')) with check (has_role('owner'));

drop policy if exists sales_order_addons on public.order_addons;
create policy sales_order_addons on public.order_addons for all
  using (has_role('sales')) with check (has_role('sales'));

grant select, insert, update, delete on public.order_addons to authenticated;
