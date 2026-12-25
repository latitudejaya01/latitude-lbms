-- =====================================================================
-- 0027 — Bonus/free qty per item: menambah jumlah pcs produksi, TIDAK menambah harga.
-- Contoh: qty 65 (dibayar) + bonus 1 (gratis) = 66 pcs diproduksi, harga tetap 65 × unit.
-- =====================================================================
alter table public.order_items add column if not exists bonus_qty integer not null default 0;
