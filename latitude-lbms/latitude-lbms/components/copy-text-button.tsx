"use client";
import { useState } from "react";

export function CopyTextButton({ text, label = "Salin", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); }}
      className={className || "btn text-[12px]"}>
      {done ? "✓ Tersalin" : label}
    </button>
  );
}
