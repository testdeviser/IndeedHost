"use client";

import { useEffect, useState } from "react";

/* The admin menu. On wide screens it is the sidebar; under 1024px it is a bar at the top (logo + menu button)
   and the menu opens under it. */
export function PanelMenu({ logo, children }: { logo: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  return (
    <aside className="sticky top-0 z-30 flex-none bg-peach border-0 border-solid border-line max-lg:flex max-lg:items-center max-lg:justify-between max-lg:h-[var(--bar)] max-lg:px-[var(--px)] max-lg:border-b lg:flex lg:flex-col lg:w-60 xl:w-[264px] lg:h-screen lg:px-3.5 xl:px-5 lg:py-6 lg:border-r">
      <div className="lg:px-2 lg:mb-8 [&_svg]:max-h-9 max-lg:origin-left max-lg:scale-[.86]">{logo}</div>
      <button type="button" aria-expanded={open} aria-controls="admin-menu" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen(!open)}
        className="lg:hidden size-11 grid place-items-center rounded-[12px] border-[1.5px] border-solid border-line bg-white text-ink cursor-pointer">
        <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2 [stroke-linecap:round]" aria-hidden="true"><path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
      </button>
      {open && <div className="lg:hidden fixed inset-x-0 bottom-0 top-[var(--bar)] bg-ink/35" onClick={() => setOpen(false)} />}
      <div id="admin-menu" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
        className={`flex-col gap-5 lg:flex-1 lg:min-h-0 lg:flex max-lg:absolute max-lg:inset-x-0 max-lg:top-full max-lg:max-h-[calc(100dvh-var(--bar))] max-lg:px-[var(--px)] max-lg:py-4 max-lg:bg-peach max-lg:border-0 max-lg:border-b max-lg:border-solid max-lg:border-line max-lg:shadow-[0_24px_40px_rgba(60,30,70,.14)] overflow-y-auto ${open ? "flex" : "hidden"}`}>
        {children}
      </div>
    </aside>
  );
}
