"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { addOrderPhoto, deleteOrderPhoto } from "@/app/(app)/orders/photos-actions";
import { tgl } from "@/lib/format";

const BUCKET = "aftersales";

export type OrderPhoto = {
  id: string;
  path: string;
  caption: string | null;
  created_at: string;
  signedUrl: string | null;
};

function safeName(name: string) {
  return name.replace(/[^\w.\-]+/g, "_").slice(-60);
}

export function AfterSalesPhotos({
  orderId,
  photos,
  canManage,
}: {
  orderId: string;
  photos: OrderPhoto[];
  canManage: boolean;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [caption, setCaption] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (!files.length) return;
    setErr(null);
    setMsg(null);
    setBusy(true);
    const supabase = createClient();
    let ok = 0;
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        if (!f.type.startsWith("image/")) continue;
        setMsg(`Mengunggah ${i + 1}/${files.length}…`);
        // path unik; file disimpan UTUH (tanpa kompres) agar tetap HD
        const path = `${orderId}/${Date.now()}-${i}-${safeName(f.name)}`;
        const { error: upErr } = await supabase.storage
          .from(BUCKET)
          .upload(path, f, { cacheControl: "3600", upsert: false, contentType: f.type });
        if (upErr) {
          setErr(`Gagal upload "${f.name}": ${upErr.message}`);
          continue;
        }
        const res = await addOrderPhoto(orderId, path, caption);
        if (res?.error) setErr(res.error);
        else ok++;
      }
    } catch (e) {
      setErr("Terjadi kesalahan saat mengunggah.");
    } finally {
      setBusy(false);
      setMsg(null);
      setCaption("");
      if (fileRef.current) fileRef.current.value = "";
      if (ok > 0) router.refresh();
    }
  }

  function remove(p: OrderPhoto) {
    if (!confirm("Hapus foto ini? File aslinya juga akan terhapus.")) return;
    start(async () => {
      await deleteOrderPhoto(p.id, orderId, p.path);
      router.refresh();
    });
  }

  return (
    <div className="card p-5">
      <div className="mb-1 flex items-center justify-between">
        <h3 className="text-[14px] font-extrabold">After-Sales · Dokumentasi Foto</h3>
        <span className="text-[12px] text-ink-3">{photos.length} foto</span>
      </div>
      <p className="mb-3 text-[12px] text-ink-3">
        Foto hasil jadi / customer memakai produk. Disimpan resolusi penuh (HD) & bisa diunduh kapan saja.
      </p>

      {canManage && (
        <div className="mb-4 rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--subtle)] p-3">
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Keterangan (opsional), mis. “Serah terima 20 Des”"
            className="input mb-2 w-full !py-2 text-[13px]"
          />
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              disabled={busy}
              onChange={onFiles}
              className="block w-full max-w-[320px] cursor-pointer text-[12px] text-ink-2 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-[12px] file:font-bold file:text-white hover:file:bg-navy-2 disabled:opacity-60"
            />
            {busy && <span className="text-[12px] font-semibold text-teal-2">{msg ?? "Mengunggah…"}</span>}
          </div>
          <p className="mt-1.5 text-[11px] text-ink-3">Bisa pilih beberapa foto sekaligus. Jangan tutup halaman saat mengunggah.</p>
          {err && <div className="mt-2 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
        </div>
      )}

      {photos.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {photos.map((p) => {
            const dl = p.signedUrl ? p.signedUrl + (p.signedUrl.includes("?") ? "&" : "?") + "download=" : null;
            return (
              <div key={p.id} className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--elev)]">
                {p.signedUrl ? (
                  <a href={p.signedUrl} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.signedUrl} alt={p.caption ?? "Foto"} className="h-32 w-full object-cover" />
                  </a>
                ) : (
                  <div className="flex h-32 w-full items-center justify-center text-[11px] text-ink-3">Gambar tidak tersedia</div>
                )}
                <div className="p-2">
                  {p.caption && <div className="mb-1 truncate text-[11.5px] font-semibold" title={p.caption}>{p.caption}</div>}
                  <div className="mb-1.5 text-[10.5px] text-ink-3">{tgl(p.created_at)}</div>
                  <div className="flex items-center gap-2">
                    {dl && (
                      <a href={dl} className="text-[11.5px] font-bold text-teal-2 hover:underline">⬇ Download HD</a>
                    )}
                    {canManage && (
                      <button onClick={() => remove(p)} disabled={pending} className="text-[11.5px] text-ink-3 hover:text-[#a5292f] hover:underline">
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
        <p className="text-[12.5px] text-ink-3">Belum ada foto. {canManage && "Upload di atas untuk mulai mendokumentasikan."}</p>
      )}
    </div>
  );
}
