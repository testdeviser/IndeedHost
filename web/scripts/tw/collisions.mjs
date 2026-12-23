// Lists the site's own class names that Tailwind would also read as one of its utilities (e.g. "ring", "grid").
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { compile } from "tailwindcss";
const require = createRequire(import.meta.url);
const twDir = path.dirname(require.resolve("tailwindcss/package.json"));
const read = (f) => fs.readFileSync(f, "utf8");
const names = new Set();
const add = (s) => { for (const m of s.matchAll(/class="([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && names.add(c)); };
for (const f of fs.readdirSync("content/pages")) add(read("content/pages/" + f));
add(read("content/chrome/nav.html")); add(read("content/chrome/foot.html"));
const js = read("public/ih.js"); add(js.slice(js.indexOf("const IH_PAGE")));
for (const p of JSON.parse(read("content/pages.json"))) p.pageClass.split(/\s+/).forEach((c) => c && names.add(c));
const tw = read("app/styles.tw.css").replace(/@import "\.\/tw-legacy\.css" layer\(legacy\);/, "").replace(/@source[^;]*;/g, "");
const c = await compile(tw, { base: path.resolve("app"), loadStylesheet: async (id) => { const f = path.join(twDir, id.replace(/^tailwindcss\/?/, "") || "index.css"); return { path: f, base: twDir, content: read(f) }; } });
const hit = [...names].filter((n) => /[{]/.test(c.build([n]).split(n.replace(/[^a-z0-9-]/g, ""))[1] || "") && c.build([n]).includes("." + n.replace(/([^a-zA-Z0-9-_])/g, "\\$1") + " {"));
console.log(JSON.stringify(hit));
