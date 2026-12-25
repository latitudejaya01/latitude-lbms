-- =====================================================================
-- 0025 — Catatan/keterangan per foto desain (order_designs.note)
-- Supaya tiap foto desain (mis. jersey 2 varian warna) punya keterangan sendiri.
-- =====================================================================
alter table public.order_designs add column if not exists note text;
