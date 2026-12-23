"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { setProductImage } from "@/app/(app)/products/actions";

const BUCKET = "catalog";
const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const catalogUrl = (path: string | null) => (path ? `${base}/storage/v1/object/public/${BUCKET}/${path}` : null);

function safeName(n: string) { return n.replace(/[^\w.\-]+/g, "_").slice(-40); }

export function ProductPhoto({ productId, path }: { productId: string; path: string | null }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const url = catalogUrl(path);

  async function upload(file: File) {
    setBusy(true);
    try {
      const supabase = createClient();
      const p = `products/${productId}-${Date.now()}-${safeName(file.name)}`;
      const { error } = await supabase.storage.from(BUCKET).upload(p, file, { cacheControl: "3600", upsert: true, contentType: file.type || "image/jpeg" });
      if (!error) { await setProductImage(productId, p); router.refresh(); }
    } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  }
  async function hapus() {
    setBusy(true); await setProductImage(productId, null); setBusy(false); router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--subtle)]">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" className="h-full w-full object-cover" />
        ) : <div className="flex h-full w-full items-center justify-center text-[14px] text-ink-3">🖼️</div>}
      </div>
      <div className="flex flex-col gap-0.5">
        <button onClick={() => fileRef.current?.click()} disabled={busy} className="text-[11.5px] font-bold text-teal-2 hover:underline disabled:opacity-60">{busy ? "…" : url ? "Ganti" : "Upload"}</button>
        {url && <button onClick={hapus} disabled={busy} className="text-[11px] text-ink-3 hover:text-[#a5292f] hover:underline">Hapus</button>}
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
    </div>
  );
}
