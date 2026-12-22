"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addPost, updatePostStatus } from "@/app/(app)/social/actions";

export function AddPost() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setErr(null);
    start(async () => {
      const res = await addPost(fd);
      if (res?.error) setErr(res.error);
      else { setOpen(false); router.refresh(); }
    });
  }
  return (
    <>
      <button className="btn btn-teal" onClick={() => setOpen(true)}>+ Buat Konten</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/50 p-10" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <form onSubmit={onSubmit} className="w-full max-w-[520px] rounded-2xl bg-[var(--elev)] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
              <h3 className="text-[16px] font-extrabold">Buat Konten</h3>
              <button type="button" onClick={() => setOpen(false)} className="text-ink-3">✕</button>
            </div>
            <div className="grid grid-cols-2 gap-3.5 p-5">
              <div className="flex flex-col gap-1.5">
                <label className="label">Platform</label>
                <select name="platform" className="input">
                  <option value="instagram">Instagram</option>
                  <option value="tiktok">TikTok</option>
                  <option value="facebook">Facebook</option>
                  <option value="lainnya">Lainnya</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Tanggal Posting</label>
                <input name="scheduled_at" type="date" className="input" />
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Judul / Ide</label>
                <input name="title" required className="input" placeholder="Behind the scene produksi" />
              </div>
              <div className="col-span-2 flex flex-col gap-1.5">
                <label className="label">Draft Caption</label>
                <textarea name="caption" rows={3} className="input" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="label">Status</label>
                <select name="status" className="input">
                  <option value="draft">Draft</option>
                  <option value="review">Review</option>
                  <option value="terjadwal">Terjadwal</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>
            {err && <div className="mx-5 rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>}
            <div className="flex justify-end gap-2.5 border-t border-[var(--border)] px-5 py-4">
              <button type="button" className="btn" onClick={() => setOpen(false)}>Batal</button>
              <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "…" : "Simpan"}</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

export function PostStatus({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      className="input !w-32 !py-1"
      onChange={(e) => start(async () => { await updatePostStatus(id, e.target.value); router.refresh(); })}
    >
      <option value="draft">Draft</option>
      <option value="review">Review</option>
      <option value="terjadwal">Terjadwal</option>
      <option value="published">Published</option>
    </select>
  );
}
