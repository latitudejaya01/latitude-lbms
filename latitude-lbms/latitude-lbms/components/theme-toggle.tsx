"use client";

import { useEffect, useState } from "react";

export function ThemeToggle() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    setLight(document.documentElement.classList.contains("light"));
  }, []);

  function toggle() {
    const el = document.documentElement;
    const next = !el.classList.contains("light");
    el.classList.toggle("light", next);
    try {
      localStorage.setItem("lbms-theme", next ? "light" : "dark");
    } catch {}
    setLight(next);
  }

  return (
    <button
      onClick={toggle}
      className="btn !px-2.5 !py-2"
      aria-label={light ? "Aktifkan mode gelap" : "Aktifkan mode terang"}
      title={light ? "Mode gelap" : "Mode terang"}
    >
      <i className={"ti text-[17px] " + (light ? "ti-moon" : "ti-sun")} aria-hidden="true" />
    </button>
  );
}
