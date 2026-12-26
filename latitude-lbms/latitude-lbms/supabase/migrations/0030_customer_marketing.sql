-- 0030: simpan "Marketing / Sales (project dari siapa)" di level customer,
-- supaya bisa diisi walau customer belum punya order. Nilai ini juga disebar
-- ke orders.admin_marketing saat diedit di CRM & diwarisi order baru.

alter table public.customers add column if not exists marketing text;
