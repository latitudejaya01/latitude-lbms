-- =====================================================================
-- 0026 — REKAP UKURAN per order (jumlah per size), lepas dari daftar nama.
-- Dipakai saat Excel hanya berisi rekap qty-per-size (tanpa nama per orang).
-- =====================================================================
create table if not exists public.order_size_recap (
  order_id   uuid not null references public.orders(id) on delete cascade,
  size_label text not null,
  qty        integer not null check (qty >= 0),
  primary key (order_id, size_label)
);
create index if not exists idx_order_size_recap_order on public.order_size_recap(order_id);

alter table public.order_size_recap enable row level security;
drop policy if exists order_size_recap_auth on public.order_size_recap;
create policy order_size_recap_auth on public.order_size_recap for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.order_size_recap to authenticated;
