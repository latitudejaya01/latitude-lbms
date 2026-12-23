"use client";

import { useState } from "react";

const rp = (n: number) => "Rp " + Math.round(n || 0).toLocaleString("id-ID");

export function HppCalculator() {
  const [qty, setQty] = useState("");
  const [bahan, setBahan] = useState("");
  const [jahit, setJahit] = useState("");
  const [sablon, setSablon] = useState("");
  const [aksesoris, setAksesoris] = useState("");
  const [overhead, setOverhead] = useState("");
  const [margin, setMargin] = useState("30");
  const [hargaManual, setHargaManual] = useState("");

  const n = (v: string) => Number(v) || 0;
  const q = Math.max(1, n(qty) || 1);
  const modalPcs = n(bahan) + n(jahit) + n(sablon) + n(aksesoris) + n(overhead);
  const totalModal = modalPcs * q;

  const hargaFromMargin = Math.round(modalPcs * (1 + n(margin) / 100));
  const hargaJualPcs = n(hargaManual) > 0 ? n(hargaManual) : hargaFromMargin;
  const totalJual = hargaJualPcs * q;
  const labaPcs = hargaJualPcs - modalPcs;
  const totalLaba = labaPcs * q;
  const marginReal = modalPcs > 0 ? (labaPcs / modalPcs) * 100 : 0;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Komponen Modal (per pcs)</h3>
        <div className="grid grid-cols-2 gap-3">
          <Row label="Jumlah pesanan" value={qty} set={setQty} hint="pcs" />
          <Row label="Bahan / kain" value={bahan} set={setBahan} hint="/pcs" />
          <Row label="Ongkos jahit" value={jahit} set={setJahit} hint="/pcs" />
          <Row label="Sablon / bordir" value={sablon} set={setSablon} hint="/pcs" />
          <Row label="Aksesoris" value={aksesoris} set={setAksesoris} hint="rib, kancing…" />
          <Row label="Overhead" value={overhead} set={setOverhead} hint="packing, listrik…" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Row label="Margin target" value={margin} set={setMargin} hint="%" />
          <Row label="Harga jual manual" value={hargaManual} set={setHargaManual} hint="opsional" />
        </div>
        <p className="mt-2 text-[11px] text-ink-3">Isi margin untuk dapat saran harga, atau isi "harga jual manual" untuk cek margin yang didapat.</p>
      </div>

      <div className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Hasil</h3>
        <div className="space-y-2.5">
          <Line label="Modal per pcs" value={rp(modalPcs)} />
          <Line label="Total modal" value={rp(totalModal)} sub={`${q} pcs`} />
          <div className="my-2 border-t border-[var(--border)]" />
          <Line label="Harga jual per pcs" value={rp(hargaJualPcs)} big tone="#1b8f80" />
          <Line label="Total penjualan" value={rp(totalJual)} />
          <div className="my-2 border-t border-[var(--border)]" />
          <Line label="Laba per pcs" value={rp(labaPcs)} tone={labaPcs < 0 ? "#cf3b43" : "#167a42"} />
          <Line label="Total laba" value={rp(totalLaba)} big tone={totalLaba < 0 ? "#cf3b43" : "#167a42"} />
          <Line label="Margin aktual" value={marginReal.toFixed(1) + "%"} tone={marginReal < 0 ? "#cf3b43" : "#4a5568"} />
        </div>
        {labaPcs < 0 && <div className="mt-3 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">Harga jual di bawah modal — kamu rugi. Naikkan harga/margin.</div>}
      </div>
    </div>
  );
}

function Row({ label, value, set, hint }: { label: string; value: string; set: (v: string) => void; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[12.5px] font-bold text-ink-2">{label} {hint && <span className="font-normal text-ink-3">({hint})</span>}</label>
      <input value={value} onChange={(e) => set(e.target.value)} inputMode="numeric" placeholder="0" className="input !py-2 text-[14px]" />
    </div>
  );
}

function Line({ label, value, sub, big, tone }: { label: string; value: string; sub?: string; big?: boolean; tone?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[13px] text-ink-2">{label}{sub && <span className="ml-1 text-[11px] text-ink-3">· {sub}</span>}</span>
      <span className={(big ? "text-[18px]" : "text-[14px]") + " font-extrabold"} style={{ color: tone }}>{value}</span>
    </div>
  );
}
