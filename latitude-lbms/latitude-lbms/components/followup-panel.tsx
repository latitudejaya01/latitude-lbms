"use client";

import { useState, useTransition } from "react";
import { normalizePhone } from "@/lib/phone";
import { followUpTemplates } from "@/lib/wa-followup";
import { markFollowUp } from "@/app/(app)/follow-up/followup-actions";

export type FollowUpCustomer = {
  id: string;
  nama_pic: string | null;
  instansi: string | null;
  whatsapp: string | null;
  produk_minat: string | null;
  status: string | null;
  last_follow_up: string | null;
  next_follow_up: string | null;
  follow_up_note: string | null;
};

const STATUS: Record<string, { label: string; cls: string }> = {
  lead: { label: "Lead baru", cls: "bg-[#eef2ff] text-[#3b4fb0]" },
  follow_up: { label: "Di-follow-up", cls: "bg-[#fff4e5] text-[#9a6412]" },
  deal: { label: "Deal", cls: "bg-[#e5f5ec] text-[#167a42]" },
  lost: { label: "Batal", cls: "bg-[#f1f3f6] text-[#70798a]" },
};

const fmt = (s: string | null) => {
  if (!s) return null;
  try { return new Date(s).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }); }
  catch { return s; }
};
const plusDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

export function FollowUpPanel({ c, company }: { c: FollowUpCustomer; company: string }) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState(c.status || "follow_up");
  const [nextDate, setNextDate] = useState(c.next_follow_up || plusDays(7));
  const [note, setNote] = useState(c.follow_up_note || "");
  const [pending, start] = useTransition();
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const phone = normalizePhone(c.whatsapp);
  const templates = followUpTemplates({ namaPic: c.nama_pic, instansi: c.instansi, company, produkMinat: c.produk_minat });
  const st = STATUS[c.status || ""] || STATUS.lead;
  const last = fmt(c.last_follow_up);
  const next = c.next_follow_up;
  const overdue = next ? next <= new Date().toISOString().slice(0, 10) : false;

  function save() {
    setErr(null); setSaved(false);
    start(async () => {
      const r = await markFollowUp(c.id, { status, nextDate, note });
      if (!r.ok) { setErr(r.error || "Gagal menyimpan."); return; }
      setSaved(true); setOpen(false);
    });
  }

  return (
    <div className="rounded-xl border border-[var(--line)] bg-white p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="truncate text-[14px] font-bold text-[var(--navy)]">{c.nama_pic || "(tanpa nama)"}</span>
            <span className={"flex-none rounded-full px-2 py-0.5 text-[10px] font-bold " + st.cls}>{st.label}</span>
          </div>
          {c.instansi && <div className="truncate text-[12px] text-[var(--muted)]">{c.instansi}</div>}
          <div className="mt-0.5 text-[11px] text-[var(--muted)]">
            {last ? `Terakhir dihubungi: ${last}` : "Belum pernah dihubungi"}
            {next && <> · <span className={overdue ? "font-bold text-[#c0392b]" : ""}>Jadwal: {fmt(next)}{overdue ? " (jatuh tempo)" : ""}</span></>}
          </div>
          {c.follow_up_note && <div className="mt-1 rounded-md bg-[var(--soft)] px-2 py-1 text-[11.5px] text-[#4a5568]">📝 {c.follow_up_note}</div>}
          {saved && <div className="mt-1 text-[11px] font-semibold text-[#167a42]">✓ Follow-up tercatat.</div>}
        </div>
      </div>

      {/* Template chat 1-ketuk */}
      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {phone ? (
          templates.map((t) => (
            <a
              key={t.key}
              href={`https://wa.me/${phone}?text=${encodeURIComponent(t.text)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#cdeee8] bg-[#e7f7f4] px-2.5 py-1 text-[11.5px] font-semibold text-[#1f7a6d] hover:bg-[#d6f0ea]"
              title="Buka WhatsApp dengan pesan ini"
            >
              {t.label}
            </a>
          ))
        ) : (
          <span className="text-[11.5px] text-[var(--muted)]">Nomor WA belum diisi — lengkapi di data customer.</span>
        )}
      </div>

      {/* Catat hasil */}
      <div className="mt-2.5">
        <button type="button" onClick={() => setOpen((v) => !v)} className="text-[12px] font-semibold text-[var(--teal-2)]">
          {open ? "− Tutup" : "✎ Catat hasil & jadwal follow-up"}
        </button>
        {open && (
          <div className="mt-2 grid gap-2 rounded-lg bg-[var(--soft)] p-2.5 sm:grid-cols-2">
            <label className="text-[11px] font-bold text-[#4a5568]">
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="mt-1 w-full rounded-md border border-[#d7dce3] bg-white px-2 py-1.5 text-[12.5px]">
                <option value="lead">Lead baru</option>
                <option value="follow_up">Sedang di-follow-up</option>
                <option value="deal">Deal / jadi order</option>
                <option value="lost">Batal</option>
              </select>
            </label>
            <label className="text-[11px] font-bold text-[#4a5568]">
              Follow-up berikutnya
              <input type="date" value={nextDate} onChange={(e) => setNextDate(e.target.value)} className="mt-1 w-full rounded-md border border-[#d7dce3] bg-white px-2 py-1.5 text-[12.5px]" />
            </label>
            <label className="text-[11px] font-bold text-[#4a5568] sm:col-span-2">
              Catatan hasil
              <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="mt-1 w-full rounded-md border border-[#d7dce3] bg-white px-2 py-1.5 text-[12.5px]" placeholder="Mis. minta dikirim katalog, nego harga, mau konfirmasi minggu depan…" />
            </label>
            {err && <div className="text-[11.5px] font-semibold text-[#c0392b] sm:col-span-2">{err}</div>}
            <div className="sm:col-span-2">
              <button type="button" onClick={save} disabled={pending} className="btn btn-teal text-[12.5px]">
                {pending ? "Menyimpan…" : "✓ Tandai sudah follow-up"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
