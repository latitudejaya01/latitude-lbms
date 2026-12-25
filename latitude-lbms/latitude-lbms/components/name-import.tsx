"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { importNameList, saveSizeRecap, type NameRow } from "@/app/(app)/orders/namelist-actions";
import { normalizeSize, sortSizes, isKnownSize, mergeAndSort, totalQty, type SizeRow } from "@/lib/sizes";

type Tipe = "jersey" | "patch" | "rekap";

// Baca blok REKAP qty-per-size dari sheet (otomatis): horizontal, vertikal, atau inline.
function parseRecap(aoa: unknown[][]): SizeRow[] {
  const G = aoa.map((r) => (Array.isArray(r) ? r.map((c) => (c == null ? "" : String(c).trim())) : []));
  const isNum = (s: string) => /^\d+([.,]\d+)?$/.test(s);
  const alphaSize = (s: string) => !!s && isKnownSize(s) && !isNum(s); // S,M,L,XL,XXL,ALL SIZE (bukan angka murni)

  // (A) HORIZONTAL: satu baris berisi ≥2 label ukuran, qty pada baris atas/bawah di kolom sama
  for (let i = 0; i < G.length; i++) {
    const sizeCells = G[i].map((c, idx) => ({ idx, label: c })).filter((x) => alphaSize(x.label));
    if (sizeCells.length < 2) continue;
    for (const qi of [i + 1, i - 1]) {
      if (qi < 0 || qi >= G.length) continue;
      const numericCount = sizeCells.filter((sc) => isNum(G[qi][sc.idx] || "")).length;
      if (numericCount >= Math.max(2, Math.ceil(sizeCells.length / 2))) {
        const out: SizeRow[] = [];
        for (const sc of sizeCells) {
          const cell = G[qi][sc.idx] || "";
          if (isNum(cell)) out.push({ size_label: normalizeSize(sc.label), qty: Math.round(Number(cell.replace(",", "."))) });
        }
        if (out.length) return mergeAndSort(out);
      }
    }
  }

  // (B) VERTIKAL: baris dengan sel ukuran + angka di kolom kanannya (mis. "Ukuran | Jumlah")
  const vout: SizeRow[] = [];
  for (const row of G) {
    for (let c = 0; c < row.length; c++) {
      if (!alphaSize(row[c])) continue;
      for (let d = c + 1; d < row.length; d++) {
        if (row[d] === "") continue;
        if (isNum(row[d])) vout.push({ size_label: normalizeSize(row[c]), qty: Math.round(Number(row[d].replace(",", "."))) });
        break;
      }
    }
  }
  if (vout.length) return mergeAndSort(vout);

  // (C) INLINE: "S:5, M:10, L:8" dalam teks sel
  const text = G.flat().join("  ");
  const re = /\b(XS|S|M|L|XL|XXL|XXXL|2XL|3XL|4XL|5XL|ALL\s*SIZE)\s*[:=x]?\s*(\d{1,4})\b/gi;
  const iout: SizeRow[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) iout.push({ size_label: normalizeSize(m[1]), qty: Number(m[2]) });
  return mergeAndSort(iout);
}

// cocokkan header kolom (fleksibel, tidak peduli huruf besar/kecil & spasi)
function headerIndex(cells: string[]) {
  const norm = cells.map((c) => String(c ?? "").toLowerCase().replace(/\s+/g, " ").trim());
  const find = (tests: (s: string) => boolean) => norm.findIndex(tests);
  const idxBack = find((s) => /(no|nomor|nmr)\.?\s*punggung/.test(s));
  const idxName = find((s) => /nama\s*(punggung|patch)/.test(s)) >= 0
    ? find((s) => /nama\s*(punggung|patch)/.test(s))
    : find((s) => s === "nama" || s.startsWith("nama"));
  const idxSize = find((s) => s === "ukuran" || s === "size" || s === "uk" || s.startsWith("ukuran"));
  const idxNote = find((s) => s.startsWith("catatan") || s.startsWith("ket") || s.startsWith("note"));
  const idxNo = (() => {
    // "no" urut = kolom "no"/"no." yang BUKAN "no punggung"
    for (let i = 0; i < norm.length; i++) {
      if (i === idxBack) continue;
      if (norm[i] === "no" || norm[i] === "no." || norm[i] === "nomor" || norm[i] === "#") return i;
    }
    return -1;
  })();
  return { idxNo, idxName, idxBack, idxSize, idxNote };
}

