"use client";

import { useState } from "react";

export function CopyLinkButton({ path, label }: { path: string; label: string }) {
  const [copied, setCopied] = useState(false);
  function copy() {
    const url = (typeof window !== "undefined" ? window.location.origin : "") + path;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }).catch(() => window.prompt("Salin link status:", url));
    } else {
      window.prompt("Salin link status:", url);
    }
  }
  return (
    <button type="button" onClick={copy} className="btn">
      {copied ? "✓ Link tersalin" : label}
    </button>
  );
}
