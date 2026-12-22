"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NonaktifPage() {
  const router = useRouter();
  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }
  return (
    <div
      className="flex min-h-screen items-center justify-center p-5"
      style={{ background: "radial-gradient(1200px 700px at 80% -10%, #1b2d4d 0%, #0e1726 45%, #0b111c 100%)" }}
    >
      <div className="w-full max-w-[400px] rounded-[20px] bg-[var(--elev)] p-9 text-center shadow-2xl">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/latitude-logo.png" alt="Latitude" className="mx-auto h-12 w-auto" />
        <h1 className="mt-5 text-[19px] font-extrabold">Akun Dinonaktifkan</h1>
        <p className="mb-6 mt-2 text-[13.5px] text-ink-2">
          Akun kamu sedang dinonaktifkan oleh Owner. Hubungi Owner untuk mengaktifkan kembali.
        </p>
        <button onClick={logout} className="btn btn-teal mx-auto justify-center py-2.5">
          Keluar
        </button>
      </div>
    </div>
  );
}
