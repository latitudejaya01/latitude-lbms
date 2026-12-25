"use client";

import { useEffect, useState } from "react";

export function InstallPrompt() {
  const [deferred, setDeferred] = useState<any>(null);
  const [show, setShow] = useState(false);
  const [ios, setIos] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as any).standalone;
    if (standalone) return;
    const handler = (e: any) => { e.preventDefault(); setDeferred(e); setShow(true); };
    window.addEventListener("beforeinstallprompt", handler);
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !(window as any).MSStream;
    if (isIOS) { setIos(true); setShow(true); }
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!show) return null;

  async function onClick() {
    if (deferred) {
      deferred.prompt();
      try { await deferred.userChoice; } catch { /* ignore */ }
      setDeferred(null); setShow(false);
    } else if (ios) {
      setHint(true);
    }
  }

  return (
    <>
      <button
        onClick={onClick}
        title="Pasang aplikasi ke layar HP"
        className="hidden items-center gap-1.5 rounded-lg border border-teal/40 bg-teal/10 px-2.5 py-1.5 text-[12px] font-bold text-teal-2 hover:bg-teal/20 sm:flex"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" /></svg>
        Install App
      </button>

      {hint && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center" onClick={(e) => e.target === e.currentTarget && setHint(false)}>
          <div className="w-full max-w-[380px] rounded-2xl bg-[var(--elev)] p-5 shadow-2xl">
            <h3 className="text-[16px] font-extrabold">Pasang ke Home Screen</h3>
            <p className="mt-1 text-[13px] text-ink-2">Di iPhone/iPad (Safari):</p>
            <ol className="mt-3 space-y-2 text-[13px]">
              <li>1. Tap tombol <b>Bagikan</b> <span className="inline-block">⬆️</span> di bawah layar.</li>
              <li>2. Pilih <b>“Tambah ke Layar Utama”</b> / <b>“Add to Home Screen”</b>.</li>
              <li>3. Tap <b>Tambah</b>. Ikon Latitude muncul seperti aplikasi biasa. ✅</li>
            </ol>
            <button onClick={() => setHint(false)} className="btn btn-teal mt-4 w-full">Mengerti</button>
          </div>
        </div>
      )}
    </>
  );
}
