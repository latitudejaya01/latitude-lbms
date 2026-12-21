-- =====================================================================
-- LATITUDE BUSINESS MANAGEMENT SYSTEM (LBMS)
-- Skema Database — PostgreSQL / Supabase
-- Mata uang: IDR (Rupiah)  |  Zona waktu: Asia/Jakarta
-- Versi 1.0 — 2026-12-19
-- =====================================================================
-- Cara pakai di Supabase:
--   1. Buka project Supabase > SQL Editor > New query
--   2. Tempel seluruh file ini, lalu Run.
--   3. Tabel, enum, index, trigger, dan RLS policy akan terbuat.
-- Catatan: jalankan di database kosong. Urutan sudah memperhatikan
-- dependensi foreign key.
-- =====================================================================

-- Supabase sudah menyediakan extension pgcrypto (gen_random_uuid).
create extension if not exists pgcrypto;

-- Zona waktu default sesi (opsional, laporan tetap simpan timestamptz)
set timezone = 'Asia/Jakarta';

-- =====================================================================
-- 0. ENUM / TIPE DATA
-- =====================================================================
create type user_role        as enum ('owner','finance','marketing','sales','produksi','gudang');
create type lead_status      as enum ('lead','follow_up','deal','lost');
create type prospect_type    as enum ('kampus','organisasi','perusahaan','komunitas');
create type prospect_status  as enum ('baru','pendekatan','tertarik','negosiasi','deal','batal');
create type interaction_kind as enum ('whatsapp','telepon','email','meeting','kunjungan','lainnya');

-- Pipeline order 11 tahap (sesuai alur bisnis konveksi)
create type order_status as enum (
  'inquiry','konsultasi','desain_mockup','approval_desain','quotation',
  'deal_dp','produksi','quality_control','packaging','pelunasan_pengiriman','aftersales'
);

create type payment_type     as enum ('dp','pelunasan','refund','lainnya');
create type payment_method    as enum ('transfer','tunai','kartu','qris');
create type expense_category  as enum ('bahan_baku','vendor_produksi','gaji_komisi','operasional','marketing','lainnya');
create type settlement_status as enum ('open','partial','paid','overdue');
create type qc_result         as enum ('belum','proses','lolos','revisi','gagal');
create type production_status as enum ('antrian','berjalan','qc','selesai','tertunda');

create type material_category as enum ('kain','benang','bordir','aksesori','sablon','packaging','barang_jadi');
create type stock_move_type   as enum ('masuk','keluar','adjustment');

create type content_platform  as enum ('instagram','tiktok','facebook','lainnya');
create type content_status    as enum ('draft','review','terjadwal','published');
create type campaign_status   as enum ('draft','berjalan','selesai','dihentikan');
create type commission_status as enum ('pending','disetujui','dibayar');
create type audit_action      as enum ('insert','update','delete');

-- =====================================================================
-- FUNGSI BANTU: updated_at otomatis
-- =====================================================================
create or replace function set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- =====================================================================
-- 1. USERS (profiles) — akun pengguna, terhubung ke Supabase Auth
--    auth.users dikelola Supabase; tabel ini menyimpan data aplikasi.
-- =====================================================================
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  role        user_role not null default 'sales',
  phone       text,
  avatar_url  text,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index idx_profiles_role on profiles(role);

