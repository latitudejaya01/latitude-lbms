"use client";

import { useRef, useState } from "react";

type Msg = { role: "user" | "assistant"; text: string };

const SUGGEST = [
  "Bagaimana kondisi bisnis hari ini?",
  "Order mana yang telat?",
  "Berapa omzet & laba?",
  "Bahan apa yang menipis?",
  "Produk apa yang terlaris?",
  "Berapa total piutang?",
];

export function AsistenChat() {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  async function send(q: string) {
    const question = q.trim();
    if (!question || busy) return;
    const history = msgs.slice(-6);
    setMsgs((m) => [...m, { role: "user", text: question }]);
    setInput("");
    setBusy(true);
    setTimeout(() => scroller.current?.scrollTo(0, scroller.current.scrollHeight), 50);
    try {
      const res = await fetch("/api/asisten", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question, history }) });
      const j = await res.json();
      setMsgs((m) => [...m, { role: "assistant", text: j.text || "Maaf, tidak ada jawaban." }]);
    } catch {
      setMsgs((m) => [...m, { role: "assistant", text: "Gagal menghubungi asisten. Coba lagi ya." }]);
    }
    setBusy(false);
    setTimeout(() => scroller.current?.scrollTo(0, scroller.current.scrollHeight), 50);
  }

  return (
    <div className="card flex h-[calc(100vh-150px)] flex-col overflow-hidden p-0">
      <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal/15 text-[26px]">🤖</div>
            <h2 className="text-[16px] font-extrabold">Asisten Latitude</h2>
            <p className="mt-1 max-w-[360px] text-[13px] text-ink-3">Tanya apa saja tentang bisnismu — omzet, order telat, piutang, stok, produk terlaris, dan lainnya. Dijawab dari data aplikasi secara real-time.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {SUGGEST.map((s) => (
                <button key={s} onClick={() => send(s)} className="rounded-full border border-[var(--border)] bg-[var(--elev)] px-3 py-1.5 text-[12px] font-semibold hover:border-teal hover:text-teal-2">{s}</button>
              ))}
            </div>
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={"flex " + (m.role === "user" ? "justify-end" : "justify-start")}>
            <div className={"max-w-[82%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed " + (m.role === "user" ? "bg-teal text-[#06201c] font-medium" : "bg-[var(--subtle)] border border-[var(--border)]")}>
              {m.text}
            </div>
          </div>
        ))}
        {busy && <div className="flex justify-start"><div className="rounded-2xl border border-[var(--border)] bg-[var(--subtle)] px-3.5 py-2.5 text-[13px] text-ink-3">Mengetik…</div></div>}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-center gap-2 border-t border-[var(--border)] p-3">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Tanya tentang bisnismu…" className="input flex-1" />
        <button type="submit" disabled={busy || !input.trim()} className="btn btn-teal flex-none disabled:opacity-50">Kirim</button>
      </form>
    </div>
  );
}
