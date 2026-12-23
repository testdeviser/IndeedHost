"use client";

import { useEffect, useState } from "react";
import { remember, SIDE_COOKIE } from "@/lib/panel-prefs";

/* The admin menu: a sidebar that closes to a slim bar with icons. On wide screens it stands beside the screen, and the
   round button on its edge opens and closes it (remembered). Under 1024px the slim bar always stays, and the menu opens
   over the screen. Classes "side-closed" (wide) and "side-shut" (under 1024px) turn on every "closed:" style inside
   (app/admin-theme.css). */
export function PanelMenu({ logo, startClosed, children }: { logo: React.ReactNode; startClosed: boolean; children: React.ReactNode }) {
  const [closed, setClosed] = useState(startClosed);
  const [moved, setMoved] = useState(false); // no movement on page load, only after a click
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  function toggle() {
    setClosed(!closed);
    setMoved(true);
    remember(SIDE_COOKIE, closed ? "open" : "closed");
  }

  const edge = "absolute top-[31px] z-10 grid place-items-center p-0 rounded-full border border-solid border-a-edge bg-a-surface text-muted cursor-pointer shadow-[0_4px_12px_rgba(80,40,90,.12)] hover:text-violet hover:border-violet";
  const arrow = <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-[2.2] [stroke-linecap:round] [stroke-linejoin:round] transition-transform duration-300 closed:rotate-180 motion-reduce:transition-none" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>;
  const glide = "duration-300 ease-in-out motion-reduce:transition-none";

  return (
    <>
      <div className={`lg:hidden fixed inset-0 z-[29] bg-a-veil/35 transition-[opacity,visibility] ${glide} ${open ? "" : "opacity-0 invisible"}`} onClick={() => setOpen(false)} />
      <aside className={`${closed ? "side-closed " : ""}${open ? "" : "side-shut "}${moved ? "side-moved " : ""}max-lg:fixed max-lg:inset-y-0 max-lg:left-0 lg:sticky lg:top-0 z-30 flex-none flex flex-col w-[264px] lg:w-60 xl:w-[264px] closed:w-[var(--rail)] h-dvh [--side:14px] xl:[--side:20px] closed:[--side:var(--rail-side)] px-[var(--side)] py-6 bg-peach border-0 border-r border-solid border-line ${open ? "max-lg:shadow-[24px_0_40px_rgba(60,30,70,.14)]" : ""} transition-[width,padding] ${glide}`}>
        <div className={`panel-logo px-2 mb-8 closed:px-[var(--rail-logo)] transition-[padding] ${glide} [&_svg]:max-h-9`}>{logo}</div>
        <button type="button" aria-expanded={open} aria-controls="admin-menu" aria-label={open ? "Close menu" : "Open menu"} title={open ? "Close Menu" : "Open Menu"} onClick={() => { setOpen(!open); setMoved(true); }}
          className={`lg:hidden ${edge} max-md:top-[68px] -right-3 size-7 md:-right-4 md:size-8 after:absolute after:-inset-2`}>
          {arrow}
        </button>
        <button type="button" aria-expanded={!closed} aria-controls="admin-menu" aria-label={closed ? "Open sidebar" : "Close sidebar"} title={closed ? "Open Sidebar" : "Close Sidebar"} onClick={toggle}
          className={`max-lg:hidden ${edge} -right-4 size-8`}>
          {arrow}
        </button>
        {/* the scrolling area reaches the sidebar's edges, so it never cuts the shadows of the items */}
        <div id="admin-menu" onClick={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
          className={`flex flex-col gap-5 flex-1 min-h-0 -mx-[var(--side)] px-[var(--side)] -mt-4 pt-4 -mb-6 pb-6 closed:[scrollbar-width:none] overflow-y-auto overflow-x-hidden transition-[margin,padding] ${glide}`}>
          {children}
        </div>
      </aside>
    </>
  );
}
