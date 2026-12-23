"use client";

import { useState, useTransition } from "react";
import { restoreDocAction, saveDocAction } from "@/app/admin/(panel)/pages/doc-actions";
import { RichText } from "./RichText";
import { btn, card, help, input, label, textarea, saveBar, SaveNotice, stickyHead } from "./ui";
import { useUnsaved } from "./useUnsaved";

type Doc = { title: string; intro: string; date: string; body: string };
type Seo = { title: string; description: string; defaultTitle: string; defaultDescription: string };

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/* The editor for a legal page (Terms, Privacy, Refund, Cookie): like a blog post — a title, a short intro, the
   "Last Updated" date and the policy text in a rich text editor — plus the Google Search title and description. */
export function DocEditor({ page, route, initial, seo }: { page: string; route: string; initial: Doc & { changed: boolean }; seo: Seo }) {
  const [base, setBase] = useState<Doc & { changed: boolean }>(initial);
  const [f, setF] = useState<Doc>(initial);
  const [dateTouched, setDateTouched] = useState(false);
  const [version, setVersion] = useState(0); // bumps when the editor's text is replaced (after save or restore)
  const [seoBase, setSeoBase] = useState({ title: seo.title, description: seo.description });
  const [seoValues, setSeoValues] = useState({ title: seo.title, description: seo.description });
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();

  const set = <K extends keyof Doc>(k: K, v: Doc[K]) => setF((x) => ({ ...x, [k]: v }));
  const textDirty = f.title !== base.title || f.intro !== base.intro || f.body !== base.body;
  const seoDirty = seoValues.title !== seoBase.title || seoValues.description !== seoBase.description;
  const dirty = textDirty || f.date !== base.date || seoDirty;
  useUnsaved(dirty);

  function apply(r: { ok?: string; error?: string; doc?: Doc & { changed: boolean } }, seoNow = seoValues) {
    setMsg(r);
    if (!r.doc) return;
    setBase(r.doc);
    setF(r.doc);
    setDateTouched(false);
    setVersion((v) => v + 1);
    setSeoBase(seoNow);
  }
  function save() {
    // a change to the text moves "Last Updated" to today, unless a date was picked by hand
    const doc = textDirty && !dateTouched ? { ...f, date: today() } : f;
    start(async () => apply(await saveDocAction(page, doc, seoValues)));
  }
  function restore() {
    if (!confirm("Put the original text of this page back? Your changes to the title, intro, date and policy text will be lost.")) return;
    start(async () => apply(await restoreDocAction(page), seoBase));
  }

  return (
    <>
      <div className={stickyHead}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:flex-nowrap">
          <div className="min-w-0">
            <a href="/admin/pages" className="text-[13px] font-semibold text-muted hover:text-violet">← All Pages</a>
            <h1 className="mt-1.5 mb-0 font-display text-[26px] md:text-[30px] leading-[1.1] font-bold tracking-[-0.025em] truncate">{f.title || "Untitled Page"}</h1>
          </div>
          <div className={saveBar}>
            {base.changed && <button type="button" className={btn.secondary} disabled={pending} onClick={restore}>Restore Original</button>}
            <a href={route} target="_blank" rel="noopener" className={btn.secondary}>View Page ↗</a>
            <button type="button" className={btn.primary} disabled={pending || !dirty} onClick={save}>{pending ? "Saving…" : dirty ? "Save Changes" : "Saved"}</button>
          </div>
        </div>
        <SaveNotice msg={msg} />
      </div>

      <div className="grid grid-cols-1 gap-6">
        <section className={`${card} p-5 md:p-7 grid md:grid-cols-[minmax(0,1fr)_260px] gap-x-6 gap-y-5`}>
          <div>
            <label htmlFor="d-title" className={label}>Page Title</label>
            <input id="d-title" className={`${input} h-13 text-[19px] font-semibold`} value={f.title} onChange={(e) => set("title", e.target.value)} />
          </div>
          <div>
            <label htmlFor="d-date" className={label}>Last Updated</label>
            <input id="d-date" type="date" className={`${input} h-13`} value={f.date} onChange={(e) => {
              set("date", e.target.value);
              setDateTouched(true);
            }} />
          </div>
          <div className="max-md:order-2">
            <label htmlFor="d-intro" className={label}>Short Intro</label>
            <textarea id="d-intro" rows={2} className={textarea.replace("min-h-24", "min-h-18")} value={f.intro} onChange={(e) => set("intro", e.target.value)} />
            <p className={help}>Shown under the title.</p>
          </div>
          <p className={`${help} self-start max-md:order-1 max-md:-mt-3 md:mt-7`}>When you change the text, this moves to today’s date on save, unless you pick a date yourself.</p>
        </section>

        <section className={`${card} overflow-visible`}>
          <div className="px-5 md:px-7 pt-5 md:pt-6 pb-4">
            <h2 className="m-0 font-display text-[21px] font-bold">Policy Text</h2>
            <p className="mt-1 mb-0 text-[14px] text-muted">
              Type straight into the page below. Select text and use the buttons to make a heading, bold text, a link, a list or a highlight box; put the cursor in a
              table to add or remove rows and columns. You can paste from Word or Google Docs: headings, lists and bold text are kept.
            </p>
          </div>
          <div className="px-3 md:px-7 pb-3 md:pb-7">
            <RichText value={f.body} version={version} onChange={(html) => set("body", html)} />
          </div>
        </section>

        <section className={`${card} p-5 md:p-7`}>
          <h2 className="m-0 font-display text-[21px] font-bold">Google Search</h2>
          <p className="mt-1 mb-6 text-[14px] text-muted">The title shown in the browser tab and in Google results, and the short description under it.</p>
          <div className="grid gap-5">
            <div>
              <label className={label} htmlFor="seo-title">Search Title <span className="font-normal text-muted">({seoValues.title.length}/60 recommended)</span></label>
              <input id="seo-title" className={input} value={seoValues.title} onChange={(e) => setSeoValues((s) => ({ ...s, title: e.target.value }))} />
            </div>
            <div>
              <label className={label} htmlFor="seo-desc">Description <span className="font-normal text-muted">({seoValues.description.length}/160 recommended)</span></label>
              <textarea id="seo-desc" rows={2} className={textarea.replace("min-h-24", "min-h-18")} value={seoValues.description} onChange={(e) => setSeoValues((s) => ({ ...s, description: e.target.value }))} />
            </div>
            {(seoValues.title !== seo.defaultTitle || seoValues.description !== seo.defaultDescription) && (
              <div>
                <button type="button" className={btn.small} onClick={() => setSeoValues({ title: seo.defaultTitle, description: seo.defaultDescription })}>Restore Original</button>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