-- =====================================================================
-- 2. EMPLOYEES — data karyawan (bisa punya akun login atau tidak)
-- =====================================================================
create table employees (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid references profiles(id) on delete set null,
  nama         text not null,
  jabatan      text not null,
  role         user_role not null default 'sales',
  phone        text,
  email        text,
  join_date    date default current_date,
  base_salary  numeric(14,2) not null default 0,   -- IDR
  target_note  text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_employees_role on employees(role);
create index idx_employees_active on employees(is_active);

-- =====================================================================
-- 4. LEADS — calon pelanggan (top of funnel), bisa dikonversi ke customer
-- =====================================================================
create table leads (
  id            uuid primary key default gen_random_uuid(),
  nama_pic      text not null,
  instansi      text,
  whatsapp      text,
  instagram     text,
  lokasi        text,
  source        text,                       -- Instagram, referral, WhatsApp, TikTok
  produk_minat  text,
  potensi_value numeric(14,2) default 0,    -- estimasi nominal, IDR
  status        lead_status not null default 'lead',
  assigned_to   uuid references employees(id) on delete set null,
  lost_reason   text,                       -- alasan gagal closing
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index idx_leads_status on leads(status);
create index idx_leads_assigned on leads(assigned_to);

-- =====================================================================
-- 3. CUSTOMERS — pelanggan (sudah/hampir deal)
-- =====================================================================
create table customers (
  id              uuid primary key default gen_random_uuid(),
  customer_code   text unique not null,       -- CUST-001
  nama_pic        text not null,
  instansi        text,
  whatsapp        text,
  instagram       text,
  lokasi          text,
  source          text,
  produk_minat    text,
  potensi_value   numeric(14,2) default 0,
  status          lead_status not null default 'deal',
  pic_employee_id uuid references employees(id) on delete set null,
  from_lead_id    uuid references leads(id) on delete set null,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index idx_customers_status on customers(status);
create index idx_customers_pic on customers(pic_employee_id);

-- lead yang sudah dikonversi menunjuk ke customer
alter table leads add column converted_customer_id uuid references customers(id) on delete set null;

-- =====================================================================
-- 5. INTERACTIONS — riwayat komunikasi / follow-up (customer atau lead)
-- =====================================================================
create table interactions (
  id             uuid primary key default gen_random_uuid(),
  customer_id    uuid references customers(id) on delete cascade,
  lead_id        uuid references leads(id) on delete cascade,
  employee_id    uuid references employees(id) on delete set null,
  kind           interaction_kind not null default 'whatsapp',
  summary        text not null,
  next_followup  date,                        -- pengingat follow-up berikutnya
  created_at     timestamptz not null default now(),
  -- minimal salah satu dari customer/lead terisi
  constraint chk_interaction_target check (customer_id is not null or lead_id is not null)
);
create index idx_interactions_customer on interactions(customer_id);
create index idx_interactions_lead on interactions(lead_id);
create index idx_interactions_followup on interactions(next_followup);

-- =====================================================================
-- 6. PRODUCTS — katalog produk (Jersey, PDH, Polo, dll.)
-- =====================================================================
create table products (
  id          uuid primary key default gen_random_uuid(),
  sku         text unique,
  nama        text not null,
  kategori    text,                            -- atasan, jaket, aksesori
  base_price  numeric(14,2) default 0,         -- harga acuan
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- =====================================================================
-- 8. SUPPLIERS — pemasok bahan baku
-- =====================================================================
create table suppliers (
  id          uuid primary key default gen_random_uuid(),
  nama        text not null,
  kategori    text,
  whatsapp    text,
  kota        text,
  rating      numeric(2,1) default 0,          -- 0.0 - 5.0
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- =====================================================================
-- 7. MATERIALS — katalog bahan baku
-- =====================================================================
create table materials (
  id             uuid primary key default gen_random_uuid(),
  material_code  text unique not null,         -- MAT-01
  nama           text not null,
  kategori       material_category not null default 'kain',
  unit           text not null default 'meter',
  purchase_price numeric(14,2) not null default 0,
  supplier_id    uuid references suppliers(id) on delete set null,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index idx_materials_category on materials(kategori);
create index idx_materials_supplier on materials(supplier_id);

-- =====================================================================
-- 19. INVENTORY — stok on-hand per bahan (1:1 dengan materials)
-- =====================================================================
create table inventory (
  id             uuid primary key default gen_random_uuid(),
  material_id    uuid unique not null references materials(id) on delete cascade,
  qty_on_hand    numeric(14,2) not null default 0,
  min_stock      numeric(14,2) not null default 0,
  reorder_point  numeric(14,2) not null default 0,
  location       text,
  updated_at     timestamptz not null default now()
);
create index idx_inventory_material on inventory(material_id);

-- =====================================================================
-- 9. ORDERS — header pesanan (work order)
-- =====================================================================
create table orders (
  id              uuid primary key default gen_random_uuid(),
  work_order_no   text unique not null,        -- WO-2026-0031
  customer_id     uuid not null references customers(id) on delete restrict,
  status          order_status not null default 'inquiry',
  order_date      date not null default current_date,
  deadline        date,
  pic_employee_id uuid references employees(id) on delete set null,
  subtotal        numeric(16,2) not null default 0,
  discount        numeric(16,2) not null default 0,
  total           numeric(16,2) not null default 0,
  notes           text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index idx_orders_customer on orders(customer_id);
create index idx_orders_status on orders(status);
create index idx_orders_deadline on orders(deadline);
create index idx_orders_date on orders(order_date);

-- Nomor Work Order OTOMATIS & berurutan: WO-2026-0001, WO-2026-0002, ...
-- Dijamin unik; admin tidak perlu mengetik nomor manual.
create sequence if not exists wo_seq;
create or replace function set_work_order_no()
returns trigger language plpgsql as $$
begin
  if new.work_order_no is null or new.work_order_no = '' then
    new.work_order_no := 'WO-'
      || extract(year from coalesce(new.order_date, current_date))::int
      || '-' || lpad(nextval('wo_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;
create trigger trg_orders_wo before insert on orders
  for each row execute function set_work_order_no();

-- =====================================================================
-- 10. ORDER_ITEMS — baris produk dalam satu order
-- =====================================================================
create table order_items (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references orders(id) on delete cascade,
  product_id     uuid references products(id) on delete set null,
  product_name   text not null,               -- snapshot nama produk
  material_id    uuid references materials(id) on delete set null,
  material_name  text,                        -- snapshot nama bahan
  qty            integer not null check (qty > 0),
  unit_price     numeric(14,2) not null default 0,
  line_total     numeric(16,2) not null default 0,
  created_at     timestamptz not null default now()
);
create index idx_order_items_order on order_items(order_id);

-- =====================================================================
-- 11. SIZE_DETAILS — rincian ukuran & jumlah per baris order
-- =====================================================================
create table size_details (
  id             uuid primary key default gen_random_uuid(),
  order_item_id  uuid not null references order_items(id) on delete cascade,
  size_label     text not null,               -- S, M, L, XL, XXL
  qty            integer not null check (qty >= 0)
);
create index idx_size_details_item on size_details(order_item_id);

-- =====================================================================
-- 12. PRODUCTION_JOBS — pekerjaan produksi per order
-- =====================================================================
create table production_jobs (
  id             uuid primary key default gen_random_uuid(),
  order_id       uuid not null references orders(id) on delete cascade,
  status         production_status not null default 'antrian',
  progress_pct   integer not null default 0 check (progress_pct between 0 and 100),
  current_stage  text,                        -- "Jahit badan", "Sablon nama"
  vendor         text,                        -- internal / nama vendor
  deadline       date,
  qc             qc_result not null default 'belum',
  kendala        text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index idx_production_order on production_jobs(order_id);
create index idx_production_status on production_jobs(status);

-- =====================================================================
-- 13. PRODUCTION_COSTS — biaya produksi per job (komponen HPP)
-- =====================================================================
create table production_costs (
  id                 uuid primary key default gen_random_uuid(),
  production_job_id  uuid not null references production_jobs(id) on delete cascade,
  komponen           text not null,           -- bahan, jahit, bordir, sablon, vendor
  amount             numeric(16,2) not null default 0,
  notes              text,
  created_at         timestamptz not null default now()
);
create index idx_prodcost_job on production_costs(production_job_id);

-- =====================================================================
-- 14. QC_RECORDS — hasil quality control
-- =====================================================================
create table qc_records (
  id                 uuid primary key default gen_random_uuid(),
  production_job_id  uuid not null references production_jobs(id) on delete cascade,
  result             qc_result not null,
  checked_by         uuid references employees(id) on delete set null,
  defect_count       integer default 0,
  notes              text,
  checked_at         timestamptz not null default now()
);
create index idx_qc_job on qc_records(production_job_id);

-- =====================================================================
-- 15. PAYMENTS — pembayaran pelanggan (DP, pelunasan). Terkait order.
--      PENTING: DP != pendapatan. Lihat view & aturan pengakuan di bawah.
-- =====================================================================
create table payments (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id) on delete restrict,
  type         payment_type not null,
  amount       numeric(16,2) not null check (amount > 0),
  method       payment_method not null default 'transfer',
  paid_at      date not null default current_date,
  recorded_by  uuid references employees(id) on delete set null,
  notes        text,
  created_at   timestamptz not null default now()
);
create index idx_payments_order on payments(order_id);
create index idx_payments_date on payments(paid_at);
-- cegah entri ganda yang persis sama (anti duplikat)
create unique index uq_payment_dedup on payments(order_id, type, amount, paid_at);

-- =====================================================================
-- 16. EXPENSES — pengeluaran operasional & bahan
-- =====================================================================
create table expenses (
  id           uuid primary key default gen_random_uuid(),
  kategori     expense_category not null,
  description  text not null,
  amount       numeric(16,2) not null check (amount > 0),
  method       payment_method not null default 'transfer',
  expense_date date not null default current_date,
  order_id     uuid references orders(id) on delete set null,   -- biaya terkait WO (opsional)
  supplier_id  uuid references suppliers(id) on delete set null,
  recorded_by  uuid references employees(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index idx_expenses_date on expenses(expense_date);
create index idx_expenses_kategori on expenses(kategori);

-- =====================================================================
-- 17. RECEIVABLES — piutang pelanggan (tagihan yang belum lunas)
-- =====================================================================
create table receivables (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references orders(id) on delete cascade,
  amount_due   numeric(16,2) not null default 0,
  due_date     date,
  status       settlement_status not null default 'open',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_receivables_order on receivables(order_id);
create index idx_receivables_status on receivables(status);

-- =====================================================================
-- 17b. INVOICES — dokumen tagihan per order (satu order = satu invoice).
--      Nilai uang dibaca dari order & payments agar selalu sinkron
--      (tidak ada angka ganda yang bisa basi).
-- =====================================================================
create sequence if not exists inv_seq;
create table invoices (
  id           uuid primary key default gen_random_uuid(),
  invoice_no   text unique not null,          -- INV-2026-0001 (otomatis)
  order_id     uuid not null unique references orders(id) on delete cascade,
  issued_date  date not null default current_date,
  due_date     date,
  status       settlement_status not null default 'open',
  notes        text,
  pdf_url      text,                           -- link PDF di Supabase Storage
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_invoices_order on invoices(order_id);
create index idx_invoices_status on invoices(status);

-- Nomor Invoice OTOMATIS & berurutan
create or replace function set_invoice_no()
returns trigger language plpgsql as $$
begin
  if new.invoice_no is null or new.invoice_no = '' then
    new.invoice_no := 'INV-'
      || extract(year from coalesce(new.issued_date, current_date))::int
      || '-' || lpad(nextval('inv_seq')::text, 4, '0');
  end if;
  return new;
end;
$$;
create trigger trg_invoices_no before insert on invoices
  for each row execute function set_invoice_no();

-- OTOMATISASI: begitu order dibuat, sistem langsung membuat
-- (1) invoice dan (2) piutang (receivable) sebesar nilai order.
-- SECURITY DEFINER agar dokumen sistem tidak terhalang RLS pembuat order.
create or replace function after_order_created()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into invoices (order_id, issued_date, due_date, status)
  values (new.id, coalesce(new.order_date, current_date), new.deadline, 'open');

  insert into receivables (order_id, amount_due, due_date, status)
  values (new.id, new.total, new.deadline, 'open');
  return new;
end;
$$;
create trigger trg_orders_autodocs after insert on orders
  for each row execute function after_order_created();

-- =====================================================================
-- 18. PAYABLES — utang kepada supplier/vendor
-- =====================================================================
create table payables (
  id           uuid primary key default gen_random_uuid(),
  supplier_id  uuid references suppliers(id) on delete set null,
  description  text not null,
  amount_due   numeric(16,2) not null default 0,
  due_date     date,
  status       settlement_status not null default 'open',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_payables_supplier on payables(supplier_id);
create index idx_payables_status on payables(status);

-- =====================================================================
-- 20. STOCK_MOVEMENTS — mutasi stok (ledger masuk/keluar/adjustment)
-- =====================================================================
create table stock_movements (
  id           uuid primary key default gen_random_uuid(),
  material_id  uuid not null references materials(id) on delete cascade,
  type         stock_move_type not null,
  qty          numeric(14,2) not null,        -- positif; arah ditentukan 'type'
  unit_cost    numeric(14,2) default 0,
  ref_type     text,                          -- 'order','purchase','adjustment'
  ref_order_id uuid references orders(id) on delete set null,
  moved_at     date not null default current_date,
  recorded_by  uuid references employees(id) on delete set null,
  notes        text,
  created_at   timestamptz not null default now()
);
create index idx_stockmove_material on stock_movements(material_id);
create index idx_stockmove_date on stock_movements(moved_at);

-- =====================================================================
-- 21. MARKETING_CAMPAIGNS — program marketing
-- =====================================================================
create table marketing_campaigns (
  id           uuid primary key default gen_random_uuid(),
  nama         text not null,
  channel      text,
  start_date   date,
  end_date     date,
  budget       numeric(14,2) default 0,
  status       campaign_status not null default 'draft',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_campaign_status on marketing_campaigns(status);

-- PROSPECTS — database prospek marketing (kampus/organisasi/perusahaan)
create table prospects (
  id           uuid primary key default gen_random_uuid(),
  nama         text not null,
  tipe         prospect_type not null default 'kampus',
  kontak       text,
  status       prospect_status not null default 'baru',
  next_followup date,
  assigned_to  uuid references employees(id) on delete set null,
  campaign_id  uuid references marketing_campaigns(id) on delete set null,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_prospects_status on prospects(status);

-- =====================================================================
-- 22. SOCIAL_MEDIA_POSTS — kalender konten
-- =====================================================================
create table social_media_posts (
  id            uuid primary key default gen_random_uuid(),
  platform      content_platform not null default 'instagram',
  title         text not null,
  caption       text,
  scheduled_at  date,
  status        content_status not null default 'draft',
  campaign_id   uuid references marketing_campaigns(id) on delete set null,
  created_by    uuid references employees(id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index idx_posts_status on social_media_posts(status);
create index idx_posts_scheduled on social_media_posts(scheduled_at);

-- =====================================================================
-- 23. SOCIAL_MEDIA_METRICS — performa konten (1 post : banyak snapshot)
-- =====================================================================
create table social_media_metrics (
  id               uuid primary key default gen_random_uuid(),
  post_id          uuid not null references social_media_posts(id) on delete cascade,
  likes            integer default 0,
  comments         integer default 0,
  shares           integer default 0,
  reach            integer default 0,
  leads_generated  integer default 0,
  captured_at      date not null default current_date
);
create index idx_metrics_post on social_media_metrics(post_id);

-- =====================================================================
-- 24. COMMISSIONS — komisi marketing/sales
-- =====================================================================
create table commissions (
  id           uuid primary key default gen_random_uuid(),
  employee_id  uuid not null references employees(id) on delete cascade,
  order_id     uuid references orders(id) on delete set null,
  amount       numeric(14,2) not null default 0,
  period       text,                          -- '2026-12'
  status       commission_status not null default 'pending',
  notes        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index idx_commissions_emp on commissions(employee_id);
create index idx_commissions_period on commissions(period);

-- =====================================================================
-- 25. AUDIT_LOGS — jejak perubahan data penting
-- =====================================================================
create table audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid references profiles(id) on delete set null,
  table_name   text not null,
  record_id    text,
  action       audit_action not null,
  changes      jsonb,
  created_at   timestamptz not null default now()
);
create index idx_audit_table on audit_logs(table_name);
create index idx_audit_created on audit_logs(created_at);

-- =====================================================================
-- TRIGGER updated_at untuk semua tabel yang punya kolom tersebut
-- =====================================================================
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','employees','leads','customers','products','suppliers','materials',
    'orders','production_jobs','receivables','payables','invoices','marketing_campaigns',
    'prospects','social_media_posts','commissions'
  ] loop
    execute format(
      'create trigger trg_%1$s_updated before update on %1$s
       for each row execute function set_updated_at();', t);
  end loop;
end $$;

-- trigger khusus inventory (kolom updated_at saja)
create trigger trg_inventory_updated before update on inventory
for each row execute function set_updated_at();

-- =====================================================================
-- VIEW AKUNTANSI — memisahkan KAS, DP TITIPAN, dan PENDAPATAN DIAKUI
-- Aturan: pendapatan baru diakui saat order mencapai tahap
--         'pelunasan_pengiriman' atau 'aftersales' (barang terkirim).
-- DP dari order yang belum terkirim = liabilitas (titipan), bukan laba.
-- =====================================================================
create or replace view v_order_financials as
select
  o.id,
  o.work_order_no,
  o.total,
  coalesce(sum(p.amount) filter (where p.type in ('dp','pelunasan')),0) as total_dibayar,
  coalesce(sum(p.amount) filter (where p.type = 'dp'),0)                as total_dp,
  (o.status in ('pelunasan_pengiriman','aftersales'))                   as is_delivered,
  case when o.status in ('pelunasan_pengiriman','aftersales')
       then o.total else 0 end                                          as pendapatan_diakui,
  case when o.status not in ('pelunasan_pengiriman','aftersales')
       then coalesce(sum(p.amount) filter (where p.type='dp'),0) else 0 end as dp_titipan,
  (o.total - coalesce(sum(p.amount) filter (where p.type in ('dp','pelunasan')),0)) as sisa_tagihan
from orders o
left join payments p on p.order_id = o.id
group by o.id;

-- =====================================================================
-- RLS (Row Level Security) — akses berdasarkan peran
-- =====================================================================
-- Fungsi bantu: peran user yang sedang login (dari tabel profiles)
create or replace function auth_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function has_role(variadic roles user_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select auth_role() = any(roles);
$$;

-- Aktifkan RLS pada semua tabel
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','employees','leads','customers','interactions','products','suppliers',
    'materials','inventory','orders','order_items','size_details','production_jobs',
    'production_costs','qc_records','payments','expenses','receivables','payables',
    'stock_movements','marketing_campaigns','prospects','social_media_posts',
    'social_media_metrics','commissions','invoices','audit_logs'
  ] loop
    execute format('alter table %I enable row level security;', t);
  end loop;
end $$;

-- Kebijakan global OWNER: akses penuh ke semua tabel
do $$
declare t text;
begin
  foreach t in array array[
    'profiles','employees','leads','customers','interactions','products','suppliers',
    'materials','inventory','orders','order_items','size_details','production_jobs',
    'production_costs','qc_records','payments','expenses','receivables','payables',
    'stock_movements','marketing_campaigns','prospects','social_media_posts',
    'social_media_metrics','commissions','invoices','audit_logs'
  ] loop
    execute format(
      'create policy owner_all on %I for all
         using (has_role(''owner'')) with check (has_role(''owner''));', t);
  end loop;
end $$;

-- Semua user yang login boleh MEMBACA dashboard-level (tabel referensi)
do $$
declare t text;
begin
  foreach t in array array['products','employees','orders','customers'] loop
    execute format(
      'create policy read_all_auth on %I for select
         using (auth.uid() is not null);', t);
  end loop;
end $$;

-- SALES & MARKETING: kelola customer, lead, interaksi, prospek
create policy sales_customers on customers for all
  using (has_role('sales','marketing')) with check (has_role('sales','marketing'));
create policy sales_leads on leads for all
  using (has_role('sales','marketing')) with check (has_role('sales','marketing'));
create policy sales_interactions on interactions for all
  using (has_role('sales','marketing')) with check (has_role('sales','marketing'));
create policy sales_orders on orders for all
  using (has_role('sales')) with check (has_role('sales'));
create policy sales_order_items on order_items for all
  using (has_role('sales')) with check (has_role('sales'));
create policy mkt_prospects on prospects for all
  using (has_role('marketing')) with check (has_role('marketing'));
create policy mkt_campaigns on marketing_campaigns for all
  using (has_role('marketing')) with check (has_role('marketing'));
create policy mkt_posts on social_media_posts for all
  using (has_role('marketing')) with check (has_role('marketing'));
create policy mkt_metrics on social_media_metrics for all
  using (has_role('marketing')) with check (has_role('marketing'));

-- FINANCE: keuangan penuh
do $$
declare t text;
begin
  foreach t in array array['payments','expenses','receivables','payables','commissions','invoices'] loop
    execute format(
      'create policy finance_%1$s on %1$s for all
         using (has_role(''finance'')) with check (has_role(''finance''));', t);
  end loop;
end $$;

-- Sales boleh melihat invoice ordernya (dibuat otomatis saat order dibuat)
create policy sales_invoices_read on invoices for select using (has_role('sales'));

-- PRODUKSI: pekerjaan produksi, biaya, QC
do $$
declare t text;
begin
  foreach t in array array['production_jobs','production_costs','qc_records'] loop
    execute format(
      'create policy prod_%1$s on %1$s for all
         using (has_role(''produksi'')) with check (has_role(''produksi''));', t);
  end loop;
end $$;

-- GUDANG: inventory, material, mutasi stok, supplier
do $$
declare t text;
begin
  foreach t in array array['materials','inventory','stock_movements','suppliers'] loop
    execute format(
      'create policy gudang_%1$s on %1$s for all
         using (has_role(''gudang'')) with check (has_role(''gudang''));', t);
  end loop;
end $$;

-- Setiap user boleh melihat & memperbarui profilnya sendiri
create policy profile_self_select on profiles for select using (id = auth.uid());
create policy profile_self_update on profiles for update using (id = auth.uid());

-- =====================================================================
-- CONTOH SEED (opsional) — hapus bila tak perlu. Owner pertama diisi
-- setelah user dibuat lewat Supabase Auth, lalu update profiles.role.
-- =====================================================================
-- insert into products (nama, kategori) values
--   ('Jersey','atasan'),('PDH','atasan'),('Polo Shirt','atasan'),
--   ('Kemeja Kerja','atasan'),('Kaos','atasan'),('Jaket Kerja','jaket'),
--   ('Coach Jacket','jaket'),('Rompi','atasan'),('Lanyard','aksesori');

-- =====================================================================
-- SELESAI. 25+ tabel, enum, index, view akuntansi, trigger, dan RLS.
-- =====================================================================