function parseSheet(aoa: unknown[][], tipe: Tipe): NameRow[] {
  const rows = aoa.map((r) => (Array.isArray(r) ? r.map((c) => (c == null ? "" : String(c))) : []));
  // cari baris header: ada sel "nama…" dan ada "ukuran/size"
  let hi = -1;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const low = rows[i].map((c) => c.toLowerCase());
    const hasNama = low.some((c) => c.includes("nama"));
    const hasSize = low.some((c) => c === "ukuran" || c === "size" || c.startsWith("ukuran") || c === "uk");
    if (hasNama && hasSize) { hi = i; break; }
  }

  const out: NameRow[] = [];
  if (hi >= 0) {
    const map = headerIndex(rows[hi]);
    for (let i = hi + 1; i < rows.length; i++) {
      const r = rows[i];
      if (!r.length || r.every((c) => c.trim() === "")) continue;
      const nama = map.idxName >= 0 ? r[map.idxName]?.trim() : "";
      const size = map.idxSize >= 0 ? r[map.idxSize]?.trim() : "";
      if (!nama && !size) continue;
      out.push({
        no: map.idxNo >= 0 ? Number(r[map.idxNo]) || null : null,
        nama: nama || "",
        no_punggung: tipe === "jersey" && map.idxBack >= 0 ? r[map.idxBack]?.trim() || null : null,
        size: size || null,
        catatan: map.idxNote >= 0 ? r[map.idxNote]?.trim() || null : null,
      });
    }
    return out;
  }

  // fallback posisi kolom (tanpa header)
  // jersey: [no, nama, no_punggung, ukuran, catatan] | patch: [no, nama, ukuran, catatan]
  for (const r of rows) {
    if (!r.length || r.every((c) => c.trim() === "")) continue;
    if (tipe === "jersey") {
      const [no, nama, back, size, cat] = r;
      if (!nama?.trim() && !size?.trim()) continue;
      out.push({ no: Number(no) || null, nama: (nama || "").trim(), no_punggung: (back || "").trim() || null, size: (size || "").trim() || null, catatan: (cat || "").trim() || null });
    } else {
      const [no, nama, size, cat] = r;
      if (!nama?.trim() && !size?.trim()) continue;
      out.push({ no: Number(no) || null, nama: (nama || "").trim(), no_punggung: null, size: (size || "").trim() || null, catatan: (cat || "").trim() || null });
    }
  }
  // buang kemungkinan baris judul "nama" dll
  return out.filter((r) => r.nama.toLowerCase() !== "nama" && r.nama.toLowerCase() !== "nama punggung" && r.nama.toLowerCase() !== "nama patch");
}

