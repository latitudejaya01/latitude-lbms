import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { PrintBar } from "@/components/print-button";
import { tgl } from "@/lib/format";
import { normalizeSize, sortSizes, sortRowsBySize } from "@/lib/sizes";
import { matchJenis } from "@/lib/jenis";
import { type Order, type OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

function SecTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 mt-5 rounded-[7px] bg-navy px-3 py-1.5 text-[13px] font-extrabold tracking-wide text-white">{children}</h2>;
}
const cell = "border border-[#c7ced9] p-2 align-top";
const lbl = "border border-[#c7ced9] bg-[#f4f6f9] p-2 font-bold text-ink-2 align-top";
const blank = "border border-[#c7ced9] p-2 align-top h-7";
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
const normSize = (s: string | null) => { const u = (s || "").toUpperCase(); return u === "XXXL" ? "3XL" : u === "XXXXL" ? "4XL" : u; };

export default async function WOProduksi({ params }: { params: { id: string } }) {
  await requireProfile();
  const supabase = createClient();
  const company = await getCompany();

  const { data: order } = await supabase
    .from("orders")
    .select("id, work_order_no, order_date, deadline, spec_note, design_url, design_note, customers(instansi, nama_pic, whatsapp, lokasi)")
    .eq("id", params.id)
    .single();
  if (!order) notFound();
  const o = order as unknown as Order;

  const { data: ex } = await supabase.from("orders").select("alamat_kirim, metode_kirim").eq("id", params.id).maybeSingle();
  if (ex) { o.alamat_kirim = (ex as any).alamat_kirim; o.metode_kirim = (ex as any).metode_kirim; }

  const [{ data: items }, { data: names }, { data: logoRows }] = await Promise.all([
    supabase.from("order_items").select("id, product_name, material_name, qty").eq("order_id", o.id),
    supabase.from("order_name_list").select("no, nama, size, no_punggung, catatan").eq("order_id", o.id).order("no", { ascending: true }),
    supabase.from("order_logos").select("slot, path, keterangan").eq("order_id", o.id),
  ]);
  const its = (items ?? []) as OrderItem[];
  { const rb = await supabase.from("order_items").select("id, bonus_qty").eq("order_id", o.id); if (!rb.error) { const bm = new Map(((rb.data ?? []) as any[]).map((x) => [x.id, Number(x.bonus_qty) || 0])); its.forEach((it: any) => { it.bonus_qty = bm.get(it.id) ?? 0; }); } }

  // Logo slots
  const baseLogos = (logoRows ?? []) as { slot: number; path: string | null; keterangan: string | null }[];
  const logoPaths = baseLogos.map((l) => l.path).filter((p): p is string => !!p);
  const logoUrl = new Map<string, string | null>();
  if (logoPaths.length) { const { data: s } = await supabase.storage.from("designs").createSignedUrls(logoPaths, 3600); (s ?? []).forEach((x) => logoUrl.set(x.path as string, x.signedUrl)); }
  const logoBySlot = new Map(baseLogos.map((l) => [l.slot, l]));
  const logos = [1, 2, 3, 4, 5].map((slot) => { const r = logoBySlot.get(slot); return { slot, keterangan: r?.keterangan ?? "", url: r?.path ? logoUrl.get(r.path) ?? null : null }; }).filter((l) => l.url || l.keterangan);

  // Foto desain mockup final
  let dRows: any[] = [];
  { const r = await supabase.from("order_designs").select("path, filename, note").eq("order_id", o.id).order("created_at", { ascending: true });
    if (r.error) { const r2 = await supabase.from("order_designs").select("path, filename").eq("order_id", o.id).order("created_at", { ascending: true }); dRows = ((r2.data ?? []) as any[]).map((d) => ({ ...d, note: null })); } else dRows = r.data ?? []; }
  const dPaths = dRows.map((d) => d.path).filter((p): p is string => !!p);
  const dUrl = new Map<string, string | null>();
  if (dPaths.length) { const { data: s } = await supabase.storage.from("designs").createSignedUrls(dPaths, 3600); (s ?? []).forEach((x) => dUrl.set(x.path as string, x.signedUrl)); }
  const isImg = (n: string | null) => !!n && /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(n);
  const designPhotos = dRows.map((d) => ({ url: dUrl.get(d.path) ?? null, filename: d.filename as string | null, note: d.note as string | null })).filter((d) => d.url && isImg(d.filename));
  // Sertakan "Desain Final" tunggal (base64) bila ada
  if ((o as any).design_url) designPhotos.unshift({ url: (o as any).design_url as string, filename: "Desain Final", note: (o as any).design_note ?? null });

  // Size chart
  const { data: scRow } = await supabase.from("orders").select("size_chart_path, size_chart_note").eq("id", params.id).maybeSingle();
  let scPath: string | null = (scRow as any)?.size_chart_path ?? null;
  let scNote: string | null = (scRow as any)?.size_chart_note ?? null;
  // Biaya tambahan / add-on → ditampilkan sebagai instruksi produksi (tanpa harga)
  let addons: { product_ref: string | null; label: string; qty: number }[] = [];
  { const ra = await supabase.from("order_addons").select("product_ref, label, qty, created_at").eq("order_id", o.id).order("created_at", { ascending: true }); if (!ra.error) addons = ((ra.data ?? []) as any[]).map((x) => ({ product_ref: x.product_ref ?? null, label: x.label, qty: Number(x.qty) || 0 })); }

  const scJenis = matchJenis(its[0]?.product_name);
  if (!scPath && scJenis) { const { data: lc } = await supabase.from("size_charts").select("path, keterangan").eq("jenis", scJenis).maybeSingle(); if (lc) { scPath = (lc as any).path ?? null; scNote = scNote || ((lc as any).keterangan ?? null); } }
  let scUrl: string | null = null;
  if (scPath) { const { data: s } = await supabase.storage.from("designs").createSignedUrls([scPath], 3600); scUrl = s?.[0]?.signedUrl ?? null; }

  const nameRows = sortRowsBySize((names ?? []) as { no: number | null; nama: string; size: string | null; no_punggung: string | null; catatan: string | null }[]);
  const isJersey = nameRows.some((r) => r.no_punggung);

  // Rekap per size (manual diprioritaskan, fallback hitung dari daftar nama)
  let manualRecap: { size_label: string; qty: number }[] = [];
  { const rr = await supabase.from("order_size_recap").select("size_label, qty").eq("order_id", o.id); if (!rr.error) manualRecap = ((rr.data ?? []) as any[]).map((x) => ({ size_label: x.size_label, qty: Number(x.qty) })); }
  const rekapMap = new Map<string, number>();
  nameRows.forEach((r) => { if (r.size) { const s = normalizeSize(r.size); rekapMap.set(s, (rekapMap.get(s) ?? 0) + 1); } });
  const rekap = manualRecap.length ? sortSizes(manualRecap.map((x) => ({ size_label: x.size_label, n: x.qty }))) : sortSizes(Array.from(rekapMap, ([size_label, n]) => ({ size_label, n })));

  const itemQty = its.reduce((a, it) => a + Number(it.qty ?? 0) + Number((it as any).bonus_qty ?? 0), 0);
  const totalBonus = its.reduce((a, it) => a + Number((it as any).bonus_qty ?? 0), 0);
  const totalQty = itemQty || manualRecap.reduce((a, x) => a + x.qty, 0) || nameRows.length;
  const produkNama = its.map((i) => i.product_name).filter(Boolean).join(", ") || "-";
  const bahanNama = Array.from(new Set(its.map((i) => i.material_name).filter(Boolean))).join(", ") || "-";

  return (
    <div className="p-6">
      <PrintBar title={"SPK Produksi " + o.work_order_no} />
      <div className="mx-auto max-w-[840px] rounded bg-white p-9 text-[12px] shadow-[0_2px_14px_rgba(16,24,40,.1)]">
        {/* HEADER */}
        <div className="flex items-start justify-between border-b-[3px] border-navy pb-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/latitude-logo.png" alt={company.nama} className="h-12 w-auto" />
            <div>
              <b className="block text-[15px]">{company.nama.toUpperCase()}</b>
              <span className="block text-[10.5px] text-ink-2">{company.tagline}</span>
              <span className="block text-[10.5px] text-ink-2">{company.kontak}{company.instagram ? " · " + company.instagram : ""}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-extrabold tracking-wide text-navy">SURAT PERINTAH KERJA</div>
            <div className="text-[11px] text-ink-2">Khusus Tim Produksi</div>
            <div className="mt-1.5 text-[13px] font-extrabold">No. <b className="rounded bg-navy px-2.5 py-0.5 text-white">{o.work_order_no}</b></div>
          </div>
        </div>

        {/* 1. INFO PRODUKSI */}
        <SecTitle>1. INFORMASI PRODUKSI</SecTitle>
        <table className="w-full border-collapse">
          <tbody>
            <tr><td className={lbl + " w-[22%]"}>No. Work Order</td><td className={cell + " w-[28%]"}>{o.work_order_no}</td><td className={lbl + " w-[22%]"}>Deadline</td><td className={cell + " w-[28%] font-bold text-[#a5292f]"}>{tgl(o.deadline)}</td></tr>
            <tr><td className={lbl}>Jenis Produk</td><td className={cell}>{produkNama}</td><td className={lbl}>Jumlah Total</td><td className={cell + " font-extrabold"}>{totalQty} pcs{totalBonus > 0 ? ` (termasuk ${totalBonus} bonus)` : ""}</td></tr>
            <tr><td className={lbl}>Bahan</td><td className={cell}>{bahanNama}</td><td className={lbl}>Metode Kirim</td><td className={cell}>{o.metode_kirim || "-"}</td></tr>
            <tr><td className={lbl}>Nama Penerima</td><td className={cell}>&nbsp;</td><td className={lbl}>No. Penerima</td><td className={cell}>&nbsp;</td></tr>
            <tr><td className={lbl}>Alamat Pengiriman</td><td className={cell} colSpan={3}>{o.alamat_kirim || o.customers?.lokasi || "-"}</td></tr>
          </tbody>
        </table>
        {o.spec_note && <div className="mt-2 rounded-lg border border-[#c7ced9] bg-[#fafbfc] p-2.5 text-[11.5px]"><b>Catatan spesifikasi:</b> {o.spec_note}</div>}
        {addons.length > 0 && (
          <div className="mt-2 rounded-lg border border-[#c7ced9] bg-[#fafbfc] p-2.5 text-[11.5px]">
            <b>Tambahan produksi (custom):</b>
            <ul className="mt-1 list-disc pl-4">
              {addons.map((a, i) => <li key={i}>{a.label}{a.product_ref ? ` — ${a.product_ref}` : ""} ({a.qty} pcs)</li>)}
            </ul>
          </div>
        )}

        {/* 2. DESIGN MOCKUP FINAL */}
        <SecTitle>2. DESIGN MOCKUP FINAL</SecTitle>
        {designPhotos.length > 0 ? (
          <div className="grid grid-cols-2 gap-2">
            {designPhotos.map((d, i) => (
              <div key={i} className="rounded-lg border border-[#c7ced9] p-1.5">
                <div className="flex h-[200px] items-center justify-center overflow-hidden rounded border border-[#e3e7ee] bg-[#fafbfc]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={d.url!} alt={d.filename || "Desain"} className="h-full w-full object-contain" />
                </div>
                {d.note && <div className="mt-1 text-[10px] leading-tight text-ink-2"><b>Ket:</b> {d.note}</div>}
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-[#c7ced9] p-6 text-center text-[11px] text-ink-3">— Belum ada foto desain mockup final (upload di detail order) —</div>
        )}

        {/* Logo & penempatan bila ada */}
        {logos.length > 0 && (
          <>
            <div className="mt-3 mb-1 text-[11.5px] font-bold text-ink-2">Logo &amp; Penempatan</div>
            <div className="grid grid-cols-5 gap-2">
              {logos.map((lg) => (
                <div key={lg.slot} className="rounded-lg border border-[#c7ced9] p-1.5">
                  <div className="flex h-[70px] items-center justify-center overflow-hidden rounded border border-[#e3e7ee] bg-[#fafbfc]">
                    {lg.url ? (/* eslint-disable-next-line @next/next/no-img-element */ <img src={lg.url} alt={`Logo ${lg.slot}`} className="h-full w-full object-contain" />) : <span className="text-[8.5px] text-ink-3">—</span>}
                  </div>
                  <div className="mt-1 min-h-[30px] text-[8.5px] leading-tight text-ink-2">{lg.keterangan || "\u00A0"}</div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* 3. DATA UKURAN */}
        <SecTitle>3. DATA UKURAN</SecTitle>
        <div className="mb-1 text-[11.5px] font-bold text-ink-2">a. Rekap jumlah per size</div>
        <div className="mb-3 flex flex-wrap gap-2 text-[11.5px]">
          {rekap.length ? rekap.map((r) => (<span key={r.size_label} className="rounded border border-[#c7ced9] bg-[#e3f6f2] px-2 py-0.5 font-bold">{r.size_label}: {r.n}</span>)) : <span className="text-[11px] italic text-ink-3">Belum ada rekap ukuran.</span>}
          <span className="rounded border border-[#c7ced9] bg-[#f4f6f9] px-2 py-0.5 font-extrabold">Total: {totalQty} pcs</span>
        </div>

        <div className="mb-1 text-[11.5px] font-bold text-ink-2">b. Size chart produk{scJenis ? ` — ${scJenis}` : ""}</div>
        <div className="mb-3 rounded-lg border border-[#c7ced9] p-2">
          <div className="flex min-h-[180px] items-center justify-center bg-[#fafbfc]">
            {scUrl ? (/* eslint-disable-next-line @next/next/no-img-element */ <img src={scUrl} alt="Size chart" className="max-h-[380px] w-full object-contain" />) : <span className="py-14 text-[11px] text-ink-3">— Size chart belum tersedia —</span>}
          </div>
          {scNote && <div className="mt-1 text-[10.5px] text-ink-2"><b>Keterangan:</b> {scNote}</div>}
        </div>

        <div className="mb-1 text-[11.5px] font-bold text-ink-2">c. Daftar nama &amp; nomor</div>
        {nameRows.length > 0 ? (
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr>
                <th className={lbl}>No</th><th className={lbl + " text-left"}>Nama</th>{isJersey && <th className={lbl}>No. Pgg</th>}<th className={lbl}>Size</th><th className={lbl}>Paraf QC</th><th className={lbl + " text-left"}>Catatan</th>
              </tr>
            </thead>
            <tbody>
              {nameRows.map((r, i) => (
                <tr key={i}>
                  <td className={cell + " text-center text-ink-3"}>{i + 1}</td>
                  <td className={cell}>{r.nama}</td>
                  {isJersey && <td className={(r.no_punggung ? cell : blank) + " text-center font-bold"}>{r.no_punggung ?? ""}</td>}
                  <td className={cell + " text-center font-bold"}>{normSize(r.size)}</td>
                  <td className={blank}></td>
                  <td className={r.catatan ? cell : blank}>{r.catatan ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-[11px] italic text-ink-3">Tidak ada daftar nama (order per rekap ukuran). Produksi mengacu pada rekap jumlah per size di atas.</p>
        )}

        {/* 4. TANDA TANGAN */}
        <SecTitle>4. PENGESAHAN</SecTitle>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#c7ced9] p-3 text-center">
            <div className="mb-1 text-[11px] font-bold text-ink-2">Dikeluarkan oleh,</div>
            <div className="font-extrabold text-navy">PIHAK {company.nama.toUpperCase()}</div>
            <div className="h-16" />
            <div className="mx-auto w-[75%] border-t border-ink-2 pt-1 text-[11px] text-ink-2">Nama &amp; Tanggal</div>
          </div>
          <div className="rounded-lg border border-[#c7ced9] p-3 text-center">
            <div className="mb-1 text-[11px] font-bold text-ink-2">Diterima &amp; dikerjakan oleh,</div>
            <div className="font-extrabold text-navy">KEPALA PRODUKSI</div>
            <div className="h-16" />
            <div className="mx-auto w-[75%] border-t border-ink-2 pt-1 text-[11px] text-ink-2">Nama &amp; Tanggal</div>
          </div>
        </div>

        <div className="mt-6 border-t border-[#eef1f6] pt-2.5 text-center text-[10px] text-ink-3">
          Surat Perintah Kerja Produksi — dokumen internal {company.nama}. Dibuat otomatis oleh LBMS.
        </div>
      </div>
    </div>
  );
}
