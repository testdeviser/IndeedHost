/* =========================================================================================
   site.css → Tailwind converter for the imported IndeedHost pages.

   Run from the main folder:   node scripts/tw/convert.mjs
   (after python3 scripts/import_static.py, which writes content/pages, content/chrome and content/site.css)

   For every page it reads the page markup and site.css, works out which CSS rules style which element (with the
   real cascade: specificity, order, !important) and writes the result onto each element as Tailwind classes:
     - a rule's conditions are kept as Tailwind variants, so states still work at run time:
         .pr-tab:hover            → hover:…
         .pr-tab.is-on            → [&.is-on]:…            (classes the site script switches on and off)
         .pr-tabs.is-stuck .pr-tab → [.pr-tabs.is-stuck_&]:…
         .x::before               → before:…
         @media (prefers-reduced-motion: reduce) → motion-reduce:…
     - the original class names stay on every element: site.js finds elements by them.
   Writes:
     content/tw/pages/<slug>.html   page markup with Tailwind classes
     content/tw/chrome/nav.html, foot.html   the shared header and footer, same for every page
     content/tw/frame.json          classes for the hero section of pages built as React components
     app/tw-legacy.css              what stays CSS: tokens (:root), @keyframes, @property, element defaults
                                    (body, a, button…) and rules for elements the site script creates itself
     scripts/tw/report.txt          counts and anything that needs a look
     scripts/tw/states.json         every state (class or attribute the script switches) for scripts/tw/check.html
   ========================================================================================= */
import fs from "node:fs";
import path from "node:path";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import * as cheerio from "cheerio";

// RETIRED 2026-12-22: the Next.js app is now the only source. Re-running this overwrites content/tw and drops the
// admin edit ids (data-e). Kept for reference; pass --force only if you mean to rebuild from the old static files.
if (!process.argv.includes("--force")) {
  console.error("convert.mjs is retired: the Next.js app is the source now (see the note at the top).");
  process.exit(1);
}

const WEB = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..");
const rd = (p) => fs.readFileSync(path.join(WEB, p), "utf8");
const wr = (p, s) => {
  fs.mkdirSync(path.dirname(path.join(WEB, p)), { recursive: true });
  fs.writeFileSync(path.join(WEB, p), s);
};
const report = [];
const warn = (m) => report.push("WARN " + m);

