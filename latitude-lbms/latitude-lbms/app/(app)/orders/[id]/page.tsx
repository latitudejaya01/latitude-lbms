import Link from "next/link";
import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Topbar } from "@/components/topbar";
import { OrderActions } from "@/components/order-actions";
import { NameListEditor } from "@/components/name-list-editor";
import { DesignUploader } from "@/components/design-uploader";
import { PaymentForm } from "@/components/payment-form";
import { PaymentRowActions } from "@/components/payment-row-actions";
import { DuplicateOrderButton } from "@/components/duplicate-order-button";
import { WaButton } from "@/components/wa-button";
import { WaTemplates } from "@/components/wa-templates";
import { OrderNotes, type OrderNote } from "@/components/order-notes";
import { NameImport } from "@/components/name-import";
import { SizeRecapCard } from "@/components/size-recap-card";
import { AfterSalesPhotos, type OrderPhoto } from "@/components/after-sales-photos";
import { CustomerDesigns, type OrderDesign } from "@/components/customer-designs";
import { OrderLogos, type LogoSlot } from "@/components/order-logos";
import { OrderSizeChart } from "@/components/order-size-chart";
import { OrderVendor } from "@/components/order-vendor";
import { OrderVoucher } from "@/components/order-voucher";
import { matchJenis } from "@/lib/jenis";
import { OrderItemsEditor } from "@/components/order-items-editor";
import { OrderAddonsEditor } from "@/components/order-addons-editor";
import { OrderHeaderEditor } from "@/components/order-header-editor";
import { OrderMarketingEditor } from "@/components/order-marketing-editor";
import { CostForm, type CostRow } from "@/components/cost-form";
import { CopyLinkButton } from "@/components/copy-link-button";
import { SendLinksWA } from "@/components/send-links-wa";
import { QcPanel } from "@/components/qc-panel";
import { normalizePhone } from "@/lib/phone";
import { buildAccMessage } from "@/lib/wa-messages";
import { InvoiceTerms } from "@/components/invoice-terms";
import { getCompany } from "@/lib/company";
import { rp, tgl } from "@/lib/format";
import { PIPELINE, DELIVERED, type Order, type OrderItem, type Payment } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const profile = await requireProfile();
  const supabase = createClient();

  const { data: order } = await supabase
    .from("orders")
    .select("id, work_order_no, status, order_date, deadline, total, discount, tax_percent, due_date, notes, design_url, design_version, design_note, spec_note, customers(instansi, nama_pic, whatsapp, lokasi)")
    .eq("id", params.id)
    .single();
  if (!order) notFound();
  const o = order as unknown as Order;

  const [{ data: items }, { data: payments }, { data: names }, { data: notes }, { data: oEx }] = await Promise.all([
    supabase.from("order_items").select("id, order_id, product_name, material_name, qty, unit_price, line_total").eq("order_id", o.id),
    supabase.from("payments").select("id, order_id, type, amount, method, paid_at").eq("order_id", o.id).order("paid_at", { ascending: true }),
    supabase.from("order_name_list").select("no, nama, size, no_punggung, catatan").eq("order_id", o.id).order("no", { ascending: true }),
    supabase.from("order_notes").select("id, kind, body, tindakan, status, created_at").eq("order_id", o.id).order("created_at", { ascending: false }),
    // Kolom tambahan (migrasi 0013) — toleran: kalau belum ada, halaman tetap jalan
    supabase.from("orders").select("alamat_kirim, metode_kirim, admin_marketing").eq("id", params.id).maybeSingle(),
  ]);
  if (oEx) { o.alamat_kirim = (oEx as any).alamat_kirim; o.metode_kirim = (oEx as any).metode_kirim; o.admin_marketing = (oEx as any).admin_marketing; }
  const its = (items ?? []) as OrderItem[];
  // bonus_qty per item (toleran bila kolom 0027 belum dijalankan)
  { const rb = await supabase.from("order_items").select("id, bonus_qty").eq("order_id", o.id); if (!rb.error) { const bm = new Map(((rb.data ?? []) as any[]).map((x) => [x.id, Number(x.bonus_qty) || 0])); its.forEach((it: any) => { it.bonus_qty = bm.get(it.id) ?? 0; }); } }
  const pays = (payments ?? []) as Payment[];
  const nameRows = (names ?? []) as { no: number | null; nama: string; size: string | null; no_punggung: string | null; catatan: string | null }[];
  const noteRows = (notes ?? []) as OrderNote[];

  // After-sales: ambil daftar foto lalu buat link bertanda tangan (HD) untuk ditampilkan/diunduh
  const { data: photoRows } = await supabase
    .from("order_photos")
    .select("id, path, caption, created_at")
    .eq("order_id", o.id)
    .order("created_at", { ascending: false });
  const basePhotos = (photoRows ?? []) as { id: string; path: string; caption: string | null; created_at: string }[];
  let photos: OrderPhoto[] = basePhotos.map((p) => ({ ...p, signedUrl: null }));
  if (basePhotos.length) {
    const { data: signed } = await supabase.storage
      .from("aftersales")
      .createSignedUrls(basePhotos.map((p) => p.path), 3600);
    const urlByPath = new Map((signed ?? []).map((s) => [s.path as string, s.signedUrl]));
    photos = basePhotos.map((p) => ({ ...p, signedUrl: urlByPath.get(p.path) ?? null }));
  }

  // Mentahan dari customer (form online): daftar file + signed URL (HD) untuk diunduh
  // Toleran: kolom note baru (0025) — fallback bila SQL belum dijalankan
  let designRows: any[] = [];
  {
    const r = await supabase.from("order_designs").select("id, path, filename, note, created_at").eq("order_id", o.id).order("created_at", { ascending: false });
    if (r.error) {
      const r2 = await supabase.from("order_designs").select("id, path, filename, created_at").eq("order_id", o.id).order("created_at", { ascending: false });
      designRows = ((r2.data ?? []) as any[]).map((d) => ({ ...d, note: null }));
    } else {
      designRows = r.data ?? [];
    }
  }
  const baseDesigns = designRows as { id: string; path: string; filename: string | null; note: string | null; created_at: string }[];
  let designs: OrderDesign[] = baseDesigns.map((d) => ({ ...d, signedUrl: null }));
  if (baseDesigns.length) {
    const { data: signedD } = await supabase.storage
      .from("designs")
      .createSignedUrls(baseDesigns.map((d) => d.path), 3600);
    const urlByPathD = new Map((signedD ?? []).map((s) => [s.path as string, s.signedUrl]));
    designs = baseDesigns.map((d) => ({ ...d, signedUrl: urlByPathD.get(d.path) ?? null }));
  }

  // Rekap ukuran manual (order_size_recap) — toleran bila tabel 0026 belum dibuat
  let sizeRecap: { size_label: string; qty: number }[] = [];
  {
    const r = await supabase.from("order_size_recap").select("size_label, qty").eq("order_id", o.id);
    if (!r.error) sizeRecap = ((r.data ?? []) as any[]).map((x) => ({ size_label: x.size_label, qty: Number(x.qty) }));
  }

  // Biaya tambahan / add-on (order_addons) — toleran bila tabel 0031 belum dibuat
  let addons: { product_ref: string; label: string; qty: number; harga: number }[] = [];
  {
    const ra = await supabase.from("order_addons").select("product_ref, label, qty, unit_price, created_at").eq("order_id", o.id).order("created_at", { ascending: true });
    if (!ra.error) addons = ((ra.data ?? []) as any[]).map((x) => ({ product_ref: x.product_ref ?? "", label: x.label, qty: Number(x.qty) || 1, harga: Number(x.unit_price) || 0 }));
  }

  // 5 slot logo/penempatan desain + signed URL gambar
  const { data: logoRows } = await supabase
    .from("order_logos")
    .select("slot, path, keterangan")
    .eq("order_id", o.id);
  const baseLogos = (logoRows ?? []) as { slot: number; path: string | null; keterangan: string | null }[];
  const logoPaths = baseLogos.map((l) => l.path).filter((p): p is string => !!p);
  const logoUrlByPath = new Map<string, string | null>();
  if (logoPaths.length) {
    const { data: signedL } = await supabase.storage.from("designs").createSignedUrls(logoPaths, 3600);
    (signedL ?? []).forEach((s) => logoUrlByPath.set(s.path as string, s.signedUrl));
  }
  const logoBySlot = new Map(baseLogos.map((l) => [l.slot, l]));
  const logos: LogoSlot[] = [1, 2, 3, 4, 5].map((slot) => {
    const r = logoBySlot.get(slot);
    return { slot, path: r?.path ?? null, keterangan: r?.keterangan ?? null, signedUrl: r?.path ? logoUrlByPath.get(r.path) ?? null : null };
  });

  // ===== SIZE CHART: override order (toleran) + pustaka sesuai jenis produk =====
  const autoJenis = matchJenis(its[0]?.product_name);
  const { data: scOrder } = await supabase.from("orders").select("size_chart_path, size_chart_note").eq("id", params.id).maybeSingle();
  const overridePath = (scOrder as any)?.size_chart_path ?? null;
  const overrideNote = (scOrder as any)?.size_chart_note ?? null;
  let libChart: { path: string | null; keterangan: string | null } | null = null;
  if (autoJenis) {
    const { data: lc } = await supabase.from("size_charts").select("path, keterangan").eq("jenis", autoJenis).maybeSingle();
    if (lc) libChart = lc as any;
  }
  // Vendor (toleran: kolom/tabel baru 0017)
  const [{ data: vlist }, { data: vOrder }] = await Promise.all([
    supabase.from("vendors").select("id, nama").eq("aktif", true).order("nama"),
    supabase.from("orders").select("vendor_id").eq("id", params.id).maybeSingle(),
  ]);
  const vendorsList = (vlist ?? []) as { id: string; nama: string }[];
  const orderVendorId = (vOrder as any)?.vendor_id ?? null;

  // Resi/kurir (toleran: kolom baru 0019)
  const { data: shipRow } = await supabase.from("orders").select("resi, kurir").eq("id", params.id).maybeSingle();
  const orderResi = (shipRow as any)?.resi ?? null;
  const orderKurir = (shipRow as any)?.kurir ?? null;

  // Data QC (toleran: kolom 0023)
  const { data: qcData } = await supabase.from("orders").select("qc_checklist, qc_status, qc_note").eq("id", params.id).maybeSingle();

  // Status approval desain (toleran: kolom baru 0020)
  const { data: apRow } = await supabase.from("orders").select("design_status, design_customer_note").eq("id", params.id).maybeSingle();
  const designStatus = (apRow as any)?.design_status ?? null;
  const designCustNote = (apRow as any)?.design_customer_note ?? null;

  const scPaths = [overridePath, libChart?.path].filter((p): p is string => !!p);
  const scUrl = new Map<string, string | null>();
  if (scPaths.length) {
    const { data: signedSC } = await supabase.storage.from("designs").createSignedUrls(scPaths, 3600);
    (signedSC ?? []).forEach((s) => scUrl.set(s.path as string, s.signedUrl));
  }

  const paid = pays.reduce((a, p) => a + Number(p.amount ?? 0), 0);
  const sisa = Number(o.total ?? 0) - paid;

  // Estimasi laba per order (HANYA Owner): HPP = biaya produksi + pengeluaran terkait order
  const isOwner = profile.role === "owner";
  let hpp = 0;
  let orderCosts: CostRow[] = [];
  if (isOwner) {
    const [{ data: jobsForCost }, { data: ordExpenses }] = await Promise.all([
      supabase.from("production_jobs").select("id").eq("order_id", o.id),
      supabase.from("expenses").select("id, description, amount, expense_date").eq("order_id", o.id).order("expense_date", { ascending: false }),
    ]);
    orderCosts = (ordExpenses ?? []) as CostRow[];
    const jobIds = (jobsForCost ?? []).map((j: any) => j.id);
    let prodCosts: any[] = [];
    if (jobIds.length) {
      const { data: pc } = await supabase.from("production_costs").select("amount").in("production_job_id", jobIds);
      prodCosts = pc ?? [];
    }
    // Pembayaran ke vendor/penjahit untuk order ini (toleran: tabel baru 0017)
    const { data: vpay } = await supabase.from("vendor_payments").select("amount").eq("order_id", o.id);
    const vendorPaid = (vpay ?? []).reduce((a: number, v: any) => a + Number(v.amount ?? 0), 0);
    hpp =
      prodCosts.reduce((a, c) => a + Number(c.amount ?? 0), 0) +
      orderCosts.reduce((a, e) => a + Number(e.amount ?? 0), 0) +
      vendorPaid;
  }
  const margin = Number(o.total ?? 0) - hpp;
  const marginPct = Number(o.total ?? 0) > 0 ? Math.round((margin / Number(o.total)) * 100) : 0;
  const curIdx = PIPELINE.findIndex((p) => p.key === o.status);
  const nextLabel = curIdx >= 0 && curIdx < PIPELINE.length - 1 ? PIPELINE[curIdx + 1].label : null;
  const canManage = profile.role === "owner" || profile.role === "sales";

  const company = await getCompany();
  const dp = Math.round(Number(o.total ?? 0) * 0.5);
  const waText =
    `Halo ${o.customers?.nama_pic ?? ""} 👋\n\n` +
    `Terima kasih sudah order di *${company.nama}*.\n\n` +
    `No. WO: *${o.work_order_no}*\n` +
    `Total: Rp ${Number(o.total ?? 0).toLocaleString("id-ID")}\n` +
    (sisa > 0
      ? `Sudah dibayar: Rp ${paid.toLocaleString("id-ID")}\n` +
        `Sisa: Rp ${sisa.toLocaleString("id-ID")}\n` +
        (paid === 0 ? `DP 50%: Rp ${dp.toLocaleString("id-ID")}\n` : "")
      : `Status: *LUNAS* ✅\n`) +
    `\nPembayaran transfer:\n${company.bank_name} ${company.bank_no}\na.n. ${company.bank_atasnama}\n\n` +
    `Mohon konfirmasi ya. Terima kasih 🙏`;

  // Kirim link Status + Approval desain ke WA customer (setelah WO di-ACC)
  const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://latitude-lbms.vercel.app";
  const waGatewayOn = !!process.env.WA_GATEWAY_TOKEN;
  const accPhone = normalizePhone(o.customers?.whatsapp);
  const accMsg = buildAccMessage({
    namaPic: o.customers?.nama_pic,
    company: company.nama,
    woNo: o.work_order_no,
    site: SITE,
    id: o.id,
    resi: orderResi,
    kurir: orderKurir,
  });
  const accWaLink = accPhone ? `https://wa.me/${accPhone}?text=${encodeURIComponent(accMsg)}` : null;

  return (
    <>
      <Topbar title={o.work_order_no} subtitle="Detail order" profile={profile} />
      <div className="w-full max-w-[1100px] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link href="/orders" className="text-[13px] font-semibold text-teal-2">
            ← Kembali ke daftar order
          </Link>
          <div className="flex flex-wrap gap-2">
            <WaButton phone={o.customers?.whatsapp ?? null} text={waText} label="💬 Kirim ke WhatsApp" variant="plain" />
            <SendLinksWA orderId={o.id} waLink={accWaLink} gatewayOn={waGatewayOn} />
            <CopyLinkButton path={`/wo/${o.id}`} label="🔗 Link WO" />
            <CopyLinkButton path={`/invoice/${o.id}`} label="🔗 Link Invoice" />
            <CopyLinkButton path={`/track/${o.id}`} label="🔗 Link Status" />
            {canManage && <PaymentForm orderId={o.id} sisa={sisa} />}
            <OrderActions orderId={o.id} status={o.status} nextLabel={nextLabel} canManage={canManage} />
            {canManage && <DuplicateOrderButton orderId={o.id} />}
          </div>
        </div>

        {canManage && (
          <div className="mt-4">
            <OrderMarketingEditor orderId={o.id} initial={o.admin_marketing ?? null} />
          </div>
        )}

        <div className="mb-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="card p-4">
            <div className="text-[12px] font-bold text-ink-2">Total</div>
            <div className="mt-1 text-[20px] font-extrabold">{rp(o.total)}</div>
          </div>
          <div className="card p-4">
            <div className="text-[12px] font-bold text-ink-2">Sudah Dibayar</div>
            <div className="mt-1 text-[20px] font-extrabold text-[#167a42]">{rp(paid)}</div>
          </div>
          <div className="card p-4">
            <div className="text-[12px] font-bold text-ink-2">{sisa > 0 ? "Sisa / Piutang" : "Status"}</div>
            <div className={"mt-1 text-[20px] font-extrabold " + (sisa > 0 ? "text-[#cf3b43]" : "text-[#167a42]")}>
              {sisa > 0 ? rp(sisa) : "✓ Lunas"}
            </div>
          </div>
        </div>

        {isOwner && (
          <div className="mb-4 card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-[14px] font-extrabold"><i className="ti ti-report-money text-teal" aria-hidden="true" /> Estimasi Laba Order <span className="text-[11px] font-semibold text-ink-3">(hanya Owner)</span></h3>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <div className="text-[11.5px] font-bold text-ink-3">Nilai Order</div>
                <div className="mt-1 text-[17px] font-extrabold">{rp(o.total)}</div>
              </div>
              <div>
                <div className="text-[11.5px] font-bold text-ink-3">HPP / Biaya</div>
                <div className="mt-1 text-[17px] font-extrabold text-[#cf3b43]">{rp(hpp)}</div>
              </div>
              <div>
                <div className="text-[11.5px] font-bold text-ink-3">Laba (Margin)</div>
                <div className={"mt-1 text-[17px] font-extrabold " + (margin >= 0 ? "text-[#167a42]" : "text-[#cf3b43]")}>{rp(margin)}</div>
              </div>
              <div>
                <div className="text-[11.5px] font-bold text-ink-3">Margin %</div>
                <div className={"mt-1 text-[17px] font-extrabold " + (margin >= 0 ? "text-teal-2" : "text-[#cf3b43]")}>{marginPct}%</div>
              </div>
            </div>
            {hpp === 0 && (
              <p className="mt-2 text-[11.5px] text-ink-3">Belum ada biaya tercatat — catat biaya di bawah agar laba terhitung akurat.</p>
            )}
            <CostForm orderId={o.id} costs={orderCosts} />
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">Informasi Order</h3>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              <dt className="text-ink-3">Pelanggan</dt>
              <dd className="text-right font-bold">{o.customers?.instansi ?? o.customers?.nama_pic}</dd>
              <dt className="text-ink-3">PIC</dt>
              <dd className="text-right">{o.customers?.nama_pic}</dd>
              <dt className="text-ink-3">WhatsApp</dt>
              <dd className="text-right">{o.customers?.whatsapp ?? "-"}</dd>
              <dt className="text-ink-3">Tanggal Order</dt>
              <dd className="text-right">{tgl(o.order_date)}</dd>
              <dt className="text-ink-3">Deadline</dt>
              <dd className="text-right">{tgl(o.deadline)}</dd>
            </dl>

            <h3 className="mb-2 mt-5 text-[14px] font-extrabold">Item</h3>
            <table className="w-full text-[12.5px]">
              <thead>
                <tr className="text-left text-[11px] uppercase text-ink-3">
                  <th className="py-1.5">Produk</th>
                  <th className="py-1.5 text-right">Qty</th>
                  <th className="py-1.5 text-right">Harga</th>
                  <th className="py-1.5 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {its.map((it) => (
                  <tr key={it.id} className="border-t border-[var(--border)]">
                    <td className="py-2">{it.product_name}</td>
                    <td className="py-2 text-right">{it.qty}</td>
                    <td className="py-2 text-right">{rp(it.unit_price)}</td>
                    <td className="py-2 text-right font-bold">{rp(it.line_total)}</td>
                  </tr>
                ))}
                {its.length === 0 && (
                  <tr><td colSpan={4} className="py-3 text-center text-ink-3">Tidak ada item.</td></tr>
                )}
              </tbody>
            </table>

            <h3 className="mb-2 mt-5 text-[14px] font-extrabold">Pembayaran</h3>
            {pays.length ? (
              <table className="w-full text-[12.5px]">
                <tbody>
                  {pays.map((p) => (
                    <tr key={p.id} className="border-t border-[var(--border)]">
                      <td className="py-2 capitalize">{p.type}</td>
                      <td className="py-2 text-ink-3">{tgl(p.paid_at)}</td>
                      <td className="py-2 text-right font-bold text-[#167a42]">{rp(p.amount)}</td>
                      <td className="py-2 text-right whitespace-nowrap">
                        {canManage && <PaymentRowActions p={p} orderId={o.id} />}
                        <Link href={`/print/kuitansi/${p.id}`} target="_blank" className="ml-2 text-[11.5px] font-semibold text-teal-2 hover:underline">⎙ Kuitansi</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-[12.5px] text-ink-3">Belum ada pembayaran. Catat di menu Keuangan.</p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="mb-3 text-[14px] font-extrabold">Pipeline Order</h3>
            <ol className="flex flex-col">
              {PIPELINE.map((p, i) => {
                const done = i < curIdx;
                const current = i === curIdx;
                return (
                  <li key={p.key} className="flex items-start gap-3 pb-3">
                    <span
                      className={
                        "flex h-6 w-6 flex-none items-center justify-center rounded-full text-[11px] font-extrabold " +
                        (done
                          ? "bg-teal text-[#06201c]"
                          : current
                          ? "bg-navy text-white ring-4 ring-teal/15"
                          : "border-2 border-[var(--border)] bg-[var(--elev)] text-ink-3")
                      }
                    >
                      {done ? "✓" : i + 1}
                    </span>
                    <span className={"text-[13px] " + (current ? "font-extrabold text-ink" : done ? "text-ink-2" : "text-ink-3")}>
                      {p.label}
                      {DELIVERED.includes(p.key) && " (barang terkirim)"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        <div className="mt-4">
          <OrderVendor orderId={o.id} vendorId={orderVendorId} vendors={vendorsList} canManage={canManage} />
        </div>

        <div className="mt-4">
          <OrderHeaderEditor
            orderId={o.id}
            deadline={o.deadline ?? null}
            metodeKirim={o.metode_kirim ?? null}
            alamatKirim={o.alamat_kirim ?? null}
            adminMarketing={o.admin_marketing ?? null}
            notes={o.notes ?? null}
            resi={orderResi}
            kurir={orderKurir}
            canManage={canManage}
          />
        </div>

        <div className="mt-4">
          <OrderItemsEditor
            orderId={o.id}
            initial={its.map((it) => ({ product_name: it.product_name, qty: Number(it.qty), unit_price: Number(it.unit_price), bonus_qty: Number((it as any).bonus_qty) || 0 }))}
            canManage={canManage}
          />
        </div>

        {canManage && (
          <div className="mt-4">
            <OrderAddonsEditor orderId={o.id} products={Array.from(new Set(its.map((it) => it.product_name).filter(Boolean)))} initial={addons} />
          </div>
        )}

        <div className="mt-4 card p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[14px] font-extrabold">Persetujuan Desain (Online)</h3>
              <p className="text-[12px] text-ink-3">Kirim link ke customer agar meng-ACC desain sebelum produksi.</p>
            </div>
            <div className="flex items-center gap-2">
              {designStatus === "disetujui" && <span className="rounded-md bg-[#e5f5ec] px-2.5 py-1 text-[12px] font-bold text-[#167a42]">✓ Disetujui</span>}
              {designStatus === "revisi" && <span className="rounded-md bg-[#fbf1dc] px-2.5 py-1 text-[12px] font-bold text-[#8a5e13]">📝 Minta Revisi</span>}
              {(!designStatus || designStatus === "pending") && <span className="rounded-md bg-[#eef1f6] px-2.5 py-1 text-[12px] font-bold text-ink-3">Menunggu</span>}
              <CopyLinkButton path={`/approval/${o.id}`} label="🔗 Link Approval" />
            </div>
          </div>
          {designStatus === "revisi" && designCustNote && <div className="mt-3 rounded-lg bg-[#fff8ec] px-3 py-2 text-[12.5px] text-[#8a5e13]"><b>Catatan revisi dari customer:</b> {designCustNote}</div>}
        </div>

        <div className="mt-4">
          <DesignUploader
            orderId={o.id}
            initialUrl={o.design_url ?? null}
            initialVersion={o.design_version ?? null}
            initialNote={o.design_note ?? null}
            initialSpec={o.spec_note ?? null}
            canManage={canManage}
          />
        </div>

        <div className="mt-4">
          <CustomerDesigns orderId={o.id} designs={designs} canManage={canManage} />
        </div>

        <div className="mt-4">
          <OrderLogos orderId={o.id} logos={logos} canManage={canManage} />
        </div>

        <div className="mt-4">
          <OrderSizeChart
            orderId={o.id}
            autoJenis={autoJenis}
            autoUrl={libChart?.path ? scUrl.get(libChart.path) ?? null : null}
            autoKet={libChart?.keterangan ?? null}
            overridePath={overridePath}
            overrideUrl={overridePath ? scUrl.get(overridePath) ?? null : null}
            overrideNote={overrideNote}
            canManage={canManage}
          />
        </div>

        <div className="mt-4">
          <QcPanel orderId={o.id} savedChecklist={qcData?.qc_checklist ?? null} savedStatus={qcData?.qc_status ?? null} savedNote={qcData?.qc_note ?? null} />
        </div>

        {canManage && (
          <div className="mt-4">
            <OrderVoucher orderId={o.id} canManage={canManage} />
          </div>
        )}

        <div className="mt-4">
          <InvoiceTerms
            orderId={o.id}
            subtotal={Number(o.total ?? 0)}
            discount={Number(o.discount ?? 0)}
            taxPercent={Number(o.tax_percent ?? 0)}
            dueDate={o.due_date ?? null}
            canManage={canManage}
          />
        </div>

        <div className="mt-4">
          <NameImport orderId={o.id} canManage={canManage} />
        </div>

        {sizeRecap.length > 0 && (
          <div className="mt-4">
            <SizeRecapCard orderId={o.id} recap={sizeRecap} canManage={canManage} />
          </div>
        )}

        <div className="mt-4">
          <NameListEditor orderId={o.id} rows={nameRows} canManage={canManage} />
        </div>

        <div className="mt-4">
          <OrderNotes orderId={o.id} notes={noteRows} canManage={canManage} />
        </div>

        <div className="mt-4">
          <AfterSalesPhotos orderId={o.id} photos={photos} canManage={canManage} />
        </div>

        <div className="mt-4">
          <WaTemplates
            phone={o.customers?.whatsapp ?? null}
            namaPic={o.customers?.nama_pic ?? ""}
            companyName={company.nama}
            woNo={o.work_order_no}
            total={Number(o.total ?? 0)}
            paid={paid}
            sisa={sisa}
            dp={dp}
            bankName={company.bank_name}
            bankNo={company.bank_no}
            bankAtasnama={company.bank_atasnama}
            deadline={o.deadline ?? null}
          />
        </div>
      </div>
    </>
  );
}
