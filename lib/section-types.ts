/* Shared by the page editor in the browser and lib/sections.ts, lib/reuse.ts on the server. */

/** Where a page's list of sections is kept, next to its card order. */
export const SECTIONS_KEY = "_sections";

/** A page with the sections that can be reused on other pages (`at`: where to look at the section). */
export type ReusablePage = { page: string; name: string; sections: { key: string; title: string; at: string }[] };

/** Classes separated by single spaces, without the dots of a stylesheet: ".promo  .wide" → "promo wide". */
export const cleanClass = (v: string) => [...new Set(v.trim().split(/\s+/).map((c) => c.replace(/^\./, "")).filter(Boolean))].join(" ");