/* ---------------------------------------------------------------- the site script: which classes change at run time */
const ihjs = rd("public/ih.js");
const siteJs = ihjs.slice(ihjs.indexOf("const IH_PAGE"));
const TOGGLED = new Set();
for (const m of siteJs.matchAll(/classList\.(?:add|remove|toggle|replace)\(([^)]*)\)/g))
  for (const s of m[1].matchAll(/['`]([a-zA-Z0-9_-]+)['`]/g)) TOGGLED.add(s[1]);
/** classes on elements the script builds itself (class="…" in its HTML strings, className = '…') */
const JS_MADE = new Set();
for (const m of siteJs.matchAll(/class=\\?["']([^"'\\$]*)/g)) m[1].split(/\s+/).forEach((c) => c && JS_MADE.add(c));
for (const m of siteJs.matchAll(/className\s*=\s*['`]([^'`]*)['`]/g)) m[1].split(/\s+/).forEach((c) => c && JS_MADE.add(c));
for (const m of siteJs.matchAll(/className\s*=\s*['`]([^'`$]*)['`]\s*\+/g)) m[1].split(/\s+/).forEach((c) => c && JS_MADE.add(c));

/** every class that appears in the page markup; a class that never does is a state the script adds (a condition) */
const HTML_CLASSES = new Set();
for (const f of fs.readdirSync(path.join(WEB, "content/pages")))
  for (const m of rd("content/pages/" + f).matchAll(/class="([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && HTML_CLASSES.add(c));
for (const f of ["nav.html", "foot.html"])
  for (const m of rd("content/chrome/" + f).matchAll(/class="([^"]*)"/g)) m[1].split(/\s+/).forEach((c) => c && HTML_CLASSES.add(c));
// the page classes sit on #ih-page (from content/pages.json), not in the page markup
for (const p of JSON.parse(rd("content/pages.json"))) p.pageClass.split(/\s+/).forEach((c) => c && HTML_CLASSES.add(c));
const isState = (c) => TOGGLED.has(c) || !HTML_CLASSES.has(c);
/** conditions that can be checked against the markup as it is (structure, attributes, state classes already in the markup) */
const STRUCTURAL = new Set([":first-child", ":last-child", ":nth-child", ":nth-last-child", ":only-child", ":first-of-type", ":last-of-type", ":nth-of-type", ":not", ":has", ":empty"]);

/* ---------------------------------------------------------------- CSS → rules */
const css = rd("content/site.css");
const root = postcss.parse(css);
const PSEUDO_EL = new Set([":before", ":after", ":first-line", ":first-letter"]);
const isPseudoEl = (v) => v.startsWith("::") || PSEUDO_EL.has(v);
const PAGE_SCOPE = /^:where\(\.page-[a-z]+\)$/;

function cmp3(x, y) { for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; }
// specificity of a selector; each :is/:not/:has counts as its most specific argument, :where as nothing
function specOf(selStr) {
  let out;
  selectorParser((r) => { out = specTop(r.first); }).processSync(selStr);
  return out;
}
function specTop(sel) {
  let a = 0, b = 0, c = 0;
  for (const n of sel.nodes) {
    if (n.type === "id") a++;
    else if (n.type === "class" || n.type === "attribute") b++;
    else if (n.type === "tag") c++;
    else if (n.type === "pseudo") {
      if (isPseudoEl(n.value)) c++;
      else if (n.value === ":where") {}
      else if ([":is", ":not", ":has"].includes(n.value)) {
        let best = [0, 0, 0];
        for (const s of n.nodes) { const sp = specTop(s); if (cmp3(sp, best) > 0) best = sp; }
        a += best[0]; b += best[1]; c += best[2];
      } else b++;
    }
  }
  return [a, b, c];
}

/** :is(.a,.b):hover x  →  [".a:hover x", ".b:hover x"]  (only :is lists of single compounds) */
function expandIs(selStr) {
  let out = [selStr];
  for (let guard = 0; guard < 5; guard++) {
    const next = [];
    let changed = false;
    for (const s of out) {
      let done = false;
      selectorParser((r) => {
        const sel = r.first;
        let isNode = null;
        sel.walk((n) => { if (!isNode && n.type === "pseudo" && n.value === ":is" && n.parent === sel) isNode = n; });
        if (!isNode) return;
        done = true;
        for (const arg of isNode.nodes) {
          const clone = sel.clone();
          let target = null;
          clone.walk((n) => { if (!target && n.type === "pseudo" && n.value === ":is" && n.parent === clone) target = n; });
          target.replaceWith(...arg.clone().nodes);
          next.push(clone.toString().trim());
        }
      }).processSync(s);
      if (done) changed = true; else next.push(s);
    }
    out = next;
    if (!changed) break;
  }
  return out;
}

/** split a selector into compounds: [{comb, nodes}] (comb = combinator before this compound) */
function compounds(selStr) {
  const list = [];
  selectorParser((r) => {
    let cur = { comb: null, nodes: [] };
    for (const n of r.first.nodes) {
      if (n.type === "combinator") { list.push(cur); cur = { comb: n.value.trim() || " ", nodes: [] }; }
      else if (n.type !== "comment") cur.nodes.push(n);
    }
    list.push(cur);
  }).processSync(selStr);
  return list;
}

const GLOBAL_TAGS = /^(?:\*|html|body|:root|a|button|img|svg|input|textarea|select|h[1-6]|p|ul|ol|li|table|th|td|hr|figure|blockquote|summary|details|dialog|label|small|strong|b|em|i|span|code|pre)$/;

const rules = []; // {sel, decls, order, media, spec}
const keepCss = []; // rules kept as CSS (strings)
let order = 0;
function visit(node, mediaCtx) {
  if (node.type === "atrule") {
    if (node.name === "keyframes" || node.name === "property" || node.name === "font-face") { keepCss.push(node.toString()); return; }
    if (node.name === "media" && /prefers-reduced-motion:\s*reduce/.test(node.params)) { node.each((n) => visit(n, "motion-reduce")); return; }
    warn("kept unsupported at-rule as CSS: @" + node.name + " " + node.params);
    keepCss.push(node.toString());
    return;
  }
  if (node.type !== "rule") return;
  order++;
  const decls = node.nodes.filter((d) => d.type === "decl").map((d) => ({ prop: d.prop.toLowerCase(), value: d.value.trim(), important: !!d.important }));
  const globalSels = [], convSels = [];
  for (const s of node.selectors) {
    const t = s.trim();
    if (t === ":root" || GLOBAL_TAGS.test(t) || /^[a-z0-9*,\s]+$/i.test(t) && !/[.#]/.test(t)) globalSels.push(t);
    else convSels.push(t);
  }
  if (globalSels.length) {
    const text = `${globalSels.join(",")}{${node.nodes.map((d) => d.toString()).join(";")}}`;
    keepCss.push(mediaCtx ? `@media (prefers-reduced-motion: reduce){${text}}` : text);
  }
  for (const s of convSels) {
    const spec = specOf(s);
    for (const ex of expandIs(s)) rules.push({ sel: ex, src: s, decls, order, media: mediaCtx || "", spec, matched: 0 });
  }
}
root.each((n) => visit(n, ""));

/* ---------------------------------------------------------------- selector analysis */
function analyse(rule, mode /* 'page' | 'chrome' */) {
  const comps = compounds(rule.sel);
  let pseudoEl = "";
  const parts = comps.map((cp) => {
    const ident = [], cond = [], checkable = [];
    for (const n of cp.nodes) {
      const s = n.toString();
      if (n.type === "pseudo" && isPseudoEl(n.value)) { pseudoEl = n.value.replace(/^:+/, ""); continue; }
      if (n.type === "pseudo" && PAGE_SCOPE.test(s.trim())) { (mode === "page" ? ident : cond).push(s.trim()); continue; }
      if (n.type === "tag" || n.type === "id" || n.type === "universal") ident.push(s.trim());
      else if (n.type === "class" && mode === "chrome" && /^page-/.test(n.value)) cond.push(s.trim());
      else if (n.type === "class" && !isState(n.value)) ident.push(s.trim());
      else if (n.type === "pseudo" && /^:not\(\s*\[class\]\s*\)$/.test(s.trim())) ident.push(s.trim()); // matched on the original markup; as a run-time test the added Tailwind classes would break it
      else {
        cond.push(s.trim());
        if (n.type === "attribute" || (n.type === "pseudo" && STRUCTURAL.has(n.value)) || (n.type === "class" && HTML_CLASSES.has(n.value))) checkable.push(s.trim());
      }
    }
    return { comb: cp.comb, ident, cond, checkable };
  });
  // static selector: identity parts only (page scope :where(.page-x) → .page-x in page mode, dropped in chrome mode)
  const st = [];
  parts.forEach((p, i) => {
    let id = p.ident.map((x) => x.replace(/^:where\((\.page-[a-z]+)\)$/, "$1")).join("");
    const pageOnly = mode === "chrome" && p.ident.length === 0 && p.cond.every((c) => PAGE_SCOPE.test(c)) && p.cond.length > 0;
    if (pageOnly && i === 0) return; // leading page scope dropped in chrome mode
    if (!id) id = "*";
    st.push((st.length && p.comb ? (p.comb === " " ? " " : ` ${p.comb} `) : "") + id);
  });
  const staticSel = st.join("");
  // variant
  const n = parts.length - 1;
  let k = parts.findIndex((p) => p.cond.length > 0);
  const subjCond = parts[n].cond.join("");
  let variant = "";
  if (k !== -1 && k < n) {
    // the whole ancestor chain, not just from the first condition: `.pr-ab-tot div:not(:first-child) b` must not
    // turn into `div:not(:first-child) b`, which any div higher up the page would satisfy
    const pre = parts.slice(0, n).map((p, i) => (i ? (p.comb === " " ? " " : p.comb) : "") + (p.ident.join("") + p.cond.join("") || "*")).join("");
    const comb = parts[n].comb === " " ? " " : parts[n].comb;
    variant = `[${pre}${comb}&${subjCond}]`;
  } else if (subjCond) {
    variant = NAMED_STATE[subjCond] || `[&${subjCond}]`;
  }
  // A rule whose target has no tag or class of its own (`.lg-sec > :last-child`, `.np-crumb [aria-current]`) would land on
  // every element if matched loosely. Match it with the conditions it can be checked by in the markup (structure,
  // attributes); keep it as plain CSS when it is all !important (that still wins) or has nothing checkable.
  // a class that is neither in the markup nor switched on and off by the script only exists in HTML the script
  // writes (search results, chat messages …): such a rule styles script-built elements only, so it stays CSS
  const scriptOnly = comps.some((cp) => cp.nodes.some((x) => x.type === "class" && !HTML_CLASSES.has(x.value) && !TOGGLED.has(x.value)));
  let universal = scriptOnly, matchSel = staticSel;
  if (!universal && parts[n].ident.filter((x) => !PAGE_SCOPE.test(x)).length === 0) {
    if (rule.decls.every((d) => d.important) || !parts[n].checkable.length) universal = true;
    else matchSel = staticSel.replace(/\*$/, "") + parts[n].checkable.join("");
  }
  return { staticSel: matchSel, variant, pseudoEl, universal, subjIdent: parts[n].ident, allClasses: parts.flatMap((p) => [...p.ident, ...p.cond]) };
}
const NAMED_STATE = {
  ":hover": "hover", ":focus": "focus", ":focus-visible": "focus-visible", ":focus-within": "focus-within", ":active": "active",
  ":disabled": "disabled", ":checked": "checked", ":first-child": "first", ":last-child": "last", ":placeholder-shown": "placeholder-shown",
};

/* ---------------------------------------------------------------- values → Tailwind classes */
function splitTop(v) {
  const out = []; let depth = 0, cur = "";
  for (const ch of v.trim()) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (/\s/.test(ch) && depth === 0) { if (cur) out.push(cur); cur = ""; } else cur += ch;
  }
  if (cur) out.push(cur);
  return out;
}
const sides4 = (v) => { const t = splitTop(v); if (t.length < 1 || t.length > 4) return null; const [a, b = a, c = a, d = b] = t; return [a, b, c, d]; };
const SIDES = ["top", "right", "bottom", "left"];
const BORDER_STYLES = /^(none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset)$/;

/** expand shorthands into longhands where that is exact; otherwise keep the shorthand */
function expand(prop, value) {
  const box = { padding: "padding-", margin: "margin-" };
  if (box[prop]) { const s = sides4(value); if (s) return SIDES.map((sd, i) => [box[prop] + sd, s[i]]); }
  if (prop === "inset") { const s = sides4(value); if (s) return SIDES.map((sd, i) => [sd, s[i]]); }
  // logical shorthands → physical sides (the site is left-to-right), so they combine with margin/padding correctly
  const lg = prop.match(/^(margin|padding|inset)-(inline|block)$/);
  if (lg) {
    const t = splitTop(value); const [a, b = a] = t;
    const pre = lg[1] === "inset" ? "" : lg[1] + "-";
    return lg[2] === "inline" ? [[pre + "left", a], [pre + "right", b]] : [[pre + "top", a], [pre + "bottom", b]];
  }
  if (prop === "gap") { const t = splitTop(value); if (t.length <= 2) return [["row-gap", t[0]], ["column-gap", t[1] || t[0]]]; }
  if (prop === "overflow") { const t = splitTop(value); if (t.length <= 2) return [["overflow-x", t[0]], ["overflow-y", t[1] || t[0]]]; }
  if (prop === "border-radius" && !value.includes("/")) {
    const s = sides4(value); if (s) return [["border-top-left-radius", s[0]], ["border-top-right-radius", s[1]], ["border-bottom-right-radius", s[2]], ["border-bottom-left-radius", s[3]]];
  }
  if (["border-width", "border-style", "border-color"].includes(prop)) {
    const s = sides4(value); const kind = prop.split("-")[1];
    if (s) return SIDES.map((sd, i) => [`border-${sd}-${kind}`, s[i]]);
  }
  const bm = prop.match(/^border(?:-(top|right|bottom|left))?$/);
  if (bm) {
    const t = splitTop(value);
    let w = "medium", st = "none", c = "currentcolor", ok = true;
    if (t.length === 1 && (t[0] === "0" || t[0] === "none")) { if (t[0] === "0") w = "0"; }
    else for (const x of t) {
      if (BORDER_STYLES.test(x)) st = x;
      else if (/^-?[\d.]+(px|em|rem)?$/.test(x) || /^(thin|medium|thick)$/.test(x)) w = x;
      else c = x;
    }
    if (t.length > 3) ok = false;
    if (ok) {
      const sd = bm[1] ? [bm[1]] : SIDES;
      return sd.flatMap((s) => [[`border-${s}-width`, w], [`border-${s}-style`, st], [`border-${s}-color`, c]]);
    }
  }
  return [[prop, value]];
}
/** shorthand families: a longhand set after its shorthand must win even though Tailwind may order it first */
const FAMILY_EXACT = {
  flex: ["flex-grow", "flex-shrink", "flex-basis"],
  outline: ["outline-color", "outline-style", "outline-width"],
  "text-decoration": ["text-decoration-line", "text-decoration-color", "text-decoration-style", "text-decoration-thickness"],
  "list-style": ["list-style-type", "list-style-position", "list-style-image"],
};
const FAMILY = (p0) => {
  const p = p0.replace(/^-webkit-/, ""); // -webkit-mask is the same shorthand as mask
  for (const [f, members] of Object.entries(FAMILY_EXACT)) {
    if (p === f) return { short: f };
    if (members.includes(p)) return { long: f };
  }
  for (const f of ["background", "transition", "animation", "font", "grid-template", "mask", "grid-area", "place-items", "place-content"]) {
    if (p === f) return { short: f };
    if (p.startsWith(f + "-")) return { long: f };
  }
  return null;
};

const TOKENS = { "var(--ink)": "ink", "var(--muted)": "muted", "var(--violet)": "violet", "var(--magenta)": "magenta", "var(--orange)": "orange", "var(--green)": "green", "var(--amber)": "amber", "var(--dark)": "dark", "var(--bg)": "peach", "#fff": "white", "#ffffff": "white", "#FFF": "white", "#FFFFFF": "white" };
const KEYWORDS = {
  display: { flex: "flex", grid: "grid", block: "block", "inline-flex": "inline-flex", "inline-block": "inline-block", "inline-grid": "inline-grid", none: "hidden", inline: "inline", contents: "contents" },
  position: { relative: "relative", absolute: "absolute", fixed: "fixed", sticky: "sticky", static: "static" },
  "flex-direction": { column: "flex-col", row: "flex-row", "column-reverse": "flex-col-reverse", "row-reverse": "flex-row-reverse" },
  "flex-wrap": { wrap: "flex-wrap", nowrap: "flex-nowrap" },
  "align-items": { center: "items-center", "flex-start": "items-start", "flex-end": "items-end", stretch: "items-stretch", baseline: "items-baseline",  },
  "justify-content": { center: "justify-center", "space-between": "justify-between", "flex-start": "justify-start", "flex-end": "justify-end", "space-around": "justify-around", "space-evenly": "justify-evenly",  },
  "align-self": { center: "self-center", "flex-start": "self-start", "flex-end": "self-end", stretch: "self-stretch", auto: "self-auto" },
  "text-align": { left: "text-left", center: "text-center", right: "text-right" },
  "text-transform": { uppercase: "uppercase", lowercase: "lowercase", capitalize: "capitalize", none: "normal-case" },
  "white-space": { nowrap: "whitespace-nowrap", normal: "whitespace-normal", pre: "whitespace-pre", "pre-line": "whitespace-pre-line", "pre-wrap": "whitespace-pre-wrap" },
  "overflow-x": { hidden: "overflow-x-hidden", auto: "overflow-x-auto", visible: "overflow-x-visible", scroll: "overflow-x-scroll", clip: "overflow-x-clip" },
  "overflow-y": { hidden: "overflow-y-hidden", auto: "overflow-y-auto", visible: "overflow-y-visible", scroll: "overflow-y-scroll", clip: "overflow-y-clip" },
  cursor: { pointer: "cursor-pointer", default: "cursor-default", "not-allowed": "cursor-not-allowed", grab: "cursor-grab", text: "cursor-text", grabbing: "cursor-grabbing" },
  "pointer-events": { none: "pointer-events-none", auto: "pointer-events-auto" },
  "user-select": { none: "select-none" },
  "object-fit": { cover: "object-cover", contain: "object-contain" },
  visibility: { visible: "visible", hidden: "invisible" },
  "box-sizing": { "border-box": "box-border" },
  "font-weight": { 300: "font-light", 400: "font-normal", 500: "font-medium", 600: "font-semibold", 700: "font-bold", 800: "font-extrabold", 900: "font-black" },
  "font-style": { italic: "italic", normal: "not-italic" },
  "flex-shrink": { 0: "shrink-0" },
  "flex-grow": { 1: "grow" },
  flex: { none: "flex-none", 1: "flex-1" },
  "font-family": { "var(--display)": "font-display", "var(--font)": "font-sans" },
  "font-variant-numeric": { "tabular-nums": "tabular-nums" },
  isolation: { isolate: "isolate" },
};
const SPACING_PREFIX = {
  "padding-top": "pt", "padding-right": "pr", "padding-bottom": "pb", "padding-left": "pl",
  "margin-top": "mt", "margin-right": "mr", "margin-bottom": "mb", "margin-left": "ml",
  top: "top", right: "right", bottom: "bottom", left: "left",
  width: "w", height: "h", "min-width": "min-w", "max-width": "max-w", "min-height": "min-h", "max-height": "max-h",
  "row-gap": "gap-y", "column-gap": "gap-x",
};

function arb(v) {
  // a value inside [...]: spaces → _, literal _ → \_, quotes → single, data: URLs made safe without quotes or spaces
  v = v.replace(/url\(\s*(["']?)(data:[^)]*?)\1\s*\)/g, (_, q, u) => "url(" + u.replace(/ /g, "%20").replace(/'/g, "%27").replace(/"/g, "%22") + ")");
  v = v.replace(/"/g, "'").replace(/_/g, "\\_").replace(/\s+/g, "_");
  return v;
}
const imp = (cls, important) => (important ? cls + "!" : cls);

function scaleOrArb(v) {
  const m = v.match(/^(-?)(\d+(?:\.\d+)?)px$/);
  if (m) { const n = +m[2] / 4; if (Number.isInteger(n * 2)) return (m[1] && n ? null : String(n)); }
  if (v === "0") return "0";
  return null;
}
function spacingClass(prefix, v) {
  if (v === "auto" && /^(m[trblxy]?|w|h|top|right|bottom|left|inset.*)$/.test(prefix)) return `${prefix}-auto`;
  if (v === "100%" && /^(w|h|min-w|max-w|min-h|max-h)$/.test(prefix)) return `${prefix}-full`;
  const s = scaleOrArb(v);
  if (s !== null) return `${prefix}-${s}`;
  return `${prefix}-[${arb(v)}]`;
}

/** one property:value → one or more class names (without variants) */
function toClasses(prop, value, important) {
  const v = value.replace(/\s+/g, " ").trim();
  if (prop.startsWith("--")) return [imp(`[${prop}:${arb(v)}]`, important)];
  const kw = KEYWORDS[prop];
  if (kw && Object.prototype.hasOwnProperty.call(kw, v)) return [imp(kw[v], important)];
  if (SPACING_PREFIX[prop] && !/^var\(|^min\(|^max\(|^clamp\(/.test(v)) return [imp(spacingClass(SPACING_PREFIX[prop], v), important)];
  if (prop === "z-index" && /^-?\d+$/.test(v)) return [imp(`z-[${v}]`, important)];
  if (prop === "opacity" && /^[\d.]+$/.test(v)) return [imp(`opacity-[${v}]`, important)];
  if (prop === "font-size" && /^[\d.]+(px|em|rem)$/.test(v)) return [imp(`text-[${v}]`, important)];
  if (prop === "line-height" && /^[\d.]+(px|em|rem)?$/.test(v)) return [imp(`leading-[${v}]`, important)];
  if (prop === "letter-spacing" && /^-?[\d.]+(px|em|rem)$/.test(v)) return [imp(`tracking-[${v}]`, important)];
  if (prop === "color" || prop === "background-color") {
    const p = prop === "color" ? "text" : "bg";
    if (TOKENS[v]) return [imp(`${p}-${TOKENS[v]}`, important)];
    if (/^(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\)|transparent)$/.test(v)) return [imp(v === "transparent" ? `${p}-transparent` : `${p}-[${arb(v)}]`, important)];
  }
  const cm = prop.match(/^border-(top-left|top-right|bottom-right|bottom-left)-radius$/);
  if (cm) {
    const c = { "top-left": "tl", "top-right": "tr", "bottom-right": "br", "bottom-left": "bl" }[cm[1]];
    return [imp(`rounded-${c}-[${arb(v)}]`, important)];
  }
  return [imp(`[${prop}:${arb(v)}]`, important)];
}

/** compress a resolved longhand map into classes (box groups first) */
function emit(map, prefix, afterShort) {
  const out = [];
  // a class that combines several properties must come late if any of them must (set after a shorthand or after `all`)
  const late = (...ks) => (ks.some((k) => afterShort.has(k)) ? "[&]:" : "");
  const allSame = (ds) => ds.every((d) => d && d.value === ds[0].value && d.important === ds[0].important);
  // padding / margin
  for (const [base, short] of [["padding", "p"], ["margin", "m"]]) {
    const ds = SIDES.map((s) => map.get(`${base}-${s}`));
    if (ds.every(Boolean)) {
      SIDES.forEach((s) => map.delete(`${base}-${s}`));
      const L = (i) => late(`${base}-${SIDES[i]}`);
      if (allSame(ds)) out.push(late(...SIDES.map((s) => `${base}-${s}`)) + imp(spacingClass(short, ds[0].value), ds[0].important));
      else if (ds[0].value === ds[2].value && ds[1].value === ds[3].value && ds[0].important === ds[2].important && ds[1].important === ds[3].important) {
        out.push(late(`${base}-top`, `${base}-bottom`) + imp(spacingClass(short + "y", ds[0].value), ds[0].important), late(`${base}-left`, `${base}-right`) + imp(spacingClass(short + "x", ds[1].value), ds[1].important));
      } else SIDES.forEach((s, i) => out.push(L(i) + imp(spacingClass(short + s[0], ds[i].value), ds[i].important)));
    }
  }
  // inset
  { const ds = SIDES.map((s) => map.get(s)); if (ds.every(Boolean) && allSame(ds)) { SIDES.forEach((s) => map.delete(s)); out.push(late(...SIDES) + imp(spacingClass("inset", ds[0].value), ds[0].important)); } }
  // gap
  { const r = map.get("row-gap"), c = map.get("column-gap"); if (r && c && r.value === c.value && r.important === c.important) { map.delete("row-gap"); map.delete("column-gap"); out.push(late("row-gap", "column-gap") + imp(spacingClass("gap", r.value), r.important)); } }
  // overflow
  { const x = map.get("overflow-x"), y = map.get("overflow-y"); if (x && y && x.value === y.value && x.important === y.important && ["hidden", "auto", "visible", "scroll", "clip"].includes(x.value)) { map.delete("overflow-x"); map.delete("overflow-y"); out.push(late("overflow-x", "overflow-y") + imp(`overflow-${x.value}`, x.important)); } }
  // width = height → size
  { const w = map.get("width"), h = map.get("height"); if (w && h && w.value === h.value && w.important === h.important && !/^var\(/.test(w.value)) { map.delete("width"); map.delete("height"); out.push(late("width", "height") + imp(spacingClass("size", w.value), w.important)); } }
  // radius
  { const ks = ["border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius"]; const ds = ks.map((k) => map.get(k)); if (ds.every(Boolean) && allSame(ds)) { ks.forEach((k) => map.delete(k)); out.push(late(...ks) + imp(`rounded-[${arb(ds[0].value)}]`, ds[0].important)); } }
  // borders: all four sides the same → one arbitrary property per part (no Tailwind side effects)
  for (const kind of ["width", "style", "color"]) {
    const ks = SIDES.map((s) => `border-${s}-${kind}`); const ds = ks.map((k) => map.get(k));
    if (ds.every(Boolean) && allSame(ds)) { ks.forEach((k) => map.delete(k)); out.push(late(...ks) + imp(`[border-${kind}:${arb(ds[0].value)}]`, ds[0].important)); }
  }
  for (const [p, d] of map) {
    const cls = toClasses(p, d.value, d.important);
    // a longhand that follows its shorthand: the extra [&] makes it come later in the CSS, so it still wins
    out.push(...(afterShort.has(p) ? cls.map((c) => "[&]:" + c) : cls));
  }
  return out.map((c) => prefix + c);
}

/* ---------------------------------------------------------------- per element: collect, resolve, emit */
const PRI = (d) => [d.important ? 1 : 0, ...d.spec, d.order];
const cmpPri = (x, y) => { for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

function resolve(entries) {
  // entries: [{prop, value, important, spec, order}] all in one context → ordered Map of longhands, set of longhands after their shorthand
  entries.sort((a, b) => cmpPri(PRI(a), PRI(b)));
  const map = new Map(); const afterShort = new Set();
  for (const d of entries) {
    for (const [p, v] of expand(d.prop, d.value)) {
      const prev = map.get(p);
      if (prev && prev.important && !d.important) continue;
      const fam = FAMILY(p);
      if (fam && fam.short) { for (const k of [...map.keys()]) { const f2 = FAMILY(k); if (f2 && f2.long === fam.short) { map.delete(k); afterShort.delete(k); } } }
      map.delete(p);
      map.set(p, { value: v, important: d.important, pri: PRI(d) });
      if (fam && fam.long && (map.has(fam.long) || map.has("-webkit-" + fam.long))) afterShort.add(p); else afterShort.delete(p);
      // `all` resets every property: anything set after it must also come after it in the CSS
      if (p === "all") { for (const k of [...map.keys()]) if (k !== "all" && !k.startsWith("--")) { map.delete(k); afterShort.delete(k); } }
      else if (map.has("all") && !p.startsWith("--")) afterShort.add(p);
    }
  }
  // a -webkit- copy next to the standard property: modern browsers read the standard one; keeping both lets Tailwind's
  // property order decide (e.g. -webkit-mask-composite:xor would override mask-composite:exclude)
  for (const p of [...map.keys()]) if (p.startsWith("-webkit-") && map.has(p.slice(8))) { map.delete(p); afterShort.delete(p); }
  return { map, afterShort };
}

function convertDoc($, scope, mode, opts = {}) {
  // scope: cheerio root to search in; returns Map(element → [classes])
  const hits = new Map(); // el → Map(groupKey → {pseudo, variant, media, entries})
  for (const rule of rules) {
    const an = rule.an?.[mode] || ((rule.an ||= {})[mode] = analyse(rule, mode));
    if (an.universal) continue;
    let els;
    try { els = scope.find(an.staticSel).toArray(); if (scope.is && scope.is(an.staticSel)) els.unshift(scope.get(0)); }
    catch { warn(`selector not understood: ${rule.sel} → ${an.staticSel}`); continue; }
    if (opts.filter) els = els.filter(opts.filter);
    if (!els.length) continue;
    rule.matched += els.length;
    for (const el of els) {
      const g = hits.get(el) || new Map(); hits.set(el, g);
      const key = rule.media + "|" + an.variant + "|" + an.pseudoEl;
      const grp = g.get(key) || { media: rule.media, variant: an.variant, pseudo: an.pseudoEl, entries: [] };
      g.set(key, grp);
      for (const d of rule.decls) grp.entries.push({ ...d, spec: rule.spec, order: rule.order });
    }
  }
  const result = new Map();
  for (const [el, groups] of hits) {
    // resolve each group; the base groups (no media, no variant) per pseudo-element
    const resolved = new Map();
    for (const [key, grp] of groups) resolved.set(key, { grp, ...resolve(grp.entries) });
    for (const r of resolved.values()) {
      const { grp, map } = r;
      if (grp.variant || grp.media) {
        // drop a state declaration the base style beats anyway (higher priority in the original CSS)
        const base = resolved.get("||" + grp.pseudo);
        if (base) for (const [p, d] of [...map]) { const b = base.map.get(p); if (b && cmpPri(b.pri, d.pri) > 0) map.delete(p); }
      }
    }
    // Two conditions that set the same property (e.g. [&.is-on] and [&.is-left] both set transform): Tailwind orders
    // them its own way, so the one that won in the original CSS gets a stronger selector (&& = the class twice).
    const bump = new Map();
    {
      const byProp = new Map();
      for (const r of resolved.values()) if (r.grp.variant) for (const p of r.map.keys()) {
        const k = r.grp.media + "|" + r.grp.pseudo + "|" + p;
        if (!byProp.has(k)) byProp.set(k, []);
        byProp.get(k).push(r);
      }
      const clash = new Set();
      for (const list of byProp.values()) if (list.length > 1) list.forEach((r) => clash.add(r));
      const top = (r) => { let best = null; for (const [p, d] of r.map) if (byProp.get(r.grp.media + "|" + r.grp.pseudo + "|" + p).length > 1 && (!best || cmpPri(d.pri, best) > 0)) best = d.pri; return best; };
      [...clash].sort((a, b) => cmpPri(top(a), top(b))).forEach((r, i) => i && bump.set(r, i));
      if (clash.size) report.push(`ORDER ${clash.size} conditions ranked on one element: ${[...clash].map((r) => r.grp.variant).join(" ")}`.slice(0, 300));
    }
    const classes = [];
    for (const r of resolved.values()) {
      const { grp, map, afterShort } = r;
      if (!map.size) continue;
      let variant = grp.variant;
      if (variant && bump.get(r)) {
        if (!variant.startsWith("[")) variant = `[&:${STATE_OF[variant]}]`;
        variant = variant.replace("&", "&".repeat(bump.get(r) + 1));
      }
      // prefix: media, then variant, then pseudo-element
      let prefix = grp.media ? grp.media + ":" : "";
      let pseudoNamed = "";
      if (grp.pseudo) {
        const baseHasContent = resolved.get("||" + grp.pseudo)?.map.has("content");
        if ((grp.pseudo === "before" || grp.pseudo === "after") && baseHasContent) pseudoNamed = grp.pseudo + ":";
        else if (grp.pseudo === "placeholder") pseudoNamed = "placeholder:";
        else if (grp.pseudo === "backdrop") pseudoNamed = "backdrop:";
      }
      if (variant) {
        if (grp.pseudo && !pseudoNamed) {
          // put the pseudo-element inside the arbitrary variant
          const v = variant.startsWith("[") ? variant.slice(0, -1) + "::" + grp.pseudo + "]" : `[&:${STATE_OF[variant]}::${grp.pseudo}]`;
          prefix += arb(v.slice(1, -1)).replace(/^/, "[") + "]:";
        } else prefix += (variant.startsWith("[") ? "[" + arb(variant.slice(1, -1)) + "]" : variant) + ":" + pseudoNamed;
      } else if (grp.pseudo) prefix += pseudoNamed || `[&::${grp.pseudo}]:`;
      // content inside before:/after: must use content-[…] so Tailwind's own content variable carries it
      if (pseudoNamed && map.has("content")) {
        const c = map.get("content"); map.delete("content");
        classes.push(prefix + imp(c.value === "none" ? "content-none" : `content-[${arb(c.value)}]`, c.important));
      }
      classes.push(...emit(map, prefix, afterShort));
    }
    result.set(el, classes);
  }
  return result;
}
const STATE_OF = { hover: "hover", focus: "focus", "focus-visible": "focus-visible", "focus-within": "focus-within", active: "active", disabled: "disabled", checked: "checked", first: "first-child", last: "last-child", "placeholder-shown": "placeholder-shown" };

/* ---------------------------------------------------------------- pages */
const LOAD = { xml: { xmlMode: false, decodeEntities: false, lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true } };
const pages = JSON.parse(rd("content/pages.json")).filter((p) => !p.converted && p.slug !== "404");
const navHtml = rd("content/chrome/nav.html"), footHtml = rd("content/chrome/foot.html");
const addClasses = ($, el, cls) => {
  if (!cls.length) return;
  const cur = ($(el).attr("class") || "").trim();
  $(el).attr("class", (cur ? cur + " " : "") + [...new Set(cls)].join(" "));
};

const chromeResults = { nav: null, foot: null };
const stats = [];
for (const page of pages) {
  const frag = rd(`content/pages/${page.slug}.html`);
  const html = `<div id="ih-page" class="${page.pageClass}">${frag.replace("<!--IH:NAV-->", navHtml).replace("<!--IH:FOOT-->", footHtml)}</div>`;
  const $ = cheerio.load(html, LOAD, false);
  const wrap = $("#ih-page");
  const inChrome = (el) => $(el).closest("header.nav, footer.foot").length > 0;
  // the page itself (chrome excluded), with its page class taken as given
  const res = convertDoc($, wrap, "page", { filter: (el) => !inChrome(el) && el !== wrap.get(0) });
  // the header and footer: page classes kept as conditions, so one copy works on every page
  const resC = convertDoc($, wrap, "chrome", { filter: (el) => inChrome(el) });
  for (const [name, sel] of [["nav", "header.nav"], ["foot", "footer.foot"]]) {
    const els = $(sel).find("*").addBack().toArray();
    const sig = els.map((el) => (resC.get(el) || []).join(" "));
    if (!chromeResults[name]) chromeResults[name] = { sig, from: page.slug };
    else if (chromeResults[name].sig.join("\n") !== sig.join("\n")) {
      // keep the richest version and note the page
      const a = chromeResults[name].sig.join(" ").length, b = sig.join(" ").length;
      warn(`${name} classes differ between ${chromeResults[name].from} and ${page.slug}`);
      if (b > a) chromeResults[name] = { sig, from: page.slug };
    }
  }
  let n = 0;
  for (const [el, cls] of res) { addClasses($, el, cls); n += cls.length; }
  // back to placeholders
  $("header.nav").replaceWith("<!--IH:NAV-->");
  $("footer.foot").replaceWith("<!--IH:FOOT-->");
  wr(`content/tw/pages/${page.slug}.html`, wrap.html().trim() + "\n");
  stats.push(`${page.route.padEnd(20)} ${String(res.size).padStart(5)} elements  ${String(n).padStart(6)} classes`);
}
// write the shared header/footer
for (const [name, file, sel] of [["nav", "nav.html", "header.nav"], ["foot", "foot.html", "footer.foot"]]) {
  const $ = cheerio.load(name === "nav" ? navHtml : footHtml, LOAD, false);
  const els = $(sel).find("*").addBack().toArray();
  els.forEach((el, i) => { const cls = chromeResults[name].sig[i]; if (cls) addClasses($, el, cls.split(" ")); });
  wr(`content/tw/chrome/${file}`, $.html().trim() + "\n");
}
// the hero frame for React pages (404 / Thank You): same classes as a hero section on a page-hosting page
{
  const $ = cheerio.load(`<div id="ih-page" class="page-hosting page-mini"><section class="hero" id="top"></section></div>`, LOAD, false);
  const res = convertDoc($, $("#ih-page"), "page", { filter: (el) => el !== $("#ih-page").get(0) });
  wr("content/tw/frame.json", JSON.stringify({ hero: ["hero", ...(res.get($("section").get(0)) || [])].join(" ") }, null, 2) + "\n");
}

/* ---------------------------------------------------------------- what stays CSS */
const keptRules = [];
const seen = new Set();
for (const r of rules) {
  const an = r.an?.page || analyse(r, "page");
  const madeByScript = an.allClasses.some((c) => /^\.[a-zA-Z]/.test(c) && JS_MADE.has(c.slice(1).replace(/[^a-zA-Z0-9_-].*$/, "")) && !TOGGLED.has(c.slice(1)));
  if ((r.matched === 0 || madeByScript || an.universal) && !seen.has(r.src + "@" + r.order)) {
    seen.add(r.src + "@" + r.order);
    const body = r.decls.map((d) => `${d.prop}:${d.value}${d.important ? " !important" : ""}`).join(";");
    const text = `${r.src}{${body}}`;
    keptRules.push(r.media ? `@media (prefers-reduced-motion: reduce){${text}}` : text);
  }
}
const legacy = `/* Made by scripts/tw/convert.mjs — do not edit by hand.
   What stays plain CSS after the Tailwind conversion:
   design tokens (:root), @keyframes, @property, element defaults (body, a, button …),
   and rules for elements the site script builds itself (they are not in the page markup). */
${keepCss.join("\n")}

/* ---- rules for elements built by the site script, or not found in any page ---- */
${keptRules.join("\n")}
`;
wr("app/tw-legacy.css", legacy);

const unmatched = rules.filter((r) => r.matched === 0).length;
wr("scripts/tw/report.txt", [
  `rules: ${rules.length} (after splitting :is lists), kept as CSS: ${keptRules.length}, matched nothing: ${unmatched}`,
  ...stats, "", ...report,
].join("\n") + "\n");
console.log(fs.readFileSync(path.join(WEB, "scripts/tw/report.txt"), "utf8").split("\n").slice(0, 40).join("\n"));

/* ---------------------------------------------------------------- states, for the checker
   For each state condition in the CSS (a class the script switches on, or an attribute), the elements that carry it:
   scripts/tw/check.html switches each one on in the original and the converted page and compares the result. */
{
  const states = new Map();
  for (const r of rules) {
    if (r.media) continue;
    for (const cp of compounds(r.sel)) {
      const idents = [], conds = [];
      for (const n of cp.nodes) {
        const t = n.toString().trim();
        if (n.type === "class" && isState(n.value) && HTML_CLASSES.has(n.value) === false && !TOGGLED.has(n.value)) { idents.length = 0; break; }
        if (n.type === "class" && TOGGLED.has(n.value)) conds.push({ cls: n.value });
        else if (n.type === "attribute" && n.attribute !== "class" && n.attribute !== "hidden") conds.push({ attr: n.attribute, value: n.value ?? "" });
        else if (n.type === "pseudo" && PAGE_SCOPE.test(t)) idents.push(t.replace(/^:where\((\.page-[a-z]+)\)$/, "$1"));
        else if (n.type === "tag" || (n.type === "class" && !isState(n.value))) idents.push(t);
      }
      if (!idents.length) continue;
      for (const c of conds) {
        const key = idents.join("") + " " + JSON.stringify(c);
        if (!states.has(key)) states.set(key, { sel: idents.join(""), ...c });
      }
    }
  }
  wr("scripts/tw/states.json", JSON.stringify([...states.values()]));
  console.log("states for the checker:", states.size);
}
