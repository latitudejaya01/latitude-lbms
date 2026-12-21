import { createClient } from "@/lib/supabase/server";
import { DELIVERED, EXPENSE_CATEGORIES, type Expense, type Order, type Payment } from "./types";

const HPP_CATS = new Set(EXPENSE_CATEGORIES.filter((c) => c.tipe === "HPP").map((c) => c.label));

export type FinanceSummary = {
  orders: Order[];
  payments: Payment[];
  expenses: Expense[];
  omzet: number;
  pendapatanDiakui: number;
  hppOrder: number;
  labaKotor: number;
  kasMasuk: number;
  kasKeluar: number;
  opex: number;
  hppKas: number;
  labaBersih: number;
  dpTitipan: number;
  piutang: number;
  utang: number;
};

export async function getFinance(): Promise<FinanceSummary> {
  const supabase = createClient();
  const [{ data: orders }, { data: payments }, { data: expenses }, { data: payables }] =
    await Promise.all([
      supabase.from("orders").select("id, work_order_no, status, order_date, deadline, total, customers(instansi, nama_pic)").order("order_date", { ascending: false }),
      supabase.from("payments").select("id, order_id, type, amount, method, paid_at, orders(work_order_no)").order("paid_at", { ascending: false }),
      supabase.from("expenses").select("id, kategori, description, amount, method, expense_date").order("expense_date", { ascending: false }),
      supabase.from("payables").select("amount_due, status"),
    ]);

  const ords = (orders ?? []) as unknown as Order[];
  const pays = (payments ?? []) as unknown as Payment[];
  const exps = (expenses ?? []) as unknown as Expense[];

  const paidByOrder = new Map<string, number>();
  for (const p of pays) paidByOrder.set(p.order_id, (paidByOrder.get(p.order_id) ?? 0) + Number(p.amount ?? 0));

  const omzet = ords.reduce((a, o) => a + Number(o.total ?? 0), 0);
  const delivered = ords.filter((o) => DELIVERED.includes(o.status));
  const pendapatanDiakui = delivered.reduce((a, o) => a + Number(o.total ?? 0), 0);
  // HPP estimasi per order diakui — tidak tersedia di query ini; pakai 0 bila tak ada.
  const hppOrder = 0;
  const labaKotor = pendapatanDiakui - hppOrder;

  const kasMasuk = pays.reduce((a, p) => a + Number(p.amount ?? 0), 0);
  const kasKeluar = exps.reduce((a, e) => a + Number(e.amount ?? 0), 0);
  const hppKas = exps.filter((e) => HPP_CATS.has(e.kategori)).reduce((a, e) => a + Number(e.amount ?? 0), 0);
  const opex = kasKeluar - hppKas;
  const labaBersih = labaKotor - opex;

  const dpTitipan = ords
    .filter((o) => !DELIVERED.includes(o.status))
    .reduce((a, o) => a + (paidByOrder.get(o.id) ?? 0), 0);

  const piutang = ords.reduce((a, o) => {
    const sisa = Number(o.total ?? 0) - (paidByOrder.get(o.id) ?? 0);
    return a + (sisa > 0 ? sisa : 0);
  }, 0);

  const utang = (payables ?? [])
    .filter((p: any) => p.status !== "paid")
    .reduce((a: number, p: any) => a + Number(p.amount_due ?? 0), 0);

  return {
    orders: ords, payments: pays, expenses: exps,
    omzet, pendapatanDiakui, hppOrder, labaKotor,
    kasMasuk, kasKeluar, opex, hppKas, labaBersih,
    dpTitipan, piutang, utang,
  };
}

export function paidForOrder(payments: Payment[], orderId: string): number {
  return payments.filter((p) => p.order_id === orderId).reduce((a, p) => a + Number(p.amount ?? 0), 0);
}
