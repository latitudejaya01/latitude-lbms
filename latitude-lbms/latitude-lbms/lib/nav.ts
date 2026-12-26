import type { UserRole } from "./types";

export type NavItem = {
  key: string;
  label: string;
  href: string;
  section: string;
  icon: string;
  roles: UserRole[];
};

// Aktif: Dashboard, Customer & CRM, Sales & Order, Keuangan.
export const NAV: NavItem[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", section: "Utama", icon: "ti-layout-dashboard", roles: ["owner", "finance", "marketing", "sales", "produksi", "gudang"] },
  { key: "digest", label: "Ringkasan Harian", href: "/digest", section: "Utama", icon: "ti-sun", roles: ["owner", "sales", "marketing"] },
  { key: "customers", label: "Customer & CRM", href: "/customers", section: "Penjualan", icon: "ti-users", roles: ["owner", "marketing", "sales"] },
  { key: "orders", label: "Sales & Order", href: "/orders", section: "Penjualan", icon: "ti-clipboard-list", roles: ["owner", "sales", "finance", "produksi"] },
  { key: "followup", label: "Follow-up WA", href: "/follow-up", section: "Penjualan", icon: "ti-message-circle", roles: ["owner", "sales", "marketing"] },
  { key: "production", label: "Produksi", href: "/production", section: "Operasional", icon: "ti-tools", roles: ["owner", "produksi", "gudang"] },
  { key: "inventory", label: "Inventory", href: "/inventory", section: "Operasional", icon: "ti-box", roles: ["owner", "gudang", "produksi"] },
  { key: "stok", label: "Stok & Pemakaian", href: "/stok", section: "Operasional", icon: "ti-packages", roles: ["owner", "gudang", "produksi"] },
  { key: "products", label: "Katalog Produk", href: "/products", section: "Operasional", icon: "ti-tag", roles: ["owner", "gudang"] },
  { key: "size-charts", label: "Size Chart", href: "/size-charts", section: "Operasional", icon: "ti-ruler-2", roles: ["owner", "produksi", "sales"] },
  { key: "spec", label: "Lembar Spesifikasi", href: "/spec", section: "Operasional", icon: "ti-file-description", roles: ["owner", "sales", "produksi", "marketing"] },
  { key: "spec-templates", label: "Template Desain", href: "/spec-templates", section: "Operasional", icon: "ti-template", roles: ["owner", "sales", "produksi"] },
  { key: "vendors", label: "Vendor / Penjahit", href: "/vendors", section: "Operasional", icon: "ti-users-group", roles: ["owner", "produksi", "sales"] },
  { key: "reminders", label: "Pengingat", href: "/reminders", section: "Operasional", icon: "ti-bell-ringing", roles: ["owner", "sales"] },
  { key: "hpp", label: "Kalkulator HPP", href: "/hpp", section: "Operasional", icon: "ti-calculator", roles: ["owner", "sales", "produksi"] },
  { key: "vouchers", label: "Voucher / Promo", href: "/vouchers", section: "Operasional", icon: "ti-ticket", roles: ["owner", "sales"] },
  { key: "quotations", label: "Penawaran", href: "/quotations", section: "Operasional", icon: "ti-file-invoice", roles: ["owner", "sales"] },
  { key: "pajak", label: "Pajak UMKM", href: "/pajak", section: "Marketing & Analisis", icon: "ti-receipt-tax", roles: ["owner"] },
  { key: "testimonials", label: "Testimoni", href: "/testimonials", section: "Marketing & Analisis", icon: "ti-star", roles: ["owner", "sales"] },
  { key: "finance", label: "Keuangan", href: "/finance", section: "Keuangan", icon: "ti-wallet", roles: ["owner"] },
  { key: "reports", label: "Laporan", href: "/reports", section: "Keuangan", icon: "ti-file-spreadsheet", roles: ["owner"] },
  { key: "cashflow", label: "Arus Kas & Piutang", href: "/cashflow", section: "Keuangan", icon: "ti-arrows-exchange", roles: ["owner"] },
  { key: "komisi", label: "Komisi Sales", href: "/komisi", section: "Keuangan", icon: "ti-coin", roles: ["owner"] },
  { key: "sales-perf", label: "Kinerja Sales", href: "/sales-performance", section: "Keuangan", icon: "ti-trophy", roles: ["owner", "marketing"] },
  { key: "marketing", label: "Marketing", href: "/marketing", section: "Pertumbuhan", icon: "ti-speakerphone", roles: ["owner", "marketing"] },
  { key: "social", label: "Social Media", href: "/social", section: "Pertumbuhan", icon: "ti-brand-instagram", roles: ["owner", "marketing"] },
  { key: "broadcast", label: "Broadcast WA", href: "/broadcast", section: "Pertumbuhan", icon: "ti-send", roles: ["owner", "marketing", "sales"] },
  { key: "asisten", label: "Asisten AI", href: "/asisten", section: "Marketing & Analisis", icon: "ti-sparkles", roles: ["owner"] },
  { key: "analitik", label: "Laporan & Analitik", href: "/analitik", section: "Marketing & Analisis", icon: "ti-chart-pie", roles: ["owner"] },
  { key: "insights", label: "Analisis & AI", href: "/insights", section: "Organisasi", icon: "ti-chart-bar", roles: ["owner"] },
  { key: "users", label: "Kelola Pengguna", href: "/users", section: "Organisasi", icon: "ti-user-cog", roles: ["owner"] },
  { key: "activity", label: "Riwayat Aktivitas", href: "/activity", section: "Organisasi", icon: "ti-history", roles: ["owner"] },
  { key: "settings", label: "Pengaturan", href: "/settings", section: "Organisasi", icon: "ti-settings", roles: ["owner"] },
];

export const ROLE_LABEL: Record<UserRole, string> = {
  owner: "Owner / Super Admin",
  finance: "Keuangan",
  marketing: "Marketing",
  sales: "Sales",
  produksi: "Produksi",
  gudang: "Gudang",
};

export function navForRole(role: UserRole): NavItem[] {
  return NAV.filter((n) => n.roles.includes(role));
}
