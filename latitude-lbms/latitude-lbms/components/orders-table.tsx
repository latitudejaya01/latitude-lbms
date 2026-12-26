"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { rp, tgl } from "@/lib/format";
import { PIPELINE, DELIVERED } from "@/lib/types";
import { OrderStatusSelect } from "./order-status-select";

const STATUS_LABEL: Record<string, string> = Object.fromEntries(PIPELINE.map((p) => [p.key, p.label]));

export type OrderRow = {
  id: string;
  work_order_no: string;
  status: string;
  total: number;
  paid: number;
  deadline: string | null;
  nama: string;
  instansi: string;
  catatan: string;
  marketing?: string | null;
  waLink?: string | null;
};

function bayarStatus(total: number, paid: number): { key: string; label: string; cls: string } {
  if (paid >= total && total > 0) return { key: "lunas", label: "Lunas", cls: "bg-[#e5f5ec] text-[#167a42]" };
  if (paid > 0) return { key: "dp", label: "DP", cls: "bg-[#fbf1dc] text-[#8a5e13]" };
  return { key: "belum", label: "Belum Bayar", cls: "bg-[#fbe7e8] text-[#a5292f]" };
}

function DeadlineBadge({ deadline, status }: { deadline: string | null; status: string }) {
  if (!deadline) return <span className="text-ink-3">-</span>;
  if (DELIVERED.includes(status)) return <span className="text-ink-2">{tgl(deadline)}</span>;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((new Date(deadline).getTime() - today.getTime()) / 86400000);
  const late = days < 0;
  const soon = days >= 0 && days <= 3;
  if (!late && !soon) return <span className="text-ink-2">{tgl(deadline)}</span>;
  const cls = late ? "bg-[#fbe7e8] text-[#a5292f]" : "bg-[#fbf1dc] text-[#8a5e13]";
  const ket = late ? `telat ${Math.abs(days)}h` : days === 0 ? "hari ini" : `${days}h lagi`;
  return (
    <span>
      {tgl(deadline)} <span className={"badge ml-1 " + cls}>{ket}</span>
    </span>
  );
}

export function OrdersTable({ rows, showTotal = true, showWa = false, canEditStatus = false }: { rows: OrderRow[]; showTotal?: boolean; showWa?: boolean; canEditStatus?: boolean }) {
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [bayar, setBayar] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((o) => {
      if (status && o.status !== status) return false;
      if (bayar && bayarStatus(o.total, o.paid).key !== bayar) return false;
      if (!needle) return true;
      return (
        o.work_order_no.toLowerCase().includes(needle) ||
        (o.nama + " " + o.instansi + " " + o.catatan + " " + (o.marketing ?? "")).toLowerCase().includes(needle)
      );
    });
  }, [rows, q, status, bayar]);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <i className="ti ti-search pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[15px] text-ink-3" aria-hidden="true" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari No. WO atau nama pelanggan…"
            className="input w-full !pl-9"
          />
        </div>
        <select value={bayar} onChange={(e) => setBayar(e.target.value)} className="input !w-auto">
          <option value="">Semua bayar</option>
          <option value="lunas">Lunas</option>
          <option value="dp">DP</option>
          <option value="belum">Belum Bayar</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input !w-auto">
          <option value="">Semua status</option>
          {PIPELINE.map((p) => (
            <option key={p.key} value={p.key}>{p.label}</option>
          ))}
        </select>
        <span className="text-[12px] text-ink-3">{filtered.length} order</span>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-left text-[11.5px] uppercase tracking-wide text-ink-3">
              <th className="px-[14px] py-3">Work Order</th>
              <th className="px-[14px] py-3">Pelanggan</th>
              <th className="px-[14px] py-3">Marketing</th>
              <th className="px-[14px] py-3">Catatan</th>
              <th className="px-[14px] py-3">Status</th>
              <th className="px-[14px] py-3">Bayar</th>
              {showTotal && <th className="px-[14px] py-3 text-right">Total</th>}
              <th className="px-[14px] py-3">Deadline</th>
              {showWa && <th className="px-[14px] py-3 text-center">Kirim WA</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((o) => {
              const bs = bayarStatus(o.total, o.paid);
              return (
              <tr key={o.id} className="border-t border-[var(--border)] hover:bg-teal/5">
                <td className="px-[14px] py-3 font-bold">
                  <Link href={`/orders/${o.id}`} className="text-teal-2 hover:underline">{o.work_order_no}</Link>
                </td>
                <td className="px-[14px] py-3">
                  <div className="font-semibold">{o.nama || "-"}</div>
                  {o.instansi && <div className="text-[11.5px] text-ink-3">{o.instansi}</div>}
                </td>
                <td className="px-[14px] py-3 text-[12px]">{o.marketing ? <span className="font-semibold text-ink-2">{o.marketing}</span> : <span className="text-ink-3">-</span>}</td>
                <td className="px-[14px] py-3 text-[12px] text-ink-2">
                  {o.catatan ? <span className="line-clamp-2 max-w-[260px] whitespace-pre-line" title={o.catatan}>{o.catatan}</span> : <span className="text-ink-3">-</span>}
                </td>
                <td className="px-[14px] py-3">{canEditStatus ? <OrderStatusSelect orderId={o.id} status={o.status} /> : (STATUS_LABEL[o.status] ?? o.status)}</td>
                <td className="px-[14px] py-3"><span className={"badge " + bs.cls}>{bs.label}</span></td>
                {showTotal && <td className="px-[14px] py-3 text-right font-bold">{rp(o.total)}</td>}
                <td className="px-[14px] py-3 text-[12px]"><DeadlineBadge deadline={o.deadline} status={o.status} /></td>
                {showWa && (
                  <td className="px-[14px] py-3 text-center">
                    {o.waLink ? (
                      <a
                        href={o.waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="btn btn-teal !px-2.5 !py-1 text-[11px]"
                        title="Kirim link status & approval desain ke WA customer"
                      >
                        📲 WA
                      </a>
                    ) : (
                      <span className="text-[11px] text-ink-3" title="Nomor WA customer belum diisi">—</span>
                    )}
                  </td>
                )}
              </tr>
            );})}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={7 + (showTotal ? 1 : 0) + (showWa ? 1 : 0)} className="px-[14px] py-10 text-center text-ink-3">
                  {rows.length === 0 ? "Belum ada order. Klik “Order Baru”." : "Tidak ada order yang cocok dengan pencarian."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
