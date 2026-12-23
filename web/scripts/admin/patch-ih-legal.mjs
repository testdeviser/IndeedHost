/* Small change to the page script (public/ih.js) for the legal pages, which now use the blog-article layout
   (no contents sidebar): the "contents list that follows the reading" only runs when the page has one.
   Safe to run again (each patch is applied once).

   node scripts/admin/patch-ih-legal.mjs */
import fs from "node:fs";
import path from "node:path";

const FILE = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..", "public", "ih.js");
let js = fs.readFileSync(FILE, "utf8");
const PATCHES = [
  [
    "  const doc = $('.lg-doc'), toc = $('.lg-toc'), ind = $('.lg-ind');\n",
    "  const doc = $('.lg-doc'), toc = $('.lg-toc'), ind = $('.lg-ind');\n  if (toc) { /* ih:legal — only with a contents sidebar */\n",
  ],
  [
    "  if (document.fonts) document.fonts.ready.then(() => { moveInd(active, false); update(false); });\n\n  // reveals\n",
    "  if (document.fonts) document.fonts.ready.then(() => { moveInd(active, false); update(false); });\n  } /* ih:legal */\n\n  // reveals\n",
  ],
  [
    "    gsap.fromTo('.lg-side', { y: 24, opacity: 0 }",
    "    if ($('.lg-side')) /* ih:legal */ gsap.fromTo('.lg-side', { y: 24, opacity: 0 }",
  ],
  [
    "    gsap.fromTo('.lg-doc', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', delay: 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.lg-grid', start: 'top 85%' } });",
    "    if ($('.lg-grid')) /* ih:legal */ gsap.fromTo('.lg-doc', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', delay: 0.08, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.lg-grid', start: 'top 85%' } });",
  ],
];
let n = 0;
for (const [from, to] of PATCHES) {
  if (js.includes(to)) continue;
  if (!js.includes(from)) throw new Error("Not found in ih.js: " + from.slice(0, 80));
  js = js.replace(from, to);
  n++;
}
fs.writeFileSync(FILE, js);
console.log(`ih.js: ${n} legal patch(es) applied`);
