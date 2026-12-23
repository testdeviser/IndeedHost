import fs from "node:fs";
import path from "node:path";
import { applyEdits } from "./content";
import { applyPart } from "./site-parts";

/* The shared header and footer, with their Tailwind classes (content/tw/chrome, made by scripts/tw/convert.mjs).
   Keep these rules in step with nav_for / foot_for in scripts/import_static.py, which checks that they rebuild every
   original page's header and footer exactly. Tags are matched by their href, so their class lists can change freely. */

const read = (name: string) =>
  applyPart(
    applyEdits(fs.readFileSync(path.join(process.cwd(), "content", "tw", "chrome", name), "utf8"), name === "nav.html" ? "_nav" : "_foot"),
    name === "nav.html" ? "header" : "footer",
  );

/** Which main-menu link is underlined on a route: the one linking to it (WordPress Hosting underlines Hosting). */
const NAV_ACTIVE: Record<string, string> = { "/wordpress-hosting": "/hosting" };

/** Pages whose footer keeps a normal link to themselves instead of "#top". */
const FOOT_KEEP_SELF = new Set(["/hosting"]);

const escapeRx = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function navFor(route: string): string {
  let h = read("nav.html");
  const href = NAV_ACTIVE[route] ?? route;
  if (href !== "/") {
    h = h.replace(/<nav class="nav-links[\s\S]*?<\/nav>/, (links) =>
      links.replace(new RegExp(`(<a href="${escapeRx(href)}"[^>]*)>`), `$1 aria-current="page">`),
    );
  }
  if (route === "/") h = h.replace(/<a href="\/"( class="logo[ "])/, '<a href="#top"$1');
  if (route === "/domains") h = h.replace(/<a href="#plans"( class="btn-grad nav-cta[^"]*")>/, '<a href="#top"$1 data-focus-search>');
  return withMenu(h);
}

/* Tablets and phones: the menu links become a drop-down panel (app/responsive.css, public/menu.js). It also holds copies
   of the header's two buttons, made here so they always match what is saved in the admin. */
const BURGER =
  '<button type="button" class="nav-burger" aria-label="Open menu" aria-expanded="false" aria-controls="navLinks"><i></i><i></i><i></i></button>';

function withMenu(h: string): string {
  const copy = (cls: string, as: string) =>
    (h.match(new RegExp(`<a [^>]*class="(?:[^"]* )?${cls}[ "][\\s\\S]*?</a>`))?.[0] ?? "")
      .replace(/ data-e="[^"]*"/g, "")
      .replace(new RegExp(`(class="(?:[^"]* )?)${cls}(?=[ "])`), `$1menu-only ${as}`);
  const extra = copy("portal", "menu-portal") + copy("nav-cta", "menu-cta");
  return h
    .replace(/<nav class="nav-links/, '<nav id="navLinks" class="nav-links')
    .replace(/(<nav id="navLinks"[\s\S]*?)<\/nav>/, (_, links: string) => `${links}${extra}</nav>`)
    .replace(/<\/div>(\s*<\/header>\s*)$/, (_, end: string) => `${BURGER}</div>${end}`);
}

export function footFor(route: string): string {
  const h = read("foot.html");
  if (route === "/") return h.replace('href="/#expert"', 'href="#expert"');
  if (FOOT_KEEP_SELF.has(route)) return h;
  return h.replace(new RegExp(`<a href="${escapeRx(route)}"(?=[ >])`), '<a href="#top"');
}
