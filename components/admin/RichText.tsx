"use client";

import { useEffect, useRef, useState } from "react";
import { input } from "./ui";

/* A simple rich text editor for the legal pages: headings, text, bold, italic, links, lists, highlight boxes and
   tables. It edits plain HTML; the server cleans it again on save (lib/docs.ts, cleanDocHtml), so whatever is
   pasted in (Word, Google Docs, another website) ends up as the same simple document. */

type Block = "h2" | "h3" | "p" | "blockquote" | "li" | "td" | "";

const ALLOWED = new Set(["h2", "h3", "p", "ul", "ol", "li", "blockquote", "table", "thead", "tbody", "tr", "th", "td", "b", "em", "a", "br", "code", "span"]);
const RENAME: Record<string, string> = { strong: "b", i: "em", h1: "h2", h4: "h3", h5: "h3", h6: "h3", div: "p" };
const DROP = new Set(["script", "style", "svg", "iframe", "object", "embed", "noscript", "template", "meta", "link", "title", "img", "video", "audio", "canvas", "form", "input", "button", "select", "textarea"]);

/** Pasted HTML → the editor's few tags (the server does the full clean-up when saving). */
function cleanPaste(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walk = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return (node.textContent ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);
    if (node.nodeType !== Node.ELEMENT_NODE) return "";
    const el = node as HTMLElement;
    let tag = el.tagName.toLowerCase();
    if (DROP.has(tag)) return "";
    const kids = [...el.childNodes].map(walk).join("");
    const style = (el.getAttribute("style") ?? "").replace(/\s/g, "");
    if (tag === "b" && /font-weight:(normal|400)/.test(style)) return kids; // Google Docs wraps everything in <b style="font-weight:normal">
    tag = RENAME[tag] ?? tag;
    if (tag === "span") {
      const label = ["lg-yes", "lg-no", "lg-free"].find((c) => el.classList.contains(c));
      if (label) return `<span class="${label}">${kids}</span>`;
      let out = kids;
      if (/font-weight:(bold|[6-9]00)/.test(style)) out = `<b>${out}</b>`;
      if (/font-style:italic/.test(style)) out = `<em>${out}</em>`;
      return out;
    }
    if (!ALLOWED.has(tag)) return kids;
    if (tag === "br") return "<br>";
    if (tag === "a") {
      const href = el.getAttribute("href") ?? "";
      return /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(href) ? `<a href="${href.replace(/"/g, "&quot;")}">${kids}</a>` : kids;
    }
    return `<${tag}>${kids}</${tag}>`;
  };
  return [...doc.body.childNodes].map(walk).join("");
}
const textToHtml = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${p.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!).replace(/\n/g, "<br>")}</p>`)
    .join("");

const tool =
  "h-8 px-2.5 rounded-[8px] border-0 bg-transparent font-[inherit] text-[13px] font-semibold text-muted cursor-pointer whitespace-nowrap " +
  "hover:bg-white hover:text-violet disabled:opacity-35 disabled:cursor-default disabled:hover:bg-transparent disabled:hover:text-muted";
const on = "!bg-white !text-violet shadow-[0_1px_3px_rgba(80,40,90,.12)]";
/** A toolbar button; pressing it keeps the cursor in the text. */
function Tool({ label, title, active, disabled, onClick }: { label: string; title?: string; active?: boolean; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" title={title ?? label} className={`${tool} ${active ? on : ""}`} disabled={disabled} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
      {label}
    </button>
  );
}
const sep = <span className="w-px h-5 bg-line mx-1" aria-hidden="true" />;

/* The document's look inside the editor, close to the website's article */
const area =
  "min-h-[560px] px-5 md:px-10 py-8 outline-none text-[16.5px] leading-[1.75] text-[#433D49] bg-white " +
  "[&>*:first-child]:mt-0 [&_h2]:mt-9 [&_h2]:mb-3 [&_h2]:font-display [&_h2]:text-[27px] [&_h2]:leading-[1.25] [&_h2]:tracking-[-.02em] [&_h2]:font-semibold [&_h2]:text-ink " +
  "[&_h3]:mt-7 [&_h3]:mb-2 [&_h3]:font-display [&_h3]:text-[20px] [&_h3]:font-semibold [&_h3]:text-ink " +
  "[&_p]:mt-0 [&_p]:mb-4 [&_ul]:mt-0 [&_ul]:mb-4 [&_ul]:pl-6 [&_ul]:list-disc [&_ol]:mt-0 [&_ol]:mb-4 [&_ol]:pl-6 [&_ol]:list-decimal [&_li]:mb-1.5 [&_li::marker]:text-violet " +
  "[&_b]:font-semibold [&_b]:text-ink [&_a]:text-violet [&_a]:underline [&_code]:px-1.5 [&_code]:rounded-[5px] [&_code]:bg-[#F3ECFF] [&_code]:text-violet [&_code]:text-[14.5px] " +
  "[&_blockquote]:mx-0 [&_blockquote]:mt-0 [&_blockquote]:mb-4 [&_blockquote]:py-3.5 [&_blockquote]:px-5 [&_blockquote]:rounded-[14px] [&_blockquote]:bg-[#FFF6F2] [&_blockquote]:border-l-[3px] [&_blockquote]:border-solid [&_blockquote]:border-y-0 [&_blockquote]:border-r-0 [&_blockquote]:border-[#F08A4B] [&_blockquote]:text-[15.5px] " +
  "[&_table]:w-full [&_table]:mb-5 [&_table]:border-collapse [&_table]:text-[14.5px] [&_th]:text-left [&_th]:bg-[#FFF6F2] [&_th]:text-[12.5px] [&_th]:uppercase [&_th]:tracking-[.05em] [&_th]:text-muted " +
  "[&_th]:px-3.5 [&_th]:py-2.5 [&_td]:px-3.5 [&_td]:py-2.5 [&_th]:border [&_td]:border [&_th]:border-solid [&_td]:border-solid [&_th]:border-[#F0E6E2] [&_td]:border-[#F0E6E2] [&_td]:align-top " +
  "[&_.lg-yes]:px-2 [&_.lg-yes]:rounded-full [&_.lg-yes]:bg-[#E8F7EE] [&_.lg-yes]:text-[#16803C] [&_.lg-no]:px-2 [&_.lg-no]:rounded-full [&_.lg-no]:bg-[#FDECEC] [&_.lg-no]:text-[#C2343B] " +
  "[&_.lg-free]:px-2 [&_.lg-free]:rounded-full [&_.lg-free]:bg-[#F3ECFF] [&_.lg-free]:text-violet";

export function RichText({ value, onChange, version }: { value: string; onChange: (html: string) => void; version: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const saved = useRef<Range | null>(null);
  const [state, setState] = useState<{ block: Block; bold: boolean; italic: boolean; link: boolean; inTable: boolean; inList: boolean }>({
    block: "", bold: false, italic: false, link: false, inTable: false, inList: false,
  });
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");

  // the editor's content is set from outside only on first load and after save / restore (version changes)
  useEffect(() => {
    if (ref.current) ref.current.innerHTML = value || "<p><br></p>";
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version]);

  useEffect(() => {
    document.execCommand("defaultParagraphSeparator", false, "p");
    const read = () => {
      const sel = document.getSelection();
      const node = sel?.anchorNode;
      if (!node || !ref.current?.contains(node)) return;
      const el = (node.nodeType === 1 ? node : node.parentElement) as HTMLElement;
      const block = el.closest("h2, h3, p, blockquote, li, td, th");
      const tag = block?.tagName.toLowerCase();
      setState({
        block: (tag === "th" ? "td" : (tag as Block)) || "",
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        link: !!el.closest("a"),
        inTable: !!el.closest("table"),
        inList: !!el.closest("ul, ol"),
      });
    };
    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, []);

  const changed = () => ref.current && onChange(ref.current.innerHTML);
  const run = (cmd: string, arg?: string) => {
    ref.current?.focus();
    document.execCommand(cmd, false, arg);
    changed();
  };
  const block = (tag: Block) => run("formatBlock", state.block === tag && tag !== "p" ? "p" : tag);

  const cell = () => {
    const n = document.getSelection()?.anchorNode;
    const el = (n?.nodeType === 1 ? n : n?.parentElement) as HTMLElement | null;
    return el?.closest("td, th") as HTMLTableCellElement | null;
  };
  const table = (fn: (c: HTMLTableCellElement, row: HTMLTableRowElement, t: HTMLTableElement) => void) => {
    const c = cell();
    if (!c) return;
    fn(c, c.parentElement as HTMLTableRowElement, c.closest("table")!);
    changed();
  };
  const addRow = () =>
    table((c, row) => {
      const body = row.parentElement!.tagName === "THEAD" ? row.closest("table")!.tBodies[0] ?? row.closest("table")!.createTBody() : row.parentElement!;
      const tr = document.createElement("tr");
      for (let i = 0; i < row.cells.length; i++) tr.appendChild(document.createElement("td")).innerHTML = "<br>";
      if (row.parentElement!.tagName === "THEAD") body.insertBefore(tr, body.firstChild);
      else row.after(tr);
    });
  const removeRow = () => table((c, row, t) => (t.rows.length > 1 ? row.remove() : t.remove()));
  const addColumn = () =>
    table((c, row, t) => {
      const i = c.cellIndex;
      for (const r of t.rows) {
        const n = document.createElement(r.parentElement!.tagName === "THEAD" ? "th" : "td");
        n.innerHTML = "<br>";
        r.cells[i].after(n);
      }
    });
  const removeColumn = () =>
    table((c, row, t) => {
      const i = c.cellIndex;
      if (row.cells.length <= 1) return t.remove();
      for (const r of t.rows) r.cells[i]?.remove();
    });
  const insertTable = () =>
    run(
      "insertHTML",
      "<table><thead><tr><th>Heading</th><th>Heading</th><th>Heading</th></tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td></tr></tbody></table><p><br></p>",
    );

  const openLink = () => {
    const sel = document.getSelection();
    if (!sel || !sel.rangeCount || !ref.current?.contains(sel.anchorNode)) return;
    saved.current = sel.getRangeAt(0).cloneRange();
    const a = (sel.anchorNode?.nodeType === 1 ? (sel.anchorNode as HTMLElement) : sel.anchorNode?.parentElement)?.closest("a");
    setHref(a?.getAttribute("href") ?? "");
    setLinkOpen(true);
  };
  const applyLink = () => {
    const url = href.trim();
    setLinkOpen(false);
    if (!saved.current) return;
    ref.current?.focus();
    const sel = document.getSelection()!;
    sel.removeAllRanges();
    sel.addRange(saved.current);
    if (!url) return run("unlink");
    const ok = /^(https?:\/\/|\/|#|mailto:|tel:)/i.test(url) ? url : /^[\w.+-]+@[\w-]+\.[\w.]+$/.test(url) ? `mailto:${url}` : `https://${url}`;
    if (sel.isCollapsed) run("insertHTML", `<a href="${ok.replace(/"/g, "&quot;")}">${url.replace(/[&<>]/g, "")}</a>`);
    else run("createLink", ok);
  };


  return (
    <div className="rounded-[14px] border-[1.5px] border-solid border-line overflow-clip focus-within:border-violet">
      <div className="sticky top-[var(--bar)] md:top-[calc(var(--bar)+118px)] z-[5] flex md:flex-wrap max-md:overflow-x-auto max-md:*:flex-none items-center gap-1 px-3 py-2 bg-[#FCF8F6] border-b border-solid border-line border-x-0 border-t-0">
        <Tool label="Heading" title="Main heading of a section" active={state.block === "h2"} onClick={() => block("h2")} />
        <Tool label="Subheading" active={state.block === "h3"} onClick={() => block("h3")} />
        <Tool label="Text" title="Normal paragraph" active={state.block === "p"} onClick={() => block("p")} />
        {sep}
        <Tool label="Bold" active={state.bold} onClick={() => run("bold")} />
        <Tool label="Italic" active={state.italic} onClick={() => run("italic")} />
        <Tool label="Link" active={state.link} onClick={openLink} />
        {sep}
        <Tool label="Bullet List" onClick={() => run("insertUnorderedList")} active={state.inList && state.block === "li"} />
        <Tool label="Numbered List" onClick={() => run("insertOrderedList")} />
        <Tool label="Highlight Box" title="An orange box for an important note" active={state.block === "blockquote"} onClick={() => block("blockquote")} />
        {sep}
        <Tool label="Table" title="Insert a table" disabled={state.inTable} onClick={insertTable} />
        {state.inTable && (
          <>
            <Tool label="Add Row" onClick={addRow} />
            <Tool label="Remove Row" onClick={removeRow} />
            <Tool label="Add Column" onClick={addColumn} />
            <Tool label="Remove Column" onClick={removeColumn} />
          </>
        )}
        {sep}
        <Tool label="Clear Formatting" title="Remove bold, italic and links from the selected text" onClick={() => { run("removeFormat"); run("unlink"); }} />
        <Tool label="Undo" onClick={() => run("undo")} />
        <Tool label="Redo" onClick={() => run("redo")} />
      </div>
      {linkOpen && (
        <div className="flex items-center gap-2 px-3 py-2.5 bg-white border-b border-solid border-line border-x-0 border-t-0">
          <input
            autoFocus
            className={`${input} h-9 flex-1`}
            value={href}
            onChange={(e) => setHref(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                applyLink();
              }
              if (e.key === "Escape") setLinkOpen(false);
            }}
            placeholder="Link address: /contact, https://… or an email address"
          />
          <button type="button" className={`${tool} !text-violet`} onClick={applyLink}>{href.trim() ? "Save Link" : "Remove Link"}</button>
          <button type="button" className={tool} onClick={() => setLinkOpen(false)}>Cancel</button>
        </div>
      )}
      <div
        ref={ref}
        className={area}
        contentEditable
        suppressContentEditableWarning
        spellCheck
        role="textbox"
        aria-multiline="true"
        aria-label="Policy text"
        onInput={changed}
        onPaste={(e) => {
          e.preventDefault();
          const html = e.clipboardData.getData("text/html");
          const out = html ? cleanPaste(html) : textToHtml(e.clipboardData.getData("text/plain"));
          if (out) run("insertHTML", out);
        }}
        onDrop={(e) => e.preventDefault()}
      />
    </div>
  );
}
