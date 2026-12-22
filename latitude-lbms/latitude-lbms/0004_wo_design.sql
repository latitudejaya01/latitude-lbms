-- Tambahan untuk Work Order: gambar desain/mockup + catatan.
-- Gambar disimpan sebagai data URL (base64) agar tidak perlu setup Storage.
alter table public.orders
  add column if not exists design_url     text,
  add column if not exists design_version text,
  add column if not exists design_note    text,
  add column if not exists spec_note       text;
