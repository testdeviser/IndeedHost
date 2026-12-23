"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ICONS: Record<string, string> = {
  dash: "M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-4H4zM14 4v4h6V4z",
  pages: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6",
  blog: "M5 19V5h10l4 4v10zM9 9h4M9 13h6M9 16h6",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
  media: "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 100-.01",
  account: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0",
  prices: "M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8zM7.5 7.5h.01",
  lists: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  layout: "M4 5h16v4H4zM4 15h16v4H4zM8 11v2M16 11v2",
};

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "dash" },
  { href: "/admin/pages", label: "Pages", icon: "pages" },
  { href: "/admin/header-footer", label: "Header & Footer", icon: "layout" },
  { href: "/admin/prices", label: "Plans & Prices", icon: "prices" },
  { href: "/admin/lists", label: "FAQ, Reviews & Team", icon: "lists" },
  { href: "/admin/blog", label: "Blog", icon: "blog" },
  { href: "/admin/media", label: "Media", icon: "media" },
  { href: "/admin/settings", label: "Site Settings", icon: "settings" },
  { href: "/admin/account", label: "Account", icon: "account" },
];

export function Sidebar() {
  const path = usePathname();
  return (
    <nav className="grid gap-1">
      {NAV.map((n) => {
        const on = n.href === "/admin" ? path === "/admin" : path.startsWith(n.href);
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? "page" : undefined}
            title={n.label}
            className={`flex items-center gap-3 h-11 px-3.5 closed:px-[var(--rail-icon)] whitespace-nowrap overflow-hidden rounded-[12px] font-semibold text-[14.5px] transition-[padding,color,background-color] duration-300 ease-in-out motion-reduce:transition-none ${
              on ? "bg-a-nav text-ink shadow-[0_6px_18px_rgba(80,40,90,.08)]" : "text-muted hover:text-ink hover:bg-a-surface/60"
            }`}
          >
            <svg viewBox="0 0 24 24" className={`size-5 flex-none fill-none stroke-current stroke-[1.8] [stroke-linecap:round] [stroke-linejoin:round] ${on ? "text-violet" : ""}`} aria-hidden="true">
              <path d={ICONS[n.icon]} />
            </svg>
            <span className="side-label">{n.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
