"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setErr(error.message);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div
      className="flex min-h-screen items-center justify-center p-5"
      style={{
        background:
          "radial-gradient(1200px 700px at 80% -10%, #1b2d4d 0%, #0e1726 45%, #0b111c 100%)",
      }}
    >
      <div className="w-full max-w-[400px] rounded-[20px] bg-white p-9 shadow-2xl">
        <div className="mb-1 flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-[9px] bg-gradient-to-br from-teal to-teal-2 text-[18px] font-black text-[#06201c]">
            L
          </span>
          <b className="text-[15px] tracking-wide">LATITUDE · LBMS</b>
        </div>
        <h1 className="mt-5 text-[20px] font-extrabold">Masuk ke LBMS</h1>
        <p className="mb-6 mt-1 text-[13.5px] text-ink-2">
          Business Management System — Latitude Project
        </p>

        <form onSubmit={onSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="label">Email</label>
            <input
              className="input"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@latitudeproject.id"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="label">Password</label>
            <input
              className="input"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>
          {err && (
            <div className="rounded-[10px] bg-[#fbe7e8] px-3 py-2 text-[12.5px] font-semibold text-[#a5292f]">
              {err}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="btn btn-teal justify-center py-2.5 disabled:opacity-60"
          >
            {loading ? "Memproses…" : "Masuk"}
          </button>
        </form>

        <p className="mt-5 border-t border-[#eef1f6] pt-4 text-[12px] text-ink-3">
          Akun dibuat lewat Supabase Auth, lalu peran diatur di tabel{" "}
          <code>profiles</code>. Lihat README untuk setup.
        </p>
      </div>
    </div>
  );
}
