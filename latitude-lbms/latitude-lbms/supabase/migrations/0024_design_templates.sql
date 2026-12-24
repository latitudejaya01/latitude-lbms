-- =====================================================================
-- 0024 — DESIGN TEMPLATES: template base per jenis produk (PDH, jaket, kaos…)
-- base_path = gambar line-art (bucket 'designs', prefix templates/)
-- jahit  = default Konsep Jahit  (array string)
-- bordir = default Konsep Bordir (array {posisi,ukuran,keterangan,warna})
-- =====================================================================
create table if not exists public.design_templates (
  id         uuid primary key default gen_random_uuid(),
  nama       text not null,
  base_path  text,
  jahit      jsonb not null default '[]'::jsonb,
  bordir     jsonb not null default '[]'::jsonb,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists idx_design_templates_active on public.design_templates(is_active);

alter table public.design_templates enable row level security;
drop policy if exists design_templates_auth on public.design_templates;
create policy design_templates_auth on public.design_templates for all
  using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.design_templates to authenticated;