export function NameImport({ orderId, canManage }: { orderId: string; canManage: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [tipe, setTipe] = useState<Tipe>("jersey");
  const [preview, setPreview] = useState<NameRow[] | null>(null);
  const [recapPreview, setRecapPreview] = useState<SizeRow[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  if (!canManage) return null;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setErr(null);
    setFileName(f.name);
    try {
      const buf = await f.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, blankrows: false, defval: "" }) as unknown[][];
      if (tipe === "rekap") {
        const recap = parseRecap(aoa);
        setPreview(null);
        if (!recap.length) { setErr("Rekap ukuran tidak terbaca. Pastikan ada blok seperti 'S M L XL' + barisnya jumlah, atau kolom 'Ukuran | Jumlah'."); setRecapPreview(null); }
        else setRecapPreview(recap);
      } else {
        setRecapPreview(null);
        const rows = parseSheet(aoa, tipe);
        if (!rows.length) {
          setErr("Tidak ada baris data terbaca. Cek lagi format file-nya, atau pakai template di bawah.");
          setPreview(null);
        } else {
          setPreview(rows);
        }
      }
    } catch {
      setErr("File gagal dibaca. Pastikan format .xlsx atau .csv.");
      setPreview(null);
    }
  }

  function save() {
    if (tipe === "rekap") {
      if (!recapPreview) return;
      start(async () => {
        const res = await saveSizeRecap(orderId, recapPreview);
        if ((res as any)?.error) setErr((res as any).error);
        else { setRecapPreview(null); setFileName(""); if (fileRef.current) fileRef.current.value = ""; router.refresh(); }
      });
      return;
    }
    if (!preview) return;
    start(async () => {
      const res = await importNameList(orderId, tipe, preview);
      if (res?.error) setErr(res.error);
      else {
        setPreview(null);
        setFileName("");
        if (fileRef.current) fileRef.current.value = "";
        router.refresh();
      }
    });
  }

  function template() {
    let aoa: any[][];
    if (tipe === "rekap") {
      aoa = [["Ukuran", "Jumlah"], ["S", 5], ["M", 10], ["L", 8], ["XL", 3], ["XXL", 2]];
    } else if (tipe === "jersey") {
      aoa = [["No", "Nama Punggung", "No Punggung", "Ukuran", "Catatan"], [1, "RIZKY", 10, "L", ""], [2, "BAGAS", 7, "XL", "lengan panjang"], [3, "SARI", 23, "M", ""]];
    } else {
      aoa = [["No", "Nama Patch", "Ukuran", "Catatan"], [1, "Budi Santoso", "L", ""], [2, "Andi", "XL", "bordir dada kiri"], [3, "Maya", "M", ""]];
    }
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, `template-ukuran-${tipe}.xlsx`);
  }

  // rekap ukuran dari preview, diurutkan kecil -> besar
  const rekapMap = new Map<string, number>();
  (preview ?? []).forEach((r) => {
    if (!r.size) return;
    const s = normalizeSize(r.size);
    rekapMap.set(s, (rekapMap.get(s) ?? 0) + 1);
  });
  const rekap = sortSizes(Array.from(rekapMap, ([size_label, n]) => ({ size_label, n })));
  const total = (preview ?? []).length;

  return (
    <div className="card p-5">
      <h3 className="mb-1 text-[14px] font-extrabold">Impor Rincian Ukuran dari Excel</h3>
      <p className="mb-3 text-[12px] text-ink-3">
        Upload file Excel/CSV daftar nama & ukuran. Sistem membaca otomatis, lalu ukuran dirapikan & dijumlah sendiri.
      </p>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-bold text-ink-2">Mode impor:</span>
        {(["jersey", "patch", "rekap"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTipe(t); setPreview(null); setRecapPreview(null); setErr(null); if (fileRef.current) fileRef.current.value = ""; }}
            className={
              "rounded-full px-3 py-1 text-[12px] font-bold transition " +
              (tipe === t ? "bg-teal text-[#06201c]" : "bg-[var(--field)] text-ink-2 hover:bg-[var(--elev)]")
            }
          >
            {t === "jersey" ? "Jersey (daftar nama)" : t === "patch" ? "Non-jersey (nama patch)" : "📊 Rekap ukuran saja"}
          </button>
        ))}
      </div>

      <div className="mb-2 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--subtle)] px-3 py-2 text-[11.5px] text-ink-2">
        {tipe === "rekap" ? (
          <>Masuk ke <b>Rekap Jumlah per Ukuran</b> saja (bukan daftar nama). Sistem membaca otomatis blok <b>S M L XL</b> + barisnya jumlah, atau kolom <b>Ukuran | Jumlah</b>, atau teks <b>S:5, M:10</b> — di mana pun di dalam Excel.</>
        ) : (
          <>Format kolom {tipe === "jersey" ? "Jersey" : "Non-jersey"}: <b>{tipe === "jersey" ? "No · Nama Punggung · No Punggung · Ukuran · Catatan" : "No · Nama Patch · Ukuran · Catatan"}</b></>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          onChange={onFile}
          className="block w-full max-w-[320px] cursor-pointer text-[12px] text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-[12px] file:font-bold file:text-white hover:file:bg-navy-2"
        />
        <button type="button" onClick={template} className="btn !py-1.5 text-[12px]">
          ⬇ Download template {tipe}
        </button>
      </div>

      {err && <div className="mt-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}

      {recapPreview && (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px]">
            <span className="text-ink-3">Rekap terbaca dari <b className="text-ink-2">{fileName}</b>:</span>
            {sortSizes(recapPreview).map((r) => (
              <span key={r.size_label} className="rounded-md bg-[var(--field)] px-2.5 py-1 font-bold">{r.size_label}: {r.qty}</span>
            ))}
            <span className="rounded-md bg-teal/15 px-2.5 py-1 font-extrabold text-teal-2">Total: {totalQty(recapPreview)}</span>
          </div>
          <p className="mb-2 text-[11.5px] text-ink-3">Masuk ke <b>Rekap Jumlah per Ukuran</b> — tidak membuat baris di daftar nama.</p>
          <div className="flex items-center justify-end gap-2">
            <button type="button" className="btn !py-1.5 text-[12.5px]" onClick={() => { setRecapPreview(null); setFileName(""); if (fileRef.current) fileRef.current.value = ""; }}>Batal</button>
            <button type="button" disabled={pending} onClick={save} className="btn btn-teal !py-1.5 text-[12.5px] disabled:opacity-60">{pending ? "Menyimpan…" : `Simpan rekap (${totalQty(recapPreview)} pcs)`}</button>
          </div>
        </div>
      )}

      {preview && (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap items-center gap-2 text-[12px]">
            <span className="text-ink-3">Pratinjau dari <b className="text-ink-2">{fileName}</b>:</span>
            {rekap.map((r) => (
              <span key={r.size_label} className="rounded-md bg-[var(--field)] px-2.5 py-1 font-bold">{r.size_label}: {r.n}</span>
            ))}
            <span className="rounded-md bg-teal/15 px-2.5 py-1 font-extrabold text-teal-2">Total: {total}</span>
          </div>
          <div className="max-h-[240px] overflow-auto rounded-lg border border-[var(--border)]">
            <table className="w-full text-[12px]">
              <thead className="sticky top-0 bg-[var(--elev)]">
                <tr className="text-left text-[10.5px] uppercase text-ink-3">
                  <th className="px-2 py-1.5">No</th>
                  <th className="px-2 py-1.5">{tipe === "jersey" ? "Nama Punggung" : "Nama Patch"}</th>
                  {tipe === "jersey" && <th className="px-2 py-1.5">No Pgg</th>}
                  <th className="px-2 py-1.5">Ukuran</th>
                  <th className="px-2 py-1.5">Catatan</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((r, i) => (
                  <tr key={i} className="border-t border-[var(--border)]">
                    <td className="px-2 py-1.5 text-ink-3">{r.no ?? i + 1}</td>
                    <td className="px-2 py-1.5 font-semibold">{r.nama}</td>
                    {tipe === "jersey" && <td className="px-2 py-1.5">{r.no_punggung ?? "-"}</td>}
                    <td className="px-2 py-1.5 font-bold">{r.size ? normalizeSize(r.size) : "-"}</td>
                    <td className="px-2 py-1.5 text-ink-3">{r.catatan ?? ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button type="button" className="btn !py-1.5 text-[12.5px]" onClick={() => { setPreview(null); setFileName(""); if (fileRef.current) fileRef.current.value = ""; }}>
              Batal
            </button>
            <button type="button" disabled={pending} onClick={save} className="btn btn-teal !py-1.5 text-[12.5px] disabled:opacity-60">
              {pending ? "Menyimpan…" : `Simpan ${total} baris`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
