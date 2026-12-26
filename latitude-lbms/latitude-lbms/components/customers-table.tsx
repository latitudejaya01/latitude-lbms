"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { WaButton } from "@/components/wa-button";
import { rpc } from "@/lib/format";

export type CustomerRow = {
  id: string;
  customer_code: string;
  nama_pic: string;
  instansi: string | null;
  kategori: string | null;
  marketing: string | null;
  whatsapp: string | null;
  instagram: string | null;
  produk_minat: string | null;
  potensi_value: number;
  status: string;
};

const STATUS_LABEL: Record<string, { t: string; c: string }> = {
  deal: { t: "Deal", c: "bg-[#e5f5ec] text-[#167a42]" },
  follow_up: { t: "Follow-up", c: "bg-[#fbf1dc] text-[#8a5e13]" },
  lead: { t: "Lead", c: "bg-[#e7f0fc] text-[#235aa8]" },
  lost: { t: "Lost", c: "bg-[#fbe7e8] text-[#a5292f]" },
};

export function CustomersTable({ rows }: { rows: CustomerRow[] }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [kat, setKat] = useState("");
  const kategoriList = Array.from(new Set(rows.map((r) => r.kategori).filter(Boolean))) as string[];

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((c) => {
      if (status && c.status !== status) return false;
      if (kat && c.kategori !== kat) return false;
      if (!needle) return true;
      return (
        (c.nama_pic || "").toLowerCase().includes(needle) ||
        (c.instansi || "").toLowerCase().includes(needle) ||
        (c.customer_code || "").toLowerCase().includes(needle) ||
        (c.marketing || "").toLowerCase().includes(needle) ||
        (c.whatsapp || "").toLowerCase().includes(needle)
      );
    });
  }, [rows, q, status, kat]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <i className="ti ti-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[15px] text-ink-3" aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, instansi, kode, atau no. WA…" className="input w-full !pl-9" />
        </div>
        {kategoriList.length > 0 && (
          <select value={kat} onChange={(e) => setKat(e.target.value)} className="input !w-auto">
            <option value="">Semua kategori</option>
            {kategoriList.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
        )}
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input !w-auto">
          <option value="">Semua status</option>
          <option value="deal">Deal</option>
          <option value="follow_up">Follow-up</option>
          <option value="lead">Lead</option>
          <option value="lost">Lost</option>
        </select>
        <span className="text-[12px] text-ink-3">{filtered.length} customer</span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
              <th className="px-[14px] py-3">Kode</th>
              <th className="px-[14px] py-3">Customer</th>
              <th className="px-[14px] py-3">Kategori</th>
              <th className="px-[14px] py-3">Marketing</th>
              <th className="px-[14px] py-3">Kontak</th>
              <th className="px-[14px] py-3">Produk</th>
              <th className="px-[14px] py-3 text-right">Potensi</th>
              <th className="px-[14px] py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c) => {
              const s = STATUS_LABEL[c.status] ?? { t: c.status, c: "bg-[#eef1f6] text-ink-2" };
              return (
                <tr key={c.id} className="border-t border-[var(--border)] hover:bg-teal/5">
                  <td className="px-[14px] py-3 font-bold">
                    <Link href={`/customers/${c.id}`} className="text-teal-2 hover:underline">{c.customer_code}</Link>
                  </td>
                  <td className="px-[14px] py-3">
                    <div className="font-bold">{c.nama_pic}</div>
                    <div className="text-[11.5px] text-ink-3">{c.instansi}</div>
                  </td>
                  <td className="px-[14px] py-3">
                    {c.kategori ? <span className="rounded-md bg-[#eef1f6] px-2 py-0.5 text-[11.5px] font-semibold text-ink-2">{c.kategori}</span> : <span className="text-ink-3">-</span>}
                  </td>
                  <td className="px-[14px] py-3 text-[12.5px]">{c.marketing ? <span className="font-semibold text-ink-2">{c.marketing}</span> : <span className="text-ink-3">-</span>}</td>
                  <td className="px-[14px] py-3">
                    <div className="flex items-center gap-2">
                      <span>{c.whatsapp || <span className="text-ink-3">-</span>}</span>
                      {c.whatsapp && <WaButton phone={c.whatsapp} text={`Halo ${c.nama_pic || "Kak"} 👋`} label="💬 WA" variant="teal" small />}
                    </div>
                    <div className="text-[11.5px] text-ink-3">{c.instagram}</div>
                  </td>
                  <td className="px-[14px] py-3">{c.produk_minat}</td>
                  <td className="px-[14px] py-3 text-right font-bold">{rpc(c.potensi_value)}</td>
                  <td className="px-[14px] py-3"><span className={"badge " + s.c}>{s.t}</span></td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8} className="px-[14px] py-10 text-center text-ink-3">
                  {rows.length === 0 ? "Belum ada customer. Klik “Tambah Customer”." : "Tidak ada customer yang cocok."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
