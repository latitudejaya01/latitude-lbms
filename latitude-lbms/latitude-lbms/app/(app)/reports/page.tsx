import { redirect } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { ReportWorkbook, type Sheet } from "@/components/report-workbook";
import { ReportHtml, type ReportData } from "@/components/report-html";
import { BarList } from "@/components/charts";
import { getCompany } from "@/lib/company";
import { rp, rpc } from "@/lib/format";
import { DELIVERED } from "@/lib/types";

export const dynamic = "force-dynamic";

const MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const ym = (d: string | null) => (d ? String(d).slice(0, 7) : "");
const yr = (d: string | null) => (d ? String(d).slice(0, 4) : "");

export default async function ReportsPage() {
  const profile = await requireProfile();
  if (profile.role !== "owner") redirect("/dashboard");
  const supabase = createClient();
  const company = await getCompany();

  const [{ data: orders }, { data: items }, { data: customers }, { data: payments }, { data: expenses }, { data: jobs }, { count: komplainCount }] =
    await Promise.all([
      supabase.from("orders").select("id, total, order_date, status, customer_id, customers(nama_pic, instansi)"),
      supabase.from("order_items").select("product_name, qty, line_total"),
      supabase.from("customers").select("id, nama_pic, instansi, status, potensi_value, created_at"),
      supabase.from("payments").select("amount, paid_at"),
      supabase.from("expenses").select("amount, expense_date"),
      supabase.from("production_jobs").select("status, qc, deadline, orders(work_order_no, customers(instansi, nama_pic))"),
      supabase.from("order_notes").select("id", { count: "exact", head: true }).eq("kind", "komplain"),
    ]);

  const O = (orders ?? []) as any[];
  const IT = (items ?? []) as any[];
  const C = (customers ?? []) as any[];
  const P = (payments ?? []) as any[];
  const E = (expenses ?? []) as any[];
  const J = (jobs ?? []) as any[];

  // SEGMEN CUSTOMER (per kategori) — toleran: kolom kategori baru ada di 0018
  const katMap = new Map<string, string>();
  { const { data: kd } = await supabase.from("customers").select("id, kategori"); for (const k of kd ?? []) katMap.set((k as any).id, ((k as any).kategori as string) || "Tanpa Kategori"); }
  const segMap = new Map<string, { omzet: number; order: number; cust: Set<string> }>();
  for (const o of O) {
    const kat = katMap.get(o.customer_id) || "Tanpa Kategori";
    const s = segMap.get(kat) ?? { omzet: 0, order: 0, cust: new Set<string>() };
    s.omzet += Number(o.total ?? 0); s.order += 1; if (o.customer_id) s.cust.add(o.customer_id);
    segMap.set(kat, s);
  }
  const segmen = Array.from(segMap, ([kategori, v]) => ({ kategori, omzet: v.omzet, order: v.order, customer: v.cust.size })).sort((a, b) => b.omzet - a.omzet);

  // Data mentah untuk BACKUP
  const [{ data: nameList }, { data: notes }] = await Promise.all([
    supabase.from("order_name_list").select("order_id, no, nama, no_punggung, size, catatan, tipe"),
    supabase.from("order_notes").select("order_id, kind, body, tindakan, status, created_at"),
  ]);

  // ===== KEUANGAN BULANAN (12 bln) =====
  const now = new Date();
  const months: { key: string; label: string; omzet: number; masuk: number; keluar: number; laba: number }[] = [];
  for (let k = 11; k >= 0; k--) {
    const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
    months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: `${MON[d.getMonth()]} ${d.getFullYear()}`, omzet: 0, masuk: 0, keluar: 0, laba: 0 });
  }
  const mBucket = (k: string) => months.find((m) => m.key === k);
  O.forEach((o) => { const m = mBucket(ym(o.order_date)); if (m) m.omzet += Number(o.total ?? 0); });
  P.forEach((p) => { const m = mBucket(ym(p.paid_at)); if (m) m.masuk += Number(p.amount ?? 0); });
  E.forEach((e) => { const m = mBucket(ym(e.expense_date)); if (m) m.keluar += Number(e.amount ?? 0); });
  months.forEach((m) => (m.laba = m.masuk - m.keluar));

  // ===== KEUANGAN TAHUNAN =====
  const yMap = new Map<string, { tahun: string; omzet: number; masuk: number; keluar: number; laba: number }>();
  const yGet = (t: string) => { if (!yMap.has(t)) yMap.set(t, { tahun: t, omzet: 0, masuk: 0, keluar: 0, laba: 0 }); return yMap.get(t)!; };
  O.forEach((o) => { if (o.order_date) yGet(yr(o.order_date)).omzet += Number(o.total ?? 0); });
  P.forEach((p) => { if (p.paid_at) yGet(yr(p.paid_at)).masuk += Number(p.amount ?? 0); });
  E.forEach((e) => { if (e.expense_date) yGet(yr(e.expense_date)).keluar += Number(e.amount ?? 0); });
  const years = Array.from(yMap.values()).map((y) => ({ ...y, laba: y.masuk - y.keluar })).sort((a, b) => a.tahun.localeCompare(b.tahun));

  // ===== PRODUK TERLARIS =====
  const pMap = new Map<string, { produk: string; qty: number; omzet: number }>();
  IT.forEach((it) => {
    const key = (it.product_name || "Lainnya").trim();
    const a = pMap.get(key) ?? { produk: key, qty: 0, omzet: 0 };
    a.qty += Number(it.qty ?? 0);
    a.omzet += Number(it.line_total ?? 0);
    pMap.set(key, a);
  });
  const produk = Array.from(pMap.values()).sort((a, b) => b.omzet - a.omzet);
  const totalOmzetItem = produk.reduce((a, p) => a + p.omzet, 0);

  // ===== CUSTOMER =====
  const belanja = new Map<string, number>();
  const jmlOrder = new Map<string, number>();
  O.forEach((o) => {
    belanja.set(o.customer_id, (belanja.get(o.customer_id) ?? 0) + Number(o.total ?? 0));
    jmlOrder.set(o.customer_id, (jmlOrder.get(o.customer_id) ?? 0) + 1);
  });
  const topCust = C.map((c) => ({ nama: c.nama_pic, instansi: c.instansi ?? "", status: c.status, order: jmlOrder.get(c.id) ?? 0, belanja: belanja.get(c.id) ?? 0 }))
    .sort((a, b) => b.belanja - a.belanja);
  const statusCount: Record<string, number> = {};
  C.forEach((c) => (statusCount[c.status] = (statusCount[c.status] ?? 0) + 1));
  const repeatCust = Array.from(jmlOrder.values()).filter((n) => n > 1).length;
  const custWithOrder = jmlOrder.size;

  // ===== PRODUKSI =====
  const prodStatus: Record<string, number> = {};
  J.forEach((j) => (prodStatus[j.status] = (prodStatus[j.status] ?? 0) + 1));
  const produksiRows = J.map((j) => ({ wo: j.orders?.work_order_no ?? "-", customer: j.orders?.customers?.instansi ?? j.orders?.customers?.nama_pic ?? "-", status: j.status, qc: j.qc }));

  // ===== ANALISIS PASAR (dari data asli) =====
  const totalOmzet = O.reduce((a, o) => a + Number(o.total ?? 0), 0);
  const aov = O.length ? totalOmzet / O.length : 0;
  const topProduk = produk[0];
  const topProdukPct = totalOmzetItem ? Math.round((topProduk?.omzet ?? 0) / totalOmzetItem * 100) : 0;
  const dealCount = statusCount["deal"] ?? 0;
  const konversi = C.length ? Math.round((dealCount / C.length) * 100) : 0;
  const repeatRate = custWithOrder ? Math.round((repeatCust / custWithOrder) * 100) : 0;
  const pipeline = C.filter((c) => c.status === "lead" || c.status === "follow_up").reduce((a, c) => a + Number(c.potensi_value ?? 0), 0);
  const busiest = [...months].sort((a, b) => b.omzet - a.omzet)[0];

  const insights: string[] = [];
  if (topProduk) insights.push(`Produk terlaris: <b>${topProduk.produk}</b> (${topProduk.qty} pcs, ${rpc(topProduk.omzet)} — ${topProdukPct}% dari total omzet produk). Fokuskan stok & promosi di sini.`);
  insights.push(`Rata-rata nilai order (AOV): <b>${rpc(aov)}</b>. Naikkan dengan bundling / upsell item tambahan.`);
  if (custWithOrder) insights.push(`Repeat order: <b>${repeatRate}%</b> customer pesan lebih dari sekali. ${repeatRate < 30 ? "Masih rendah — perkuat after-sales & follow-up." : "Bagus — pelanggan loyal cukup banyak."}`);
  insights.push(`Konversi jadi deal: <b>${konversi}%</b> dari total customer. ${konversi < 40 ? "Perbanyak follow-up lead." : "Konversi sehat."}`);
  if (pipeline > 0) insights.push(`Potensi pipeline (lead + follow-up): <b>${rpc(pipeline)}</b> belum tergarap.`);
  if (busiest && busiest.omzet > 0) insights.push(`Bulan tersibuk (12 bln terakhir): <b>${busiest.label}</b> (${rpc(busiest.omzet)}).`);

  // ===== DATA UNTUK EXCEL =====
  const sheets: Sheet[] = [
    { name: "Keuangan Bulanan", title: "Keuangan Bulanan (12 bln)", columns: [{ key: "label", label: "Bulan" }, { key: "omzet", label: "Omzet" }, { key: "masuk", label: "Kas Masuk" }, { key: "keluar", label: "Kas Keluar" }, { key: "laba", label: "Laba Kas" }], rows: months },
    { name: "Keuangan Tahunan", title: "Keuangan Tahunan", columns: [{ key: "tahun", label: "Tahun" }, { key: "omzet", label: "Omzet" }, { key: "masuk", label: "Kas Masuk" }, { key: "keluar", label: "Kas Keluar" }, { key: "laba", label: "Laba Kas" }], rows: years },
    { name: "Produk Terlaris", title: "Produk Terlaris", columns: [{ key: "produk", label: "Produk" }, { key: "qty", label: "Qty (pcs)" }, { key: "omzet", label: "Omzet" }], rows: produk },
    { name: "Customer", title: "Analisis Customer", columns: [{ key: "nama", label: "Nama" }, { key: "instansi", label: "Instansi" }, { key: "status", label: "Status" }, { key: "order", label: "Jml Order" }, { key: "belanja", label: "Total Belanja" }], rows: topCust },
    { name: "Segmen", title: "Segmen Customer (per Kategori)", columns: [{ key: "kategori", label: "Kategori" }, { key: "order", label: "Jml Order" }, { key: "customer", label: "Jml Customer" }, { key: "omzet", label: "Omzet" }], rows: segmen },
    { name: "Produksi", title: "Status Produksi", columns: [{ key: "wo", label: "Work Order" }, { key: "customer", label: "Customer" }, { key: "status", label: "Status" }, { key: "qc", label: "QC" }], rows: produksiRows },
  ];

  // ===== BACKUP SEMUA DATA (mentah) =====
  const flat = (rows: any[], map: (r: any) => Record<string, any>) => rows.map(map);
  const backupSheets: Sheet[] = [
    { name: "Customers", title: "Data Customer", columns: [{ key: "nama_pic", label: "Nama" }, { key: "instansi", label: "Instansi" }, { key: "status", label: "Status" }, { key: "potensi", label: "Potensi" }], rows: flat(C, (c) => ({ nama_pic: c.nama_pic, instansi: c.instansi, status: c.status, potensi: c.potensi_value })) },
    { name: "Orders", title: "Data Order", columns: [{ key: "tgl", label: "Tanggal" }, { key: "status", label: "Status" }, { key: "total", label: "Total" }], rows: flat(O, (o) => ({ tgl: o.order_date, status: o.status, total: o.total })) },
    { name: "Order Items", title: "Item Order", columns: [{ key: "produk", label: "Produk" }, { key: "qty", label: "Qty" }, { key: "subtotal", label: "Subtotal" }], rows: flat(IT, (i) => ({ produk: i.product_name, qty: i.qty, subtotal: i.line_total })) },
    { name: "Pembayaran", title: "Pembayaran", columns: [{ key: "tgl", label: "Tanggal" }, { key: "nominal", label: "Nominal" }], rows: flat(P, (p) => ({ tgl: p.paid_at, nominal: p.amount })) },
    { name: "Pengeluaran", title: "Pengeluaran", columns: [{ key: "tgl", label: "Tanggal" }, { key: "nominal", label: "Nominal" }], rows: flat(E, (e) => ({ tgl: e.expense_date, nominal: e.amount })) },
    { name: "Daftar Nama", title: "Daftar Nama & Ukuran", columns: [{ key: "no", label: "No" }, { key: "nama", label: "Nama" }, { key: "no_punggung", label: "No Pgg" }, { key: "size", label: "Ukuran" }, { key: "catatan", label: "Catatan" }], rows: flat((nameList ?? []) as any[], (n) => ({ no: n.no, nama: n.nama, no_punggung: n.no_punggung, size: n.size, catatan: n.catatan })) },
    { name: "Catatan Order", title: "Catatan & Komplain", columns: [{ key: "kind", label: "Jenis" }, { key: "body", label: "Isi" }, { key: "status", label: "Status" }, { key: "tgl", label: "Tanggal" }], rows: flat((notes ?? []) as any[], (n) => ({ kind: n.kind, body: n.body, status: n.status, tgl: n.created_at })) },
  ];

  // ===== DATA LAPORAN HTML PROFESIONAL =====
  const reportData: ReportData = {
    company: company.nama || "Latitude Project",
    instagram: company.instagram || "",
    email: company.email || "",
    months: months.map((m) => ({ label: m.label, omzet: m.omzet, masuk: m.masuk, keluar: m.keluar, laba: m.laba })),
    years: years.map((y) => ({ tahun: y.tahun, omzet: y.omzet, masuk: y.masuk, keluar: y.keluar, laba: y.laba })),
    produk: produk.map((p) => ({ produk: p.produk, qty: p.qty, omzet: p.omzet })),
    topCust: topCust.map((c) => ({ nama: c.nama, instansi: c.instansi, status: c.status, order: c.order, belanja: c.belanja })),
    segmen: segmen.map((s) => ({ kategori: s.kategori, omzet: s.omzet, order: s.order, customer: s.customer })),
    statusCount,
    kpi: { totalOmzet, aov, repeatRate, konversi, pipeline, totalCustomer: C.length, totalOrder: O.length, busiest: busiest && busiest.omzet > 0 ? busiest.label : "" },
    insights,
  };

  const kpi = (label: string, val: string, tone = "text-ink") => (
    <div className="card p-[16px]"><div className="text-[11.5px] font-bold text-ink-2">{label}</div><div className={"mt-1.5 text-[18px] font-extrabold " + tone}>{val}</div></div>
  );

  return (
    <>
      <Topbar title="Laporan & Analisis" subtitle="Keuangan, produk, customer, produksi & analisis pasar" profile={profile} />
      <div className="w-full max-w-[1180px] p-6">
        <div className="mb-[18px] flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-extrabold">Laporan & Analisis</h2>
            <p className="text-[13px] text-ink-2">Semua dihitung dari data asli — per bulan & per tahun. Unduh semuanya dalam satu file Excel (banyak sheet).</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ReportHtml data={reportData} filename="laporan-latitude" />
            <ReportWorkbook sheets={sheets} filename="analisis-latitude-{date}.xlsx" />
            <ReportWorkbook sheets={backupSheets} filename="backup-latitude-{date}.xlsx" label="⬇ Backup Semua Data" />
          </div>
        </div>

        {/* ANALISIS PASAR */}
        <div className="mb-5 card p-5">
          <h3 className="mb-3 flex items-center gap-2 text-[15px] font-extrabold"><i className="ti ti-bulb text-teal" aria-hidden="true" /> Analisis Pasar (dari data asli)</h3>
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpi("Total Omzet", rpc(totalOmzet), "text-teal-2")}
            {kpi("Rata-rata / Order", rpc(aov), "text-[#2f6fd0]")}
            {kpi("Repeat Order", `${repeatRate}%`, "text-[#167a42]")}
            {kpi("Konversi Deal", `${konversi}%`, "text-[#c7891a]")}
          </div>
          <ul className="flex flex-col gap-1.5 text-[13px] text-ink">
            {insights.map((s, i) => (
              <li key={i} className="flex gap-2"><span className="text-teal">▸</span><span dangerouslySetInnerHTML={{ __html: s }} /></li>
            ))}
          </ul>
        </div>

        {/* PRODUK TERLARIS */}
        <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">🏆 Produk Terlaris (per omzet)</h3>
            {produk.length ? <BarList items={produk.slice(0, 8).map((p) => ({ label: `${p.produk} (${p.qty} pcs)`, value: p.omzet }))} /> : <p className="text-[12.5px] text-ink-3">Belum ada data produk.</p>}
          </div>
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">👥 Komposisi Customer</h3>
            <BarList items={Object.entries(statusCount).map(([k, v]) => ({ label: k, value: v }))} />
            <div className="mt-3 border-t border-[var(--border)] pt-3 text-[12.5px] text-ink-2">
              Total {C.length} customer · {custWithOrder} sudah pernah order · {repeatCust} repeat.
            </div>
          </div>
        </div>

        {/* SEGMEN CUSTOMER (per kategori) */}
        <div className="card mb-5 p-5">
          <h3 className="mb-1 text-[14px] font-extrabold">🏷️ Segmen Customer (omzet per kategori)</h3>
          <p className="mb-3 text-[12px] text-ink-3">Dari kategori customer (Sekolah, Kampus, Perusahaan, dll). Isi kategori di menu Customer agar makin akurat.</p>
          {segmen.length ? (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <BarList items={segmen.map((s) => ({ label: s.kategori, value: s.omzet }))} />
              <div className="overflow-hidden rounded-lg border border-[var(--border)]">
                <table className="w-full text-[12.5px]">
                  <thead><tr className="bg-navy text-left text-[11px] uppercase text-white"><th className="px-3 py-2">Kategori</th><th className="px-3 py-2 text-right">Order</th><th className="px-3 py-2 text-right">Customer</th><th className="px-3 py-2 text-right">Omzet</th></tr></thead>
                  <tbody>
                    {segmen.map((s) => (
                      <tr key={s.kategori} className="border-t border-[var(--border)]">
                        <td className="px-3 py-2 font-semibold">{s.kategori}</td>
                        <td className="px-3 py-2 text-right">{s.order}</td>
                        <td className="px-3 py-2 text-right">{s.customer}</td>
                        <td className="px-3 py-2 text-right font-bold">{rp(s.omzet)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : <p className="text-[12.5px] text-ink-3">Belum ada data order.</p>}
        </div>

        {/* KEUANGAN BULANAN */}
        <h3 className="mb-2 mt-6 text-[14.5px] font-extrabold">Keuangan — Per Bulan (12 bln)</h3>
        <div className="mb-5 card overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead><tr className="text-left text-[11px] uppercase text-ink-3"><th className="px-3 py-2.5">Bulan</th><th className="px-3 py-2.5 text-right">Omzet</th><th className="px-3 py-2.5 text-right">Masuk</th><th className="px-3 py-2.5 text-right">Keluar</th><th className="px-3 py-2.5 text-right">Laba</th></tr></thead>
            <tbody>
              {months.map((m) => (
                <tr key={m.key} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2 font-semibold">{m.label}</td>
                  <td className="px-3 py-2 text-right">{rp(m.omzet)}</td>
                  <td className="px-3 py-2 text-right text-[#167a42]">{rp(m.masuk)}</td>
                  <td className="px-3 py-2 text-right text-[#cf3b43]">{rp(m.keluar)}</td>
                  <td className={"px-3 py-2 text-right font-bold " + (m.laba >= 0 ? "" : "text-[#cf3b43]")}>{rp(m.laba)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* KEUANGAN TAHUNAN */}
        <h3 className="mb-2 text-[14.5px] font-extrabold">Keuangan — Per Tahun</h3>
        <div className="mb-5 card overflow-x-auto">
          <table className="w-full text-[12.5px]">
            <thead><tr className="text-left text-[11px] uppercase text-ink-3"><th className="px-3 py-2.5">Tahun</th><th className="px-3 py-2.5 text-right">Omzet</th><th className="px-3 py-2.5 text-right">Masuk</th><th className="px-3 py-2.5 text-right">Keluar</th><th className="px-3 py-2.5 text-right">Laba</th></tr></thead>
            <tbody>
              {years.map((y) => (
                <tr key={y.tahun} className="border-t border-[var(--border)]">
                  <td className="px-3 py-2 font-bold">{y.tahun}</td>
                  <td className="px-3 py-2 text-right">{rp(y.omzet)}</td>
                  <td className="px-3 py-2 text-right text-[#167a42]">{rp(y.masuk)}</td>
                  <td className="px-3 py-2 text-right text-[#cf3b43]">{rp(y.keluar)}</td>
                  <td className={"px-3 py-2 text-right font-bold " + (y.laba >= 0 ? "" : "text-[#cf3b43]")}>{rp(y.laba)}</td>
                </tr>
              ))}
              {years.length === 0 && <tr><td colSpan={5} className="px-3 py-6 text-center text-ink-3">Belum ada data.</td></tr>}
            </tbody>
          </table>
        </div>

        <p className="text-[11.5px] text-ink-3">Tip: klik <b>Download Analisis Lengkap (Excel)</b> di atas — file berisi sheet terpisah: Keuangan Bulanan, Keuangan Tahunan, Produk Terlaris, Customer, dan Produksi, siap dianalisis lebih lanjut.</p>
      </div>
    </>
  );
}
