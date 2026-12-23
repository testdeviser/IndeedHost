/* Small changes to the page script (public/ih.js) for the admin panel (prices, and one for FAQ, Reviews & Team).

   Prices: lets the script use the prices from the admin panel's catalog where it used to have its own copies. lib/prices.ts puts the catalog prices on each page as <script type="application/json" id="ihPrices">
   {"plans": {"Starter": {"mo": 149, "yr": 119}, …}, "tlds": {".com": 899, …}}; the patched spots read from it and
   fall back to the old numbers. Safe to run again (each patch is applied once).

   node scripts/admin/patch-ih-prices.mjs */
import fs from "node:fs";
import path from "node:path";

const FILE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..", "public", "ih.js");
let js = fs.readFileSync(FILE, "utf8");
const IHP = "(() => { try { return JSON.parse(document.getElementById('ihPrices').textContent); } catch { return {}; } })()";
const PATCHES = [
  // homepage plan cards: a yearly price of their own (data-yr) instead of always 20% off
  ["const val = cycle === 12 ? base * 0.8 : base;", "const val = cycle === 12 ? (el.dataset.yr ? +el.dataset.yr : base * 0.8) : base; /* ih:prices */"],
  // homepage "You Save N%" under each plan follows its data-save
  [
    "$$('[data-billing]').forEach((el) => (el.textContent = cycle === 12 ? 'Billed Yearly · You Save 20%' : 'Billed Monthly · Switch to Annual and Save 20%'));",
    "$$('[data-billing]').forEach((el) => (el.textContent = cycle === 12 ? 'Billed Yearly · You Save ' + (el.dataset.save || 20) + '%' : 'Billed Monthly · Switch to Annual and Save ' + (el.dataset.save || 20) + '%')); /* ih:prices */",
  ],
  // homepage domain search: extension prices
  [
    "const TLDS = [['.com', 899], ['.in', 599], ['.co.in', 449], ['.net', 1099], ['.org', 999], ['.store', 299], ['.online', 249], ['.io', 3799]];",
    "const TLDS = [['.com', 899], ['.in', 599], ['.co.in', 449], ['.net', 1099], ['.org', 999], ['.store', 299], ['.online', 249], ['.io', 3799]].map(([t, p]) => [t, (" + IHP + ".tlds || {})[t] ?? p]); /* ih:prices */",
  ],
  // plan finder (Hosting, WordPress Hosting): plan prices
  ["  const answers = [null, null, null];", "  PLANS.forEach((p) => Object.assign(p, (" + IHP + ".plans || {})[p.name])); /* ih:prices */\n  const answers = [null, null, null];"],
  // domain bundles: the price that goes into the cart
  ["price: B.price", "price: +(b.dataset.bprice || B.price) /* ih:prices */"],
  // FAQ, Reviews & Team: the homepage reviews can hold any number of video stories (or none),
  // so every play button opens the video popup and none is required
  [
    "  $('.tm-play').addEventListener('pointerdown', () => (tmByPointer = true));\n  $('.tm-play').addEventListener('click', () => {\n    tmModal.showModal();\n    if (!RM()) gsap.fromTo('.tm-modal-box', { y: 24, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: 'power3.out' });\n  });",
    "  $$('.tm-play').forEach((b) => b.addEventListener('pointerdown', () => (tmByPointer = true))); /* ih:lists */\n  $$('.tm-play').forEach((b) => b.addEventListener('click', () => {\n    tmModal.showModal();\n    if (!RM()) gsap.fromTo('.tm-modal-box', { y: 24, scale: 0.96, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.35, ease: 'power3.out' });\n  }));",
  ],
];
let applied = 0;
for (const [from, to] of PATCHES) {
  if (js.includes(to)) continue;
  const n = js.split(from).length - 1;
  if (n !== 1) {
    console.error(`✗ expected this once in ih.js, found ${n}:\n  ${from}`);
    process.exit(1);
  }
  js = js.replace(from, () => to);
  applied++;
}
fs.writeFileSync(FILE, js);
console.log(`✓ ${applied} patches applied (${PATCHES.length - applied} were already there)`);
