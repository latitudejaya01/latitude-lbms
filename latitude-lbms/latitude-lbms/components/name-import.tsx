"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { importNameList, type NameRow } from "@/app/(app)/orders/namelist-actions";
import { normalizeSize, sortSizes } from "@/lib/sizes";

type Tipe = "jersey" | "patch";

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
      const rows = parseSheet(aoa, tipe);
      if (!rows.length) {
        setErr("Tidak ada baris data terbaca. Cek lagi format file-nya, atau pakai template di bawah.");
        setPreview(null);
      } else {
        setPreview(rows);
      }
    } catch {
      setErr("File gagal dibaca. Pastikan format .xlsx atau .csv.");
      setPreview(null);
    }
  }

  function save() {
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
    const header =
      tipe === "jersey"
        ? [["No", "Nama Punggung", "No Punggung", "Ukuran", "Catatan"]]
        : [["No", "Nama Patch", "Ukuran", "Catatan"]];
    const sample =
      tipe === "jersey"
        ? [
            [1, "RIZKY", 10, "L", ""],
            [2, "BAGAS", 7, "XL", "lengan panjang"],
            [3, "SARI", 23, "M", ""],
          ]
        : [
            [1, "Budi Santoso", "L", ""],
            [2, "Andi", "XL", "bordir dada kiri"],
            [3, "Maya", "M", ""],
          ];
    const ws = XLSX.utils.aoa_to_sheet([...header, ...sample]);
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
        <span className="text-[12px] font-bold text-ink-2">Jenis order:</span>
        {(["jersey", "patch"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTipe(t); setPreview(null); setErr(null); if (fileRef.current) fileRef.current.value = ""; }}
            className={
              "rounded-full px-3 py-1 text-[12px] font-bold transition " +
              (tipe === t ? "bg-teal text-[#06201c]" : "bg-[var(--field)] text-ink-2 hover:bg-[var(--elev)]")
            }
          >
            {t === "jersey" ? "Jersey (pakai no punggung)" : "Non-jersey (nama patch)"}
          </button>
        ))}
      </div>

      <div className="mb-2 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--subtle)] px-3 py-2 text-[11.5px] text-ink-2">
        Format kolom {tipe === "jersey" ? "Jersey" : "Non-jersey"}:{" "}
        <b>{tipe === "jersey" ? "No · Nama Punggung · No Punggung · Ukuran · Catatan" : "No · Nama Patch · Ukuran · Catatan"}</b>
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
