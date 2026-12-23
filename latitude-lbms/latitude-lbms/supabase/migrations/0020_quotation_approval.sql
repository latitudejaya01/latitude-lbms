-- =====================================================================
-- 0020 — Penawaran/Quotation + Approval desain online
-- Jalankan di Supabase: SQL Editor > New query > Run. Aman diulang.
-- =====================================================================

-- ---------- PENAWARAN / QUOTATION ----------
create table if not exists public.quotations (
  id          uuid primary key default gen_random_uuid(),
  no          text,
  nama        text not null,
  instansi    text,
  whatsapp    text,
  items       jsonb not null default '[]'::jsonb,   -- [{produk, qty, harga}]
  catatan     text,
  total       numeric(16,2) not null default 0,
  valid_until date,
  status      text not null default 'draft',        -- draft | terkirim | disetujui | ditolak
  order_id    uuid references public.orders(id) on delete set null,
  created_at  timestamptz not null default now()
);
alter table public.quotations enable row level security;
drop policy if exists quotations_auth on public.quotations;
create policy quotations_auth on public.quotations for all using (auth.uid() is not null) with check (auth.uid() is not null);
grant select, insert, update, delete on public.quotations to authenticated;

-- ---------- APPROVAL DESAIN ----------
alter table public.orders add column if not exists design_status text;
alter table public.orders add column if not exists design_decided_at timestamptz;
alter table public.orders add column if not exists design_customer_note text;

-- Data untuk halaman approval publik (gambar desain = data URL base64 di kolom design_url)
create or replace function public.get_public_approval(p_id uuid)
returns table(work_order_no text, nama text, design_url text, design_note text, design_status text, perusahaan text)
language sql stable security definer set search_path = public as $$
  select o.work_order_no, c.nama_pic, o.design_url, o.design_note, coalesce(o.design_status, 'pending'),
         (select cs.nama from public.company_settings cs where cs.id = 1)
  from public.orders o join public.customers c on c.id = o.customer_id
  where o.id = p_id;
$$;
grant execute on function public.get_public_approval(uuid) to anon, authenticated;

-- Customer kirim keputusan approval
create or replace function public.submit_design_approval(p_id uuid, p_decision text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.orders set
    design_status        = case when p_decision = 'setuju' then 'disetujui' else 'revisi' end,
    design_decided_at    = now(),
    design_customer_note = nullif(btrim(coalesce(p_note, '')), '')
  where id = p_id;
end; $$;
grant execute on function public.submit_design_approval(uuid, text, text) to anon, authenticated;
