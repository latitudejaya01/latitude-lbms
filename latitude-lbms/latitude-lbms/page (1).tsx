"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [kode, setKode] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    if (password.length < 6) {
      setErr("Password minimal 6 karakter.");
      return;
    }
    setLoading(true);
    const supabase = createClient();

    // 1) Validasi kode undangan tanpa membocorkan kodenya
    const { data: valid, error: codeErr } = await supabase.rpc("check_signup_code", { code: kode.trim() });
    if (codeErr) {
      setLoading(false);
      setErr("Tidak bisa memvalidasi kode. Coba lagi.");
      return;
    }
    if (!valid) {
      setLoading(false);
      setErr("Kode undangan salah. Minta kode ke pemilik akun (Owner).");
      return;
    }

    // 2) Daftar akun — peran otomatis 'sales'
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: nama } },
    });
    setLoading(false);
    if (error) {
      setErr(error.message);
      return;
    }
    if (data.session) {
      router.push("/dashboard");
      router.refresh();
    } else {
      // Konfirmasi email aktif — arahkan ke login
      setOk(true);
    }
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center p-5"
      style={{ background: "radial-gradient(1200px 700px at 80% -10%, #1b2d4d 0%, #0e1726 45%, #0b111c 100%)" }}
    >
      <div className="w-full max-w-[420px] rounded-[20px] bg-[var(--elev)] p-9 shadow-2xl">
        <div className="mb-1 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/latitude-logo.png" alt="Latitude" className="h-10 w-auto" />
          <b className="text-[15px] tracking-wide">LATITUDE · LBMS</b>
        </div>
        <h1 className="mt-5 text-[20px] font-extrabold">Daftar Akun Tim</h1>
        <p className="mb-6 mt-1 text-[13.5px] text-ink-2">
          Akun baru otomatis berperan <b>Sales</b>. Perlu <b>kode undangan</b> dari Owner.
        </p>

        {ok ? (
          <div className="rounded-[10px] bg-[#e5f5ec] px-4 py-3 text-[13px] text-[#167a42]">
            Akun berhasil dibuat. Silakan <a href="/login" className="font-bold underline">masuk di sini</a>.
            {" "}Jika diminta, konfirmasi dulu email kamu.
          </div>
        ) : (
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="label">Nama Lengkap</label>
              <input className="input" required value={nama} onChange={(e) => setNama(e.target.value)} placeholder="Nama kamu" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="label">Email</label>
              <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="label">Password</label>
              <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="min. 6 karakter" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="label">Kode Undangan</label>
              <input className="input" required value={kode} onChange={(e) => setKode(e.target.value)} placeholder="dari Owner" />
            </div>
            {err && (
              <div className="rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">{err}</div>
            )}
            <button type="submit" disabled={loading} className="btn btn-teal justify-center py-2.5 disabled:opacity-60">
              {loading ? "Memproses…" : "Daftar"}
            </button>
          </form>
        )}

        <p className="mt-5 border-t border-[var(--border)] pt-4 text-center text-[12.5px] text-ink-2">
          Sudah punya akun?{" "}
          <a href="/login" className="font-bold text-teal-2 hover:underline">Masuk</a>
        </p>
      </div>
    </div>
  );
}
