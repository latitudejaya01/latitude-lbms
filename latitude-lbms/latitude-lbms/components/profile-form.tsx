"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { updateMyName } from "@/app/(app)/profile/actions";

export function ProfileForm({ fullName, email }: { fullName: string; email: string }) {
  const router = useRouter();
  const [name, setName] = useState(fullName);
  const [nameMsg, setNameMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwBusy, setPwBusy] = useState(false);

  function saveName(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNameMsg(null);
    const fd = new FormData();
    fd.set("full_name", name);
    start(async () => {
      const res = await updateMyName(fd);
      if (res?.error) setNameMsg("❌ " + res.error);
      else { setNameMsg("✓ Nama tersimpan"); router.refresh(); }
    });
  }

  async function savePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPwMsg(null);
    if (pw1.length < 6) { setPwMsg("❌ Password minimal 6 karakter."); return; }
    if (pw1 !== pw2) { setPwMsg("❌ Konfirmasi password tidak sama."); return; }
    setPwBusy(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: pw1 });
    setPwBusy(false);
    if (error) setPwMsg("❌ " + error.message);
    else { setPwMsg("✓ Password berhasil diganti"); setPw1(""); setPw2(""); }
  }

  return (
    <div className="flex flex-col gap-5">
      <form onSubmit={saveName} className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Data Profil</h3>
        <div className="mb-3 flex flex-col gap-1.5">
          <label className="label">Email</label>
          <input value={email} disabled className="input opacity-70" />
          <span className="text-[11px] text-ink-3">Email tidak bisa diubah dari sini.</span>
        </div>
        <div className="mb-3 flex flex-col gap-1.5">
          <label className="label">Nama Lengkap</label>
          <input value={name} onChange={(e) => setName(e.target.value)} className="input" autoComplete="off" />
        </div>
        {nameMsg && <p className="mb-2 text-[12.5px] font-semibold">{nameMsg}</p>}
        <button type="submit" disabled={pending} className="btn btn-teal disabled:opacity-60">{pending ? "Menyimpan…" : "Simpan Nama"}</button>
      </form>

      <form onSubmit={savePassword} className="card p-5">
        <h3 className="mb-3 text-[14px] font-extrabold">Ganti Password</h3>
        <div className="mb-3 flex flex-col gap-1.5">
          <label className="label">Password Baru</label>
          <input type="password" value={pw1} onChange={(e) => setPw1(e.target.value)} className="input" placeholder="min. 6 karakter" autoComplete="new-password" />
        </div>
        <div className="mb-3 flex flex-col gap-1.5">
          <label className="label">Ulangi Password Baru</label>
          <input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} className="input" autoComplete="new-password" />
        </div>
        {pwMsg && <p className="mb-2 text-[12.5px] font-semibold">{pwMsg}</p>}
        <button type="submit" disabled={pwBusy} className="btn btn-teal disabled:opacity-60">{pwBusy ? "Menyimpan…" : "Ganti Password"}</button>
      </form>
    </div>
  );
}
