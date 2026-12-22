"use client";

export function normalizePhone(p: string | null | undefined): string | null {
  if (!p) return null;
  let d = p.replace(/[^\d+]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (d.startsWith("0")) d = "62" + d.slice(1);
  if (d.startsWith("8")) d = "62" + d;
  d = d.replace(/\D/g, "");
  return d.length >= 9 ? d : null;
}

export function WaButton({
  phone,
  text,
  label,
  variant = "teal",
  small = false,
}: {
  phone: string | null;
  text: string;
  label: string;
  variant?: "teal" | "plain";
  small?: boolean;
}) {
  function open() {
    const n = normalizePhone(phone);
    if (!n) {
      alert("Nomor WhatsApp customer belum diisi/valid. Lengkapi dulu di menu Customer & CRM.");
      return;
    }
    window.open(`https://wa.me/${n}?text=${encodeURIComponent(text)}`, "_blank");
  }
  return (
    <button
      type="button"
      className={"btn " + (variant === "teal" ? "btn-teal " : "") + (small ? "!px-2 !py-1 text-[11px]" : "")}
      onClick={open}
    >
      {label}
    </button>
  );
}
