"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addOrderNote, setNoteStatus, deleteOrderNote } from "@/app/(app)/orders/notes-actions";
import { tgl } from "@/lib/format";

export type OrderNote = {
  id: string;
  kind: string;
  body: string;
  tindakan: string | null;
  status: string;
  created_at: string;
};

const KIND = {
  catatan: { label: "Catatan", badge: "bg-[#e7f0fc] text-[#235aa8]", emoji: "📝" },
  produksi: { label: "Produksi", badge: "bg-[#e5f5ec] text-[#167a42]", emoji: "🧵" },
  komplain: { label: "Komplain", badge: "bg-[#fbe7e8] text-[#a5292f]", emoji: "⚠️" },
} as const;

function kindOf(k: string) {
  return (KIND as Record<string, { label: string; badge: string; emoji: string }>)[k] ?? KIND.catatan;
}

export function OrderNotes({
  orderId,
  notes,
  canManage,
}: {
  orderId: string;
  notes: OrderNote[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [kind, setKind] = useState("catatan");
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    fd.set("order_id", orderId);
    fd.set("kind", kind);
    setErr(null);
    start(async () => {
      const res = await addOrderNote(fd);
      if (res?.error) setErr(res.error);
      else {
        form.reset();
        setKind("catatan");
        router.refresh();
      }
    });
  }

  const openKomplain = notes.filter((n) => n.kind === "komplain" && n.status !== "selesai").length;

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Catatan Produksi & Komplain</h3>
        {openKomplain > 0 && (
          <span className="badge bg-[#fbe7e8] text-[#a5292f]">{openKomplain} komplain belum selesai</span>
        )}
      </div>

      {canManage && (
        <form onSubmit={onSubmit} className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--subtle)] p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">
            {(["catatan", "produksi", "komplain"] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={
                  "rounded-full px-3 py-1 text-[12px] font-bold transition " +
                  (kind === k ? kindOf(k).badge + " ring-1 ring-black/5" : "text-ink-3 hover:bg-[var(--elev)]")
                }
              >
                {kindOf(k).emoji} {kindOf(k).label}
              </button>
            ))}
          </div>
          <textarea
            name="body"
            required
            rows={2}
            placeholder={
              kind === "komplain"
                ? "Isi komplain, mis. “Sablon retak di 3 pcs ukuran L”"
                : kind === "produksi"
                ? "Catatan produksi, mis. “Mulai sablon nama punggung”"
                : "Catatan internal…"
            }
            className="input w-full !py-2"
          />
          {kind === "komplain" && (
            <input
              name="tindakan"
              placeholder="Tindakan / solusi (opsional), mis. “Reproduksi 3 pcs”"
              className="input mt-2 w-full !py-2"
            />
          )}
          {err && <p className="mt-2 text-[12px] font-semibold text-[#a5292f]">{err}</p>}
          <div className="mt-2 flex justify-end">
            <button type="submit" disabled={pending} className="btn btn-teal !py-1.5 text-[12.5px] disabled:opacity-60">
              {pending ? "Menyimpan…" : "+ Tambah catatan"}
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-2">
        {notes.map((n) => {
          const k = kindOf(n.kind);
          const done = n.status === "selesai";
          return (
            <div key={n.id} className="rounded-xl border border-[var(--border)] p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={"badge " + k.badge}>{k.emoji} {k.label}</span>
                  {n.kind === "komplain" && (
                    <span className={"badge " + (done ? "bg-[#e5f5ec] text-[#167a42]" : "bg-[#fbf1dc] text-[#8a5e13]")}>
                      {done ? "Selesai" : "Proses"}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-ink-3">{tgl(n.created_at)}</span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-[13px] text-ink">{n.body}</p>
              {n.tindakan && (
                <p className="mt-1 text-[12px] text-ink-2">
                  <b>Tindakan:</b> {n.tindakan}
                </p>
              )}
              {canManage && (
                <div className="mt-2 flex gap-3 text-[11.5px]">
                  {n.kind === "komplain" && (
                    <button
                      onClick={() => start(async () => { await setNoteStatus(n.id, orderId, done ? "proses" : "selesai"); router.refresh(); })}
                      className="font-bold text-teal-2 hover:underline"
                    >
                      {done ? "Tandai proses" : "Tandai selesai"}
                    </button>
                  )}
                  <button
                    onClick={() => { if (confirm("Hapus catatan ini?")) start(async () => { await deleteOrderNote(n.id, orderId); router.refresh(); }); }}
                    className="text-ink-3 hover:text-[#a5292f] hover:underline"
                  >
                    Hapus
                  </button>
                </div>
              )}
            </div>
          );
        })}
        {notes.length === 0 && (
          <p className="py-3 text-center text-[12.5px] text-ink-3">Belum ada catatan untuk order ini.</p>
        )}
      </div>
    </div>
  );
}
