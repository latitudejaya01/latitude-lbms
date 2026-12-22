import type { UserRole } from "./types";

export type NavItem = {
  key: string;
  label: string;
  href: string;
  section: string;
  roles: UserRole[];
};

// Aktif: Dashboard, Customer & CRM, Sales & Order, Keuangan.
export const NAV: NavItem[] = [
  { key: "dashboard", label: "Dashboard", href: "/dashboard", section: "Utama", roles: ["owner", "finance", "marketing", "sales", "produksi", "gudang"] },
  { key: "customers", label: "Customer & CRM", href: "/customers", section: "Penjualan", roles: ["owner", "marketing", "sales"] },
  { key: "orders", label: "Sales & Order", href: "/orders", section: "Penjualan", roles: ["owner", "sales", "finance", "produksi"] },
  { key: "production", label: "Produksi", href: "/production", section: "Operasional", roles: ["owner", "produksi", "gudang"] },
  { key: "inventory", label: "Inventory", href: "/inventory", section: "Operasional", roles: ["owner", "gudang", "produksi"] },
  { key: "products", label: "Katalog Produk", href: "/products", section: "Operasional", roles: ["owner", "gudang"] },
  { key: "finance", label: "Keuangan", href: "/finance", section: "Keuangan", roles: ["owner", "finance"] },
  { key: "marketing", label: "Marketing", href: "/marketing", section: "Pertumbuhan", roles: ["owner", "marketing"] },
  { key: "social", label: "Social Media", href: "/social", section: "Pertumbuhan", roles: ["owner", "marketing"] },
  { key: "insights", label: "Analisis & AI", href: "/insights", section: "Organisasi", roles: ["owner"] },
  { key: "users", label: "Kelola Pengguna", href: "/users", section: "Organisasi", roles: ["owner"] },
  { key: "settings", label: "Pengaturan", href: "/settings", section: "Organisasi", roles: ["owner"] },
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
