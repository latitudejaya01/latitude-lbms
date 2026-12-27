import { notFound } from "next/navigation";
import { requireProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getCompany } from "@/lib/company";
import { PrintBar } from "@/components/print-button";
import { tgl, rp } from "@/lib/format";
import { normalizeSize, sortSizes, sortRowsBySize } from "@/lib/sizes";
import { matchJenis } from "@/lib/jenis";
import { type Order, type OrderItem } from "@/lib/types";

export const dynamic = "force-dynamic";

function SecTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-2 mt-5 rounded-[7px] bg-navy px-3 py-1.5 text-[13px] font-extrabold tracking-wide text-white">
      {children}
    </h2>
  );
}
const cell = "border border-[#c7ced9] p-2 align-top";
const lbl = "border border-[#c7ced9] bg-[#f4f6f9] p-2 font-bold text-ink-2 align-top";
const blank = "border border-[#c7ced9] p-2 align-top h-7";

const KETENTUAN = [
  "Produksi dilakukan berdasarkan desain, spesifikasi, data ukuran, dan jumlah yang tercantum dalam Work Order (WO) ini dan telah disetujui customer.",
  "Produksi dimulai setelah customer menyetujui WO (tanda tangan atau persetujuan tertulis via WhatsApp/email) dan membayar DP minimal 50% dari total nilai order.",
  "Customer wajib memeriksa kebenaran nama, nomor, ukuran, desain, warna, dan jumlah sebelum approval. Kesalahan data dari customer setelah approval bukan tanggung jawab konveksi.",
  "Perubahan data atau desain setelah approval dapat dikenakan biaya tambahan dan/atau perubahan deadline. Perubahan tidak dapat dilakukan untuk bahan yang sudah dipotong, disablon, atau dibordir.",
  "Deadline dihitung sejak data lengkap, approval WO, dan DP diterima.",
  "Toleransi ukuran hasil produksi adalah ±1–2 cm dari size chart acuan, karena proses produksi dan karakteristik bahan.",
  "Perbedaan warna antara tampilan layar/mockup dan produk fisik dapat terjadi karena perbedaan perangkat dan proses produksi, dan tidak termasuk cacat produksi.",
  "Komplain diajukan paling lambat 7 hari kalender sejak barang diterima, wajib disertai foto bukti dan video unboxing utuh tanpa terputus sejak paket masih tersegel.",
  "Garansi berlaku untuk cacat produksi: jahitan lepas/tidak rapi, sablon/bordir tidak sesuai approval, ukuran di luar toleransi, dan kekurangan jumlah. Garansi tidak berlaku untuk kesalahan data dari customer serta kerusakan akibat pemakaian atau pencucian.",
  "Komplain yang disetujui diselesaikan dengan perbaikan atau penggantian unit yang cacat. Pengembalian dana hanya diberikan jika disepakati kedua pihak.",
  "Toleransi keterlambatan adalah 3 hari kerja dari deadline. Jika melebihi, dapat berlaku kompensasi sesuai kesepakatan. Kompensasi tidak berlaku jika keterlambatan disebabkan revisi, keterlambatan data/pembayaran dari customer, atau keadaan kahar.",
  "Pelunasan wajib dilakukan sebelum barang diambil atau dikirim. Barang yang belum diambil/dilunasi lebih dari 30 hari setelah selesai produksi berada di luar tanggung jawab konveksi.",
];

const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "3XL", "4XL"];
function normSize(s: string | null): string {
  const u = (s || "").toUpperCase();
  if (u === "XXXL") return "3XL";
  if (u === "XXXXL") return "4XL";
  return u;
}

