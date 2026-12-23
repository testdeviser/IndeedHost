"use client";

import { useState, useTransition } from "react";
import { restoreParts, saveParts } from "@/app/admin/(panel)/header-footer/actions";
import type { FooterData, HeaderData, Link } from "@/lib/site-parts";
import { ImagePicker } from "./ImagePicker";
import { btn, card, help, input, label, saveBar, SaveNotice, stickyHead } from "./ui";
import { useUnsaved } from "./useUnsaved";

type PartOf<T> = { data: T; original: T; changed: boolean };
type Props = { header: PartOf<HeaderData>; footer: PartOf<FooterData>; pages: { route: string; name: string }[]; mark: string };

const SECTIONS = [
  { id: "logo", part: "header", title: "Logo", about: "Your logo picture, or the text logo" },
  { id: "menu", part: "header", title: "Main Menu", about: "The links across the top" },
  { id: "buttons", part: "header", title: "Header Buttons", about: "Primary and secondary button" },
  { id: "currency", part: "header", title: "Currency Menu", about: "Text in the region and currency list" },
  { id: "intro", part: "footer", title: "Footer Text", about: "Heading, short text and status" },
  { id: "links", part: "footer", title: "Footer Menu", about: "The link columns" },
  { id: "bottom", part: "footer", title: "Footer Bottom", about: "Payments title, hours, copyright" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The header and footer, edited section by section: logo, menus and their texts (shown on every page). */
export function SitePartsEditor({ header, footer, pages, mark }: Props) {
  const [h, setH] = useState(header.data);
  const [f, setF] = useState(footer.data);
  const [base, setBase] = useState({ header: header.data, footer: footer.data });
  const [changed, setChanged] = useState({ header: header.changed, footer: footer.changed });
  const [at, setAt] = useState<SectionId>("logo");
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>();
  const [pending, startSaving] = useTransition();
  const dirty = { header: !same(h, base.header), footer: !same(f, base.footer) };
  const anyDirty = dirty.header || dirty.footer;

  useUnsaved(anyDirty);

  function save() {
    setMsg(undefined);
    startSaving(async () => {
      const res = await saveParts({ ...(dirty.header ? { header: h } : {}), ...(dirty.footer ? { footer: f } : {}) });
      setMsg(res);
      if (res.ok) {
        setBase({ header: h, footer: f });
        setChanged((c) => ({ header: c.header || dirty.header, footer: c.footer || dirty.footer }));
      }
    });
  }
  function restore(part: "header" | "footer") {
    if (!confirm(`Put the ${part} back as it was originally? Every change you saved to it is removed.`)) return;
    setMsg(undefined);
    startSaving(async () => {
      const res = await restoreParts(part);
      if (part === "header") setH(header.original);
      else setF(footer.original);
      setBase((b) => ({ ...b, [part]: part === "header" ? header.original : footer.original }));
      setChanged((c) => ({ ...c, [part]: false }));
      setMsg(res);
    });
  }
  const section = SECTIONS.find((s) => s.id === at)!;

  return (
    <>
      <div className={stickyHead}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:flex-nowrap">
          <div>
            <h1 className="m-0 font-display text-[26px] md:text-[30px] leading-[1.1] font-bold tracking-[-0.025em]">Header &amp; Footer</h1>
            <p className="mt-1.5 mb-0 text-[14.5px] text-muted">Shown on every page of the website.</p>
          </div>
          <div className={saveBar}>
            <a href="/" target="_blank" rel="noopener" className={btn.secondary}>View Website ↗</a>
            <button type="button" className={btn.primary} disabled={!anyDirty || pending} onClick={save}>{pending ? "Saving…" : anyDirty ? "Save Changes" : "Saved"}</button>
          </div>
        </div>
        <SaveNotice msg={msg} />
      </div>

      <datalist id="site-pages">
        {pages.map((p) => <option key={p.route} value={p.route}>{p.name}</option>)}
      </datalist>

      <div className="grid grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)] gap-4 md:gap-6 xl:gap-8 items-start">
        <nav className="sticky md:top-[160px] md:grid gap-1 min-w-0 max-md:top-0 max-md:z-10 max-md:flex max-md:gap-2 max-md:overflow-x-auto max-md:-mx-[var(--px)] max-md:px-[var(--px)] max-md:py-2.5 max-md:bg-a-page max-md:[scrollbar-width:none]" aria-label="Sections">
          {(["header", "footer"] as const).map((part) => (
            <div key={part} className="md:mb-3 max-md:flex max-md:flex-none max-md:gap-2">
              <p className="max-md:hidden mt-0 mb-1.5 px-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">{part === "header" ? "Header" : "Footer"}</p>
              {SECTIONS.filter((s) => s.part === part).map((s) => (
                <button key={s.id} type="button" onClick={() => setAt(s.id)} aria-current={at === s.id ? "true" : undefined}
                  className={`md:w-full max-md:whitespace-nowrap block text-left px-3 py-2.5 rounded-[10px] border-0 font-[inherit] cursor-pointer ${at === s.id ? "bg-a-surface shadow-[0_4px_14px_rgba(80,40,90,.08)]" : "bg-transparent max-md:bg-a-surface/60 hover:bg-a-surface/60"}`}>
                  <b className={`block text-[14.5px] font-semibold ${at === s.id ? "text-violet" : "text-ink"}`}>{s.title}</b>
                  <small className="block text-[12.5px] text-muted">{s.about}</small>
                </button>
              ))}
              {changed[part] && (
                <button type="button" className="mt-1 px-3 whitespace-nowrap border-0 bg-transparent p-0 font-[inherit] text-[12.5px] font-semibold text-muted cursor-pointer hover:text-magenta" onClick={() => restore(part)}>
                  Restore Original {part === "header" ? "Header" : "Footer"}
                </button>
              )}
            </div>
          ))}
        </nav>

        <section className={`${card} p-5 md:p-7 min-w-0`}>
          <h2 className="m-0 font-display text-[21px] font-bold">{section.title}</h2>
          <p className="mt-1 mb-6 text-[14px] text-muted">{section.about}.</p>

          {at === "logo" && (
            <div className="grid grid-cols-1 gap-6">
              <div className="adm-light rounded-[14px] border border-dashed border-line bg-a-soft px-6 max-[359px]:px-4 py-5">
                <p className="mt-0 mb-3 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted">How It Looks</p>
                {h.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element -- a preview of any address, including uploads
                  <img src={h.logo} alt="" className="block h-11.5 w-auto max-w-[220px] object-contain" />
                ) : (
                  <span className="flex items-center gap-3">
                    <span className="size-11.5 max-[359px]:size-9 flex-none rounded-[13px] bg-grad text-white grid place-items-center [&_svg]:size-6" dangerouslySetInnerHTML={{ __html: mark }} />
                    <span className="font-display font-bold text-[22px] tracking-[-.02em] text-ink">
                      {h.logoText}<span className="bg-grad bg-clip-text text-transparent">{h.logoAccent}</span>
                    </span>
                  </span>
                )}
              </div>
              <Field label="Logo Picture" note="Upload your logo (PNG with a clear background works best; it is shown 46px tall). Remove it to show the text logo.">
                <ImagePicker removable value={h.logo} onChange={(v) => setH({ ...h, logo: v })} />
              </Field>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Text Logo" note="Shown when there is no logo picture.">
                  <input className={input} value={h.logoText} onChange={(e) => setH({ ...h, logoText: e.target.value })} />
                </Field>
                <Field label="Text Logo (Coloured Part)" note="Shown after it, in the brand gradient.">
                  <input className={input} value={h.logoAccent} onChange={(e) => setH({ ...h, logoAccent: e.target.value })} />
                </Field>
              </div>
            </div>
          )}

          {at === "menu" && <Links links={h.menu} max={8} noun="Menu Link" onChange={(menu) => setH({ ...h, menu })} />}

          {at === "buttons" && (
            <div className="grid grid-cols-1 gap-6">
              <LinkFields title="Primary Button" note="The gradient button at the right (Get Started)." value={h.cta} onChange={(cta) => setH({ ...h, cta })} />
              <LinkFields title="Secondary Button" note="The link with the person icon, next to it (Client Portal)." value={h.portal} onChange={(portal) => setH({ ...h, portal })} />
            </div>
          )}

          {at === "currency" && (
            <div className="grid grid-cols-1 gap-5">
              <Field label="List Title">
                <input className={input} value={h.currencyTitle} onChange={(e) => setH({ ...h, currencyTitle: e.target.value })} />
              </Field>
              {h.regions.map((r, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <Field label={`Region ${i + 1}`}>
                    <input className={input} value={r.name} onChange={(e) => setH({ ...h, regions: h.regions.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
                  </Field>
                  <Field label={`Region ${i + 1} Note`}>
                    <input className={input} value={r.note} onChange={(e) => setH({ ...h, regions: h.regions.map((x, j) => (j === i ? { ...x, note: e.target.value } : x)) })} />
                  </Field>
                </div>
              ))}
              <p className={help}>Prices are converted for each currency on the website; only these names can be changed here.</p>
            </div>
          )}

          {at === "intro" && (
            <div className="grid grid-cols-1 gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Heading">
                  <input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
                </Field>
                <Field label="Heading (Coloured Part)" note="Shown after the heading, in the brand gradient.">
                  <input className={input} value={f.titleAccent} onChange={(e) => setF({ ...f, titleAccent: e.target.value })} />
                </Field>
              </div>
              <Field label="Short Text">
                <textarea className={input.replace("h-11", "min-h-20 py-2.5 leading-[1.5] resize-y")} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
              </Field>
              <Field label="Status Text" note="The line with the green dot.">
                <input className={input} value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} />
              </Field>
            </div>
          )}

          {at === "links" && (
            <div className="grid grid-cols-1 gap-5">
              {f.columns.map((c, i) => {
                const setCol = (col: typeof c) => setF({ ...f, columns: f.columns.map((x, j) => (j === i ? col : x)) });
                return (
                  <div key={i} className="rounded-[14px] border border-solid border-line bg-a-tint p-4 md:p-5">
                    <div className="flex flex-wrap items-end gap-3 mb-4">
                      <div className="flex-1 max-xl:basis-full">
                        <Field label={`Column ${i + 1} Title`}>
                          <input className={input} value={c.title} onChange={(e) => setCol({ ...c, title: e.target.value })} />
                        </Field>
                      </div>
                      <button type="button" className={btn.small} disabled={i === 0} aria-label="Move column left" onClick={() => setF({ ...f, columns: swap(f.columns, i, i - 1) })}>←</button>
                      <button type="button" className={btn.small} disabled={i === f.columns.length - 1} aria-label="Move column right" onClick={() => setF({ ...f, columns: swap(f.columns, i, i + 1) })}>→</button>
                      <button type="button" className={btn.small} disabled={f.columns.length === 1}
                        onClick={() => confirm(`Remove the “${c.title}” column and its links?`) && setF({ ...f, columns: f.columns.filter((_, j) => j !== i) })}>Remove Column</button>
                    </div>
                    <Links links={c.links} max={10} noun="Link" onChange={(links) => setCol({ ...c, links })} />
                  </div>
                );
              })}
              {f.columns.length < 5 && (
                <div>
                  <button type="button" className={btn.secondary} onClick={() => setF({ ...f, columns: [...f.columns, { title: "New Column", links: [{ label: "New Link", href: "/" }] }] })}>+ Add Column</button>
                </div>
              )}
              <p className={help}>The email address and social links are set in <a href="/admin/settings" className="font-semibold text-violet">Site Settings</a>.</p>
            </div>
          )}

          {at === "bottom" && (
            <div className="grid grid-cols-1 gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Field label="Payments Title"><input className={input} value={f.payTitle} onChange={(e) => setF({ ...f, payTitle: e.target.value })} /></Field>
                <Field label="Support Hours"><input className={input} value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
                <Field label="Copyright Line"><input className={input} value={f.copyright} onChange={(e) => setF({ ...f, copyright: e.target.value })} /></Field>
                <Field label="Back to Top Link"><input className={input} value={f.backToTop} onChange={(e) => setF({ ...f, backToTop: e.target.value })} /></Field>
              </div>
              <Field label="Large Word at the Bottom" note="The big faded word under the footer.">
                <input className={input} value={f.bigWord} onChange={(e) => setF({ ...f, bigWord: e.target.value })} />
              </Field>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

function swap<T>(list: T[], i: number, j: number): T[] {
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function Field({ label: text, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className={label}>{text}</span>
      {children}
      {note && <span className={`${help} block`}>{note}</span>}
    </label>
  );
}

function LinkFields({ title, note, value, onChange }: { title: string; note?: string; value: Link; onChange: (l: Link) => void }) {
  return (
    <div>
      <p className="mt-0 mb-3 font-semibold text-[15px]">{title}</p>
      {note && <p className={`${help} -mt-2 mb-3`}>{note}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field label="Button Text"><input className={input} value={value.label} onChange={(e) => onChange({ ...value, label: e.target.value })} /></Field>
        <Field label="Goes To" note="Pick a page or type an address."><input className={input} list="site-pages" value={value.href} onChange={(e) => onChange({ ...value, href: e.target.value })} /></Field>
      </div>
    </div>
  );
}

/** A list of links: text and where it goes, with add, remove and order. */
function Links({ links, max, noun, onChange }: { links: Link[]; max: number; noun: string; onChange: (l: Link[]) => void }) {
  const set = (i: number, l: Link) => onChange(links.map((x, j) => (j === i ? l : x)));
  return (
    <div>
      <div className="hidden sm:grid grid-cols-2 xl:grid-cols-[1fr_1fr_170px] gap-x-3 mb-1.5 text-[12.5px] font-semibold text-muted">
        <span>Text</span><span>Goes To</span><span className="max-xl:hidden" />
      </div>
      <ol className="list-none m-0 p-0 grid gap-2.5">
        {links.map((l, i) => (
          <li key={i} className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_170px] gap-x-3 gap-y-2 xl:gap-3 items-center max-xl:pb-3 max-xl:border-0 max-xl:border-b max-xl:border-solid max-xl:border-line">
            <input className={input} aria-label={`${noun} ${i + 1} text`} value={l.label} onChange={(e) => set(i, { ...l, label: e.target.value })} />
            <input className={input} aria-label={`${noun} ${i + 1} link`} list="site-pages" value={l.href} placeholder="/page or https://" onChange={(e) => set(i, { ...l, href: e.target.value })} />
            <span className="flex gap-1.5 xl:justify-end sm:max-xl:col-span-2">
              <button type="button" className={btn.small} aria-label="Move up" disabled={i === 0} onClick={() => onChange(swap(links, i, i - 1))}>↑</button>
              <button type="button" className={btn.small} aria-label="Move down" disabled={i === links.length - 1} onClick={() => onChange(swap(links, i, i + 1))}>↓</button>
              <button type="button" className={btn.small} disabled={links.length === 1} onClick={() => onChange(links.filter((_, j) => j !== i))}>Remove</button>
            </span>
          </li>
        ))}
      </ol>
      {links.length < max && (
        <button type="button" className={`${btn.secondary} mt-4`} onClick={() => onChange([...links, { label: "", href: "" }])}>+ Add {noun}</button>
      )}
    </div>
  );
}
