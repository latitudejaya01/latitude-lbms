"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { deleteOrderDesign, addOrderDesign, updateDesignNote } from "@/app/(app)/orders/designs-actions";
import { tgl } from "@/lib/format";

const BUCKET = "designs";
const ACCEPT = "image/*,.pdf,.ai,.cdr,.eps,.svg,.psd,.zip,.rar";
function safeName(name: string) {
  return name.replace(/[^\w.\-]+/g, "_").slice(-60);
}

export type OrderDesign = {
  id: string;
  path: string;
  filename: string | null;
  note: string | null;
  created_at: string;
  signedUrl: string | null;
};

function DesignNote({ d, orderId }: { d: OrderDesign; orderId: string }) {
  const router = useRouter();
  const [val, setVal] = useState(d.note ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const dirty = val.trim() !== (d.note ?? "").trim();
  async function save() {
    setSaving(true); setSaved(false);
    const res = await updateDesignNote(d.id, orderId, val);
    setSaving(false);
    if (!(res as any)?.error) { setSaved(true); router.refresh(); setTimeout(() => setSaved(false), 1500); }
  }
  return (
    <div className="mt-1">
      <textarea
        value={val}
        onChange={(e) => setVal(e.target.value)}
        rows={2}
        placeholder="Keterangan (mis. Jersey merah – lengan hitam)…"
        className="w-full rounded-md border border-[var(--border)] bg-[var(--field)] px-2 py-1 text-[11px] outline-none focus:border-[#2bb6a3]"
      />
      {dirty && <button onClick={save} disabled={saving} className="mt-1 rounded bg-[#2bb6a3] px-2 py-0.5 text-[10.5px] font-bold text-[#06201c] disabled:opacity-60">{saving ? "…" : "Simpan catatan"}</button>}
      {saved && <span className="ml-1 text-[10.5px] font-semibold text-[#167a42]">✓ tersimpan</span>}
    </div>
  );
}

function isImage(name: string | null) {
  return !!name && /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(name);
}
function ext(name: string | null) {
  const m = (name ?? "").match(/\.([a-z0-9]+)$/i);
  return m ? m[1].toUpperCase() : "FILE";
}

export function CustomerDesigns({
  orderId,
  designs,
  canManage,
}: {
  orderId: string;
  designs: OrderDesign[];
  canManage: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  function remove(d: OrderDesign) {
    if (!confirm("Hapus file mentahan ini? File aslinya juga akan terhapus.")) return;
    start(async () => {
      await deleteOrderDesign(d.id, orderId, d.path);
      router.refresh();
    });
  }

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setErr(null); setBusy(true);
    const supabase = createClient();
    let ok = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setMsg(`Mengunggah ${i + 1}/${files.length}…`);
        const path = `${orderId}/${Date.now()}-${i}-${safeName(f.name)}`;
        const { error: upErr } = await supabase.storage
          .from(BUCKET)
          .upload(path, f, { cacheControl: "3600", upsert: false, contentType: f.type || "application/octet-stream" });
        if (upErr) { setErr(`Gagal upload "${f.name}": ${upErr.message}`); continue; }
        const res = await addOrderDesign(orderId, path, f.name);
        if (res?.error) setErr(res.error); else ok++;
      }
    } finally {
      setBusy(false); setMsg(null);
      if (fileRef.current) fileRef.current.value = "";
      if (ok > 0) router.refresh();
    }
  }

  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">Foto Desain &amp; Mockup (multi + keterangan)</h3>
        <span className="text-[12px] text-ink-3">{designs.length} file</span>
      </div>
      <p className="mb-3 text-[12px] text-ink-3">
        Upload beberapa foto desain/mockup (mis. jersey 2 varian warna) &amp; file mentahan dari customer. Tiap foto bisa diberi <b>keterangan sendiri</b> — tampil di Work Order (Desain Mockup Final), halaman approval, &amp; Lembar Spesifikasi.
      </p>

      {canManage && (
        <div className="mb-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--subtle)] p-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              multiple
              disabled={busy}
              onChange={onFiles}
              className="block w-full max-w-[340px] cursor-pointer text-[12px] text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-[12px] file:font-bold file:text-white hover:file:bg-navy-2 disabled:opacity-60"
            />
            {busy && <span className="text-[12px] font-semibold text-teal-2">{msg ?? "Mengunggah…"}</span>}
          </div>
          <p className="mt-1.5 text-[11px] text-ink-3">Upload mentahan atas nama admin (JPG, PNG, PDF, AI, CDR, EPS, SVG, PSD, ZIP, RAR). Jangan tutup halaman saat mengunggah.</p>
          {err && <div className="mt-2 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
        </div>
      )}

      {designs.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {designs.map((d) => {
            const dl = d.signedUrl ? d.signedUrl + (d.signedUrl.includes("?") ? "&" : "?") + "download=" : null;
            return (
              <div key={d.id} className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--elev)]">
                {d.signedUrl && isImage(d.filename) ? (
                  <a href={d.signedUrl} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={d.signedUrl} alt={d.filename ?? "Mentahan"} className="h-32 w-full object-cover" />
                  </a>
                ) : (
                  <div className="flex h-32 w-full flex-col items-center justify-center gap-1 bg-[var(--subtle)]">
                    <span className="text-[22px]">📎</span>
                    <span className="rounded bg-navy px-2 py-0.5 text-[10px] font-extrabold text-white">{ext(d.filename)}</span>
                  </div>
                )}
                <div className="p-2">
                  <div className="mb-1 truncate text-[11.5px] font-semibold" title={d.filename ?? ""}>{d.filename ?? "file"}</div>
                  <div className="mb-1 text-[10.5px] text-ink-3">{tgl(d.created_at)}</div>
                  {canManage ? (
                    <DesignNote d={d} orderId={orderId} />
                  ) : (
                    d.note && <div className="mb-1.5 whitespace-pre-wrap rounded-md bg-[var(--subtle)] px-2 py-1 text-[11px] text-ink-2">📝 {d.note}</div>
                  )}
                  <div className="mt-1.5 flex items-center gap-2">
                    {dl && <a href={dl} className="text-[11.5px] font-bold text-teal-2 hover:underline">⬇ Download</a>}
                    {d.signedUrl && !dl && <span className="text-[11px] text-ink-3">—</span>}
                    {canManage && (
                      <button onClick={() => remove(d)} disabled={pending} className="text-[11.5px] text-ink-3 hover:text-[#a5292f] hover:underline">
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="text-[12.5px] text-ink-3">Belum ada file mentahan dari customer.</p>
      )}
    </div>
  );
}