export default async function WOPrint({ params }: { params: { id: string } }) {
  await requireProfile();
  const supabase = createClient();
  const company = await getCompany();
  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, work_order_no, status, order_date, deadline, total, notes, design_url, design_version, design_note, spec_note, customers(instansi, nama_pic, whatsapp, lokasi)"
    )
    .eq("id", params.id)
    .single();
  if (!order) notFound();
  const o = order as unknown as Order;

  // Kolom tambahan (migrasi 0013) diambil terpisah & toleran — kalau belum ada, halaman tetap jalan
  const { data: ex } = await supabase.from("orders").select("alamat_kirim, metode_kirim, admin_marketing").eq("id", params.id).maybeSingle();
  if (ex) { o.alamat_kirim = ex.alamat_kirim; o.metode_kirim = ex.metode_kirim; o.admin_marketing = ex.admin_marketing; }

  const [{ data: items }, { data: names }, { data: logoRows }] = await Promise.all([
    supabase.from("order_items").select("id, order_id, product_name, material_name, qty, unit_price, line_total").eq("order_id", o.id),
    supabase.from("order_name_list").select("no, nama, size, no_punggung, catatan").eq("order_id", o.id).order("no", { ascending: true }),
    supabase.from("order_logos").select("slot, path, keterangan").eq("order_id", o.id),
  ]);
  const its = (items ?? []) as OrderItem[];
  // bonus_qty per item (toleran bila 0027 belum dijalankan)
  { const rb = await supabase.from("order_items").select("id, bonus_qty").eq("order_id", o.id); if (!rb.error) { const bm = new Map(((rb.data ?? []) as any[]).map((x) => [x.id, Number(x.bonus_qty) || 0])); its.forEach((it: any) => { it.bonus_qty = bm.get(it.id) ?? 0; }); } }
  const totalBonus = its.reduce((a, it) => a + Number((it as any).bonus_qty ?? 0), 0);

  // 5 slot logo + signed URL
  const baseLogos = (logoRows ?? []) as { slot: number; path: string | null; keterangan: string | null }[];
  const logoPaths = baseLogos.map((l) => l.path).filter((p): p is string => !!p);
  const logoUrl = new Map<string, string | null>();
  if (logoPaths.length) {
    const { data: signedL } = await supabase.storage.from("designs").createSignedUrls(logoPaths, 3600);
    (signedL ?? []).forEach((s) => logoUrl.set(s.path as string, s.signedUrl));
  }
  const logoBySlot = new Map(baseLogos.map((l) => [l.slot, l]));
  const logos = [1, 2, 3, 4, 5].map((slot) => {
    const r = logoBySlot.get(slot);
    return { slot, keterangan: r?.keterangan ?? "", url: r?.path ? logoUrl.get(r.path) ?? null : null };
  });

  // Foto desain + keterangan (order_designs) — toleran kolom note (0025)
  let dRows: any[] = [];
  {
    const r = await supabase.from("order_designs").select("id, path, filename, note").eq("order_id", o.id).order("created_at", { ascending: true });
    if (r.error) {
      const r2 = await supabase.from("order_designs").select("id, path, filename").eq("order_id", o.id).order("created_at", { ascending: true });
      dRows = ((r2.data ?? []) as any[]).map((d) => ({ ...d, note: null }));
    } else dRows = r.data ?? [];
  }
  const dPaths = dRows.map((d) => d.path).filter((p): p is string => !!p);
  const dUrl = new Map<string, string | null>();
  if (dPaths.length) { const { data: sg } = await supabase.storage.from("designs").createSignedUrls(dPaths, 3600); (sg ?? []).forEach((s) => dUrl.set(s.path as string, s.signedUrl)); }
  const isImgName = (n: string | null) => !!n && /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(n);
  const designPhotos = dRows
    .map((d) => ({ url: dUrl.get(d.path) ?? null, filename: d.filename as string | null, note: d.note as string | null, img: isImgName(d.filename) }))
    .filter((d) => d.url && d.img);

  // Size chart: override order (toleran) → kalau kosong, pakai pustaka sesuai jenis produk
  const { data: scRow } = await supabase.from("orders").select("size_chart_path, size_chart_note").eq("id", params.id).maybeSingle();
  let scPath: string | null = (scRow as any)?.size_chart_path ?? null;
  let scNote: string | null = (scRow as any)?.size_chart_note ?? null;
  // Biaya tambahan / add-on (toleran bila tabel 0031 belum ada)
  let addons: { product_ref: string | null; label: string; qty: number; unit_price: number; line_total: number }[] = [];
  { const ra = await supabase.from("order_addons").select("product_ref, label, qty, unit_price, line_total, created_at").eq("order_id", o.id).order("created_at", { ascending: true }); if (!ra.error) addons = ((ra.data ?? []) as any[]).map((x) => ({ product_ref: x.product_ref ?? null, label: x.label, qty: Number(x.qty) || 0, unit_price: Number(x.unit_price) || 0, line_total: Number(x.line_total) || 0 })); }

  const scJenis = matchJenis(its[0]?.product_name);
  if (!scPath && scJenis) {
    const { data: lc } = await supabase.from("size_charts").select("path, keterangan").eq("jenis", scJenis).maybeSingle();
    if (lc) { scPath = (lc as any).path ?? null; scNote = scNote || ((lc as any).keterangan ?? null); }
  }
  let scUrl: string | null = null;
  if (scPath) {
    const { data: sg } = await supabase.storage.from("designs").createSignedUrls([scPath], 3600);
    scUrl = sg?.[0]?.signedUrl ?? null;
  }
  const nameRows = sortRowsBySize((names ?? []) as { no: number | null; nama: string; size: string | null; no_punggung: string | null; catatan: string | null }[]);
  // Jumlah total = dari ITEM ORDER (sumber data utama; ikut berubah saat item diedit),
  // fallback ke jumlah daftar nama bila item belum ada.
  // Rekap manual (order_size_recap) — diprioritaskan; fallback hitung dari daftar nama
  let manualRecap: { size_label: string; qty: number }[] = [];
  { const rr = await supabase.from("order_size_recap").select("size_label, qty").eq("order_id", o.id); if (!rr.error) manualRecap = ((rr.data ?? []) as any[]).map((x) => ({ size_label: x.size_label, qty: Number(x.qty) })); }
  const manualTotal = manualRecap.reduce((a, x) => a + x.qty, 0);

  const itemQty = its.reduce((a, it) => a + Number(it.qty ?? 0) + Number((it as any).bonus_qty ?? 0), 0);
  const totalQty = itemQty || manualTotal || nameRows.length;
  const produkNama = its.map((i) => i.product_name).filter(Boolean).join(", ") || "-";

  const rekapMap = new Map<string, number>();
  nameRows.forEach((r) => { if (r.size) { const s = normalizeSize(r.size); rekapMap.set(s, (rekapMap.get(s) ?? 0) + 1); } });
  const rekap = manualRecap.length
    ? sortSizes(manualRecap.map((x) => ({ size_label: x.size_label, n: x.qty })))
    : sortSizes(Array.from(rekapMap, ([size_label, n]) => ({ size_label, n })));

  return (
    <div className="p-6">
      <PrintBar title={"Work Order " + o.work_order_no} />
      <div className="mx-auto max-w-[840px] rounded bg-white p-9 text-[12px] shadow-[0_2px_14px_rgba(16,24,40,.1)]">
        {/* HEADER */}
        <div className="flex items-start justify-between border-b-[3px] border-navy pb-3">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/latitude-logo.png" alt={company.nama} className="h-12 w-auto" />
            <div>
              <b className="block text-[15px]">{company.nama.toUpperCase()}</b>
              <span className="block text-[10.5px] text-ink-2">{company.tagline}</span>
              <span className="block text-[10.5px] text-ink-2">{company.alamat}{company.kota ? ", " + company.kota : ""}</span>
              <span className="block text-[10.5px] text-ink-2">{company.kontak}{company.instagram ? " · " + company.instagram : ""}{company.email ? " · " + company.email : ""}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[18px] font-extrabold tracking-wide text-navy">WORK ORDER PRODUKSI</div>
            <div className="text-[11px] text-ink-2">Dokumen Acuan Produksi &amp; Approval Customer</div>
            <div className="mt-1.5 text-[13px] font-extrabold">No. <b className="rounded bg-navy px-2.5 py-0.5 text-white">{o.work_order_no}</b></div>
          </div>
        </div>

        {/* 1. IDENTITAS ORDER */}
        <SecTitle>1. IDENTITAS ORDER</SecTitle>
        <table className="w-full border-collapse">
          <tbody>
            <tr><td className={lbl}>No. Work Order</td><td className={cell}>{o.work_order_no}</td><td className={lbl}>Tanggal Order</td><td className={cell}>{tgl(o.order_date)}</td></tr>
            <tr><td className={lbl}>Nama Customer / Instansi</td><td className={cell}>{o.customers?.instansi ?? "-"}</td><td className={lbl}>PIC &amp; No. HP/WA</td><td className={cell}>{o.customers?.nama_pic} — {o.customers?.whatsapp ?? "-"}</td></tr>
            <tr><td className={lbl}>Produk</td><td className={cell}>{produkNama}</td><td className={lbl}>Jumlah Total</td><td className={cell}>{totalQty} pcs</td></tr>
            <tr><td className={lbl}>Deadline Selesai</td><td className={cell}>{tgl(o.deadline)}</td><td className={lbl}>Admin / Marketing</td><td className={cell}>{o.admin_marketing || "\u00A0"}</td></tr>
            <tr><td className={lbl}>Alamat Pengiriman</td><td className={cell}>{o.alamat_kirim || o.customers?.lokasi || "-"}</td><td className={lbl}>Metode Kirim</td><td className={cell}>{o.metode_kirim || "☐ Ambil ☐ Ekspedisi ☐ Kurir"}</td></tr>
          </tbody>
        </table>

        {/* Biaya Tambahan / Add-on */}
        {addons.length > 0 && (
          <table className="mb-3 w-full border-collapse text-[11.5px]">
            <tbody>
              <tr><td className={lbl} colSpan={4}>Biaya Tambahan (mis. lengan panjang, oversize)</td></tr>
              {addons.map((a, i) => (
                <tr key={i}>
                  <td className={cell}>+ {a.label}{a.product_ref ? ` · ${a.product_ref}` : ""}</td>
                  <td className={cell}>{a.qty} pcs</td>
                  <td className={cell}>{rp(a.unit_price)}</td>
                  <td className={cell}>{rp(a.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* 2. SPESIFIKASI PRODUK */}
        <SecTitle>2. SPESIFIKASI PRODUK</SecTitle>
        {o.spec_note && (
          <div className="mb-2 rounded-lg border border-[#c7ced9] bg-[#fafbfc] p-2.5 text-[11.5px]">
            <b>Catatan spesifikasi:</b> {o.spec_note}
          </div>
        )}
        <table className="w-full border-collapse">
          <tbody>
            <tr><td className={lbl + " w-[38%]"}>Jenis Bahan &amp; Gramasi</td><td className={cell}>&nbsp;</td></tr>
            <tr><td className={lbl}>Warna Bahan (kode/nama)</td><td className={cell}>&nbsp;</td></tr>
            <tr><td className={lbl}>Model / Pola</td><td className={cell}>☐ Regular ☐ Slimfit ☐ Oversize &nbsp;&nbsp; ☐ Lengan pendek ☐ Lengan panjang</td></tr>
            <tr><td className={lbl}>Kerah / Rib / Manset</td><td className={cell}>&nbsp;</td></tr>
            <tr><td className={lbl}>Warna Benang Jahit</td><td className={cell}>&nbsp;</td></tr>
            <tr><td className={lbl}>Label / Size Tag / Hangtag</td><td className={cell}>☐ Label konveksi ☐ Label customer ☐ Tanpa label</td></tr>
            <tr><td className={lbl}>Packing</td><td className={cell}>☐ Plastik per pcs ☐ Dipisah per nama/size ☐ Lainnya: ________</td></tr>
          </tbody>
        </table>

        {/* 3. DETAIL ARTWORK / SABLON */}
        <SecTitle>3. DETAIL ARTWORK / SABLON</SecTitle>
        <table className="w-full border-collapse">
          <thead>
            <tr><th className={lbl + " text-left"}>Posisi</th><th className={lbl + " text-left"}>Teknik (DTF/Plastisol/Rubber/Bordir)</th><th className={lbl + " text-left"}>Ukuran (cm)</th><th className={lbl + " text-left"}>Warna / Keterangan</th></tr>
          </thead>
          <tbody>
            {["Dada kiri", "Dada kanan", "Lengan kanan", "Lengan kiri", "Punggung atas", "Punggung (nama/nomor)", "Lainnya"].map((pos) => (
              <tr key={pos}><td className={cell + " font-semibold"}>{pos}</td><td className={blank}></td><td className={blank}></td><td className={blank}></td></tr>
            ))}
          </tbody>
        </table>
        <p className="mt-1 text-[10.5px] italic text-ink-3">Isi hanya posisi yang dipakai. Ukuran logo ditulis lebar × tinggi (cm).</p>

        {/* 4. DESIGN / MOCKUP FINAL */}
        <SecTitle>4. DESIGN / MOCKUP FINAL</SecTitle>
        <div className="rounded-lg border border-[#c7ced9] p-2">
          <div className="mb-2 text-center text-[11px] font-bold text-ink-2">AREA DESIGN / MOCKUP FINAL (tampak depan – belakang – samping)</div>
          <div className="flex min-h-[220px] items-center justify-center bg-[#fafbfc]">
            {o.design_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={o.design_url} alt="Desain final" className="max-h-[420px] w-full object-contain" />
            ) : (
              <span className="py-16 text-[11px] text-ink-3">— Belum ada gambar desain (upload di halaman detail order) —</span>
            )}
          </div>
        </div>
        <table className="mt-2 w-full border-collapse">
          <tbody>
            <tr><td className={lbl + " w-[25%]"}>Versi / Revisi ke-</td><td className={cell}>{o.design_version ?? ""}</td><td className={lbl + " w-[22%]"}>Tanggal Approval</td><td className={cell}>&nbsp;</td></tr>
          </tbody>
        </table>
        {o.design_note && (
          <div className="mt-2 rounded-lg border border-[#c7ced9] bg-[#fafbfc] p-2.5 text-[11.5px]">
            <b>Catatan Desain:</b> {o.design_note}
          </div>
        )}

        {/* Logo & penempatan (5 slot) */}
        <div className="mt-3 mb-1 text-[11.5px] font-bold text-ink-2">Logo &amp; Penempatan Desain</div>
        <div className="grid grid-cols-5 gap-2">
          {logos.map((lg) => (
            <div key={lg.slot} className="rounded-lg border border-[#c7ced9] p-1.5">
              <div className="mb-1 text-center text-[9.5px] font-extrabold text-ink-2">LOGO {lg.slot}</div>
              <div className="flex h-[70px] items-center justify-center overflow-hidden rounded border border-[#e3e7ee] bg-[#fafbfc]">
                {lg.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={lg.url} alt={`Logo ${lg.slot}`} className="h-full w-full object-contain" />
                ) : (
                  <span className="text-[8.5px] text-ink-3">—</span>
                )}
              </div>
              <div className="mt-1 min-h-[34px] text-[8.5px] leading-tight text-ink-2">{lg.keterangan || "\u00A0"}</div>
            </div>
          ))}
        </div>
        <p className="mt-1 text-[10px] italic text-ink-3">Tiap slot: gambar logo/artwork + keterangan posisi, teknik, ukuran, dan warna.</p>

        {/* Desain mockup final — beberapa foto (mis. jersey varian warna) + keterangan masing-masing */}
        {designPhotos.length > 0 && (
          <>
            <div className="mt-3 mb-1 text-[11.5px] font-bold text-ink-2">Desain Mockup Final</div>
            <div className="grid grid-cols-2 gap-2">
              {designPhotos.map((d, i) => (
                <div key={i} className="rounded-lg border border-[#c7ced9] p-1.5">
                  <div className="flex h-[160px] items-center justify-center overflow-hidden rounded border border-[#e3e7ee] bg-[#fafbfc]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.url!} alt={d.filename || "Desain"} className="h-full w-full object-contain" />
                  </div>
                  {d.note && <div className="mt-1 text-[9px] leading-tight text-ink-2"><b>Ket:</b> {d.note}</div>}
                </div>
              ))}
            </div>
          </>
        )}

        {/* SIZE CHART (otomatis sesuai jenis / override) */}
        <div className="mt-3 mb-1 flex items-center justify-between">
          <span className="text-[11.5px] font-bold text-ink-2">Size Chart{scJenis ? ` — ${scJenis}` : ""}</span>
        </div>
        <div className="rounded-lg border border-[#c7ced9] p-2">
          <div className="flex min-h-[200px] items-center justify-center bg-[#fafbfc]">
            {scUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={scUrl} alt="Size chart" className="max-h-[420px] w-full object-contain" />
            ) : (
              <span className="py-16 text-[11px] text-ink-3">— Size chart belum tersedia untuk jenis ini (atur di menu Size Chart) —</span>
            )}
          </div>
          {scNote && <div className="mt-1 text-[10.5px] text-ink-2"><b>Keterangan:</b> {scNote}</div>}
        </div>

        {/* 5. DATA UKURAN */}
        <SecTitle>5. DATA UKURAN</SecTitle>
        <div className="mb-1 text-[11.5px] font-bold text-ink-2">a. Rekap jumlah per size</div>
        <div className="mb-3 flex flex-wrap gap-2 text-[11.5px]">
          {rekap.map((r) => (
            <span key={r.size_label} className="rounded border border-[#c7ced9] bg-[#e3f6f2] px-2 py-0.5 font-bold">{r.size_label}: {r.n}</span>
          ))}
          <span className="rounded border border-[#c7ced9] bg-[#f4f6f9] px-2 py-0.5 font-extrabold">Total: {nameRows.length}</span>
        </div>

        <div className="mb-1 text-[11.5px] font-bold text-ink-2">b. Size chart acuan (toleransi ±1–2 cm)</div>
        <table className="mb-3 w-full border-collapse text-[11px]">
          <thead>
            <tr><th className={lbl + " text-left"}>Ukuran (cm)</th>{SIZES.map((s) => <th key={s} className={lbl}>{s}</th>)}</tr>
          </thead>
          <tbody>
            {["Lebar Dada", "Panjang Badan", "Panjang Lengan"].map((r) => (
              <tr key={r}><td className={cell + " font-semibold"}>{r}</td>{SIZES.map((s) => <td key={s} className={blank}></td>)}</tr>
            ))}
          </tbody>
        </table>

        <div className="mb-1 text-[11.5px] font-bold text-ink-2">c. Daftar nama &amp; nomor</div>
        {nameRows.length > 0 ? (
          <table className="w-full border-collapse text-[10.5px]">
            <thead>
              <tr>
                <th className={lbl}>No</th><th className={lbl + " text-left"}>Nama (sesuai cetak)</th><th className={lbl}>Nomor</th><th className={lbl}>Size</th><th className={lbl}>Pria/Wanita</th><th className={lbl + " text-left"}>Lengan / Ket.</th>
              </tr>
            </thead>
            <tbody>
              {nameRows.map((r, i) => (
                <tr key={i}>
                  <td className={cell + " text-center text-ink-3"}>{i + 1}</td>
                  <td className={cell}>{r.nama}</td>
                  <td className={(r.no_punggung ? cell : blank) + " text-center font-bold"}>{r.no_punggung ?? ""}</td>
                  <td className={cell + " text-center font-bold"}>{normSize(r.size)}</td>
                  <td className={blank}></td>
                  <td className={r.catatan ? cell : blank}>{r.catatan ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-[11px] italic text-ink-3">Daftar nama &amp; ukuran belum diinput. Tambahkan di halaman detail order.</p>
        )}

        {/* 6. KETENTUAN PRODUKSI */}
        <SecTitle>6. KETENTUAN PRODUKSI</SecTitle>
        <ol className="list-decimal space-y-1 pl-5 text-[10.5px] leading-snug text-ink-2">
          {KETENTUAN.map((k, i) => <li key={i}>{k}</li>)}
        </ol>

        {/* 7. APPROVAL CUSTOMER */}
        <SecTitle>7. APPROVAL CUSTOMER</SecTitle>
        <div className="mb-2 text-[12px] font-bold">Status desain: ☐ APPROVED – lanjut produksi&nbsp;&nbsp;&nbsp;☐ REVISI – lihat catatan desain</div>
        <p className="mb-3 text-[10.5px] text-ink-2">
          Dengan menandatangani dokumen ini (atau menyetujui tertulis via WhatsApp/email), customer menyatakan telah memeriksa dan menyetujui desain, spesifikasi, data ukuran, jumlah, serta ketentuan produksi dalam Work Order ini.
        </p>
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-lg border border-[#c7ced9] p-3">
            <div className="mb-8 border-b border-[#eef1f6] pb-1.5 font-extrabold text-navy">CUSTOMER</div>
            <div className="text-[11px] text-ink-2">Nama: {o.customers?.nama_pic ?? "____________"}</div>
            <div className="mt-1.5 text-[11px] text-ink-2">Jabatan: ____________</div>
            <div className="mt-1.5 text-[11px] text-ink-2">TTD &amp; Tanggal: ____________</div>
          </div>
          <div className="rounded-lg border border-[#c7ced9] p-3">
            <div className="mb-8 border-b border-[#eef1f6] pb-1.5 font-extrabold text-navy">PIHAK KONVEKSI</div>
            <div className="text-[11px] text-ink-2">Nama: ____________</div>
            <div className="mt-1.5 text-[11px] text-ink-2">Jabatan: ____________</div>
            <div className="mt-1.5 text-[11px] text-ink-2">TTD &amp; Stempel: ____________</div>
          </div>
        </div>
        <div className="mt-2 text-center text-[11px] font-extrabold text-navy">CUSTOMER APPROVAL = ACUAN PRODUKSI FINAL</div>

        {/* 8. KONTROL PRODUKSI (INTERNAL) */}
        <SecTitle>8. KONTROL PRODUKSI (INTERNAL – TIDAK UNTUK CUSTOMER)</SecTitle>
        <table className="w-full border-collapse text-[10.5px]">
          <thead>
            <tr>
              <th className={lbl + " text-left"}>Tahap</th><th className={lbl}>PIC</th><th className={lbl}>Tgl Mulai</th><th className={lbl}>Tgl Selesai</th><th className={lbl}>Paraf</th><th className={lbl + " text-left"}>Catatan</th>
            </tr>
          </thead>
          <tbody>
            {["Cek bahan masuk", "Cutting / potong", "Sablon / bordir", "Jahit", "Quality Control (QC)", "Finishing & packing", "Pengiriman / serah terima"].map((t) => (
              <tr key={t}><td className={cell + " font-semibold"}>{t}</td><td className={blank}></td><td className={blank}></td><td className={blank}></td><td className={blank}></td><td className={blank}></td></tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 border-t border-[#eef1f6] pt-2.5 text-center text-[10px] text-ink-3">
          Work Order dibuat otomatis oleh Latitude Business Management System (LBMS).
        </div>
      </div>
    </div>
  );
}
