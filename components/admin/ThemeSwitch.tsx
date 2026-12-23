"use client";

import { useState } from "react";
import { remember, THEME_COOKIE, type Theme } from "@/lib/panel-prefs";

const MODES: { key: Theme; label: string; icon: string }[] = [
  { key: "light", label: "Light", icon: "M12 16.5a4.5 4.5 0 100-9 4.5 4.5 0 000 9zM12 2v2.2M12 19.8V22M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2 12h2.2M19.8 12H22M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" },
  { key: "dark", label: "Dark", icon: "M20.5 14.2A8.5 8.5 0 119.8 3.5a6.8 6.8 0 0010.7 10.7z" },
];

/* Light or Dark. Under the menu; one above the other when the sidebar is closed. */
export function ThemeSwitch({ value }: { value: Theme }) {
  const [theme, setTheme] = useState(value);
  function pick(t: Theme) {
    setTheme(t);
    remember(THEME_COOKIE, t);
    document.querySelector(".adm")?.setAttribute("data-theme", t);
  }
  return (
    <div role="group" aria-label="Color mode" className="side-swap overflow-hidden grid grid-cols-2 closed:grid-cols-1 gap-1 p-1 rounded-[12px] bg-a-surface border border-solid border-line">
      {MODES.map((m) => (
        <button key={m.key} type="button" aria-pressed={theme === m.key} aria-label={`${m.label} mode`} title={`${m.label} Mode`} onClick={() => pick(m.key)}
          className={`flex items-center justify-center gap-1.5 h-8.5 border-0 rounded-[8px] font-[inherit] text-[12.5px] font-semibold cursor-pointer ${
            theme === m.key ? "bg-lilac text-a-brand" : "bg-transparent text-muted hover:text-ink"
          }`}>
          <svg viewBox="0 0 24 24" className="size-4 flex-none fill-none stroke-current stroke-[1.9] [stroke-linecap:round] [stroke-linejoin:round]" aria-hidden="true"><path d={m.icon} /></svg>
          <span className="closed:hidden">{m.label}</span>
        </button>
      ))}
    </div>
  );
}
