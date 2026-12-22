// Tipe ringkas yang dipakai UI. Untuk tipe lengkap, generate dengan:
//   supabase gen types typescript --project-id <id> > lib/database.types.ts

export type UserRole =
  | "owner"
  | "finance"
  | "marketing"
  | "sales"
  | "produksi"
  | "gudang";

export type Profile = {
  id: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
};

export type Customer = {
  id: string;
  customer_code: string;
  nama_pic: string;
  instansi: string | null;
  whatsapp: string | null;
  instagram: string | null;
  lokasi: string | null;
  source: string | null;
  produk_minat: string | null;
  potensi_value: number | null;
  status: "lead" | "follow_up" | "deal" | "lost";
  created_at: string;
};

export type Order = {
  id: string;
  work_order_no: string;
  customer_id: string;
  status: string;
  order_date: string;
  deadline: string | null;
  total: number;
  notes?: string | null;
  design_url?: string | null;
  design_version?: string | null;
  design_note?: string | null;
  spec_note?: string | null;
  created_at: string;
  customers?: { instansi: string | null; nama_pic: string; whatsapp?: string | null; lokasi?: string | null } | null;
};

export type OrderItem = {
  id: string;
  order_id: string;
  product_name: string;
  material_name: string | null;
  qty: number;
  unit_price: number;
  line_total: number;
};

export type Payment = {
  id: string;
  order_id: string;
  type: "dp" | "pelunasan" | "refund" | "lainnya";
  amount: number;
  method: string;
  paid_at: string;
  orders?: { work_order_no: string } | null;
};

export type Expense = {
  id: string;
  kategori: string;
  description: string;
  amount: number;
  method: string;
  expense_date: string;
};

// Pipeline order (urut sesuai enum order_status di database)
export const PIPELINE: { key: string; label: string }[] = [
  { key: "inquiry", label: "Inquiry" },
  { key: "konsultasi", label: "Konsultasi" },
  { key: "desain_mockup", label: "Desain & Mockup" },
  { key: "approval_desain", label: "Approval Desain" },
  { key: "quotation", label: "Quotation" },
  { key: "deal_dp", label: "Deal & DP" },
  { key: "produksi", label: "Produksi" },
  { key: "quality_control", label: "Quality Control" },
  { key: "packaging", label: "Packaging" },
  { key: "pelunasan_pengiriman", label: "Pelunasan & Pengiriman" },
  { key: "aftersales", label: "Aftersales" },
];

export const DELIVERED = ["pelunasan_pengiriman", "aftersales"];

export const EXPENSE_CATEGORIES: { label: string; tipe: "HPP" | "Opex" }[] = [
  { label: "Bahan Baku (Kain)", tipe: "HPP" },
  { label: "Benang & Aksesori", tipe: "HPP" },
  { label: "Sablon & Bordir", tipe: "HPP" },
  { label: "DP Vendor", tipe: "HPP" },
  { label: "Pelunasan Vendor", tipe: "HPP" },
  { label: "Packaging", tipe: "HPP" },
  { label: "Gaji Karyawan", tipe: "Opex" },
  { label: "Gaji Admin", tipe: "Opex" },
  { label: "Gaji Owner", tipe: "Opex" },
  { label: "Fee Squad / Freelance", tipe: "Opex" },
  { label: "Komisi Marketing", tipe: "Opex" },
  { label: "Marketing / Ads", tipe: "Opex" },
  { label: "Sewa Tempat / Gudang", tipe: "Opex" },
  { label: "Listrik & Internet", tipe: "Opex" },
  { label: "Pengiriman / Ekspedisi", tipe: "Opex" },
  { label: "Operasional Lain", tipe: "Opex" },
];
