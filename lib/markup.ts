import * as cheerio from "cheerio";
import type { AnyNode, Element, Text } from "domhandler";

/* Helpers for changing page markup that is loaded with cheerio without decoding entities (so untouched parts of a
   page come out exactly as they went in). Used by lib/lists.ts and lib/site-parts.ts. */

export const LOAD = { xml: { xmlMode: false, decodeEntities: false, lowerCaseAttributeNames: false, lowerCaseTags: false, recognizeSelfClosing: true } };

/* ---------------------------------------------------------------- small helpers */

export const decode = (raw: string) => cheerio.load(`<i>${raw}</i>`, null, false)("i").text();
export const encode = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const encodeAttr = (s: string) => encode(s).replace(/"/g, "&quot;");
export const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
export const attr = (el: cheerio.Cheerio<AnyNode>, name: string) => decode(el.attr(name) ?? "");
export const setAttr = (el: cheerio.Cheerio<AnyNode>, name: string, value: string) => {
  if (attr(el, name) !== value || el.attr(name) === undefined) el.attr(name, encodeAttr(value));
};
export const ownTexts = (el: AnyNode | undefined) =>
  el && "children" in el ? (el.children.filter((c) => c.type === "text" && (c as Text).data.trim()) as Text[]) : [];

/** The element's own text (not its children's), tidied. */
export function own(el: cheerio.Cheerio<AnyNode>): string {
  return tidy(decode(ownTexts(el.get(0)).map((t) => t.data).join(" ")));
}
/** Replaces the element's own text, keeping the spaces around it (they separate it from icons next to it). */
export function setOwn(el: cheerio.Cheerio<AnyNode>, value: string) {
  const node = el.get(0);
  if (!node || own(el) === value) return;
  const texts = ownTexts(node);
  if (!texts.length) {
    el.prepend(encode(value));
    return;
  }
  const t = texts[0];
  t.data = t.data.match(/^\s*/)![0] + encode(value) + t.data.match(/\s*$/)![0];
  for (const x of texts.slice(1)) x.data = "";
}
export const fresh = <T extends AnyNode>(el: cheerio.Cheerio<T>) => {
  el.find("[data-e]").removeAttr("data-e");
  el.filter("[data-e]").removeAttr("data-e");
  return el;
};
export const safeUrl = (u: string) => /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(u.trim());

/** Puts `news` where `olds` are, keeping the line breaks between them as they were. */
export function replaceSeries($: cheerio.CheerioAPI, olds: AnyNode[], news: AnyNode[]) {
  const gap = olds[1]?.prev?.type === "text" && !(olds[1].prev as Text).data.trim() ? (olds[1].prev as Text).data : "";
  const n = Math.min(olds.length, news.length);
  for (let i = 0; i < n; i++) $(olds[i]).replaceWith(news[i] as Element);
  for (let i = n; i < olds.length; i++) {
    const before = olds[i].prev;
    if (before?.type === "text" && !(before as Text).data.trim()) $(before).remove();
    $(olds[i]).remove();
  }
  let last = news[n - 1];
  for (let i = n; i < news.length && last; i++) {
    $(last).after(news[i] as Element);
    if (gap) $(last).after(gap);
    last = news[i];
  }
}

