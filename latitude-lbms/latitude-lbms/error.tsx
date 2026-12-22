"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="card max-w-[480px] p-7 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#fbe7e8] text-[20px]">⚠</div>
        <h1 className="text-[18px] font-extrabold">Terjadi kesalahan</h1>
        <p className="mt-2 text-[13px] text-ink-2">
          Halaman gagal dimuat. Umumnya karena koneksi Supabase belum diatur
          (periksa <code>NEXT_PUBLIC_SUPABASE_URL</code> &amp; <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>)
          atau migration belum dijalankan.
        </p>
        <button className="btn btn-teal mx-auto mt-4" onClick={reset}>
          Coba lagi
        </button>
      </div>
    </div>
  );
}
