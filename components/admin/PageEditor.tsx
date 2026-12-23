"use client";

import { useLayoutEffect, useMemo, useRef, useState, useTransition } from "react";
import { previewPage, savePage } from "@/app/admin/(panel)/pages/actions";
import type { Field, FieldGroup, Own, Sec, Step } from "@/lib/content";
import type { RepeatState } from "@/lib/repeats";
import { cleanClass, SECTIONS_KEY, type ReusablePage } from "@/lib/section-types";
import { ImagePicker } from "./ImagePicker";
import { Badge, btn, card, help, input, label, Notice, saveBar, SaveNotice, stickyHead } from "./ui";
import { useUnsaved } from "./useUnsaved";

type Seo = { title: string; description: string; defaultTitle: string; defaultDescription: string };

/** Edit every text and image of one page, section by section. Only changed fields are sent when saving. */
export function PageEditor({
  page, title, route, note, groups: startGroups, saved, seo, repeats, reusable,
}: {
  page: string;
  title: string;
  route: string;
  note?: string;
  groups: FieldGroup[];
  saved: Record<string, string>;
  seo?: Seo;
  repeats: RepeatState;
  reusable: ReusablePage[];
}) {
  const [groups, setGroups] = useState(startGroups);
  const [layout, setLayout] = useState(repeats); // the card order being edited…
  const [layoutBase, setLayoutBase] = useState(repeats); // …and as saved
  const [busy, startPreview] = useTransition();
  const original = useMemo(() => Object.fromEntries(groups.flatMap((g) => g.fields.map((f) => [f.key, f.value]))), [groups]);
  const start = useMemo(() => ({ ...Object.fromEntries(startGroups.flatMap((g) => g.fields.map((f) => [f.key, f.value]))), ...saved }), [startGroups, saved]);
  const [base, setBase] = useState(start); // what is saved now
  const [values, setValues] = useState(start);
  const [seoBase, setSeoBase] = useState({ title: seo?.title ?? "", description: seo?.description ?? "" });
  const [seoValues, setSeoValues] = useState(seoBase);
  const [query, setQuery] = useState("");
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>();
  const [saving, startSaving] = useTransition();

  const dirty = Object.keys(original).filter((k) => values[k] !== base[k]);
  const seoDirty = !!seo && (seoValues.title !== seoBase.title || seoValues.description !== seoBase.description);
  const layoutDirty = JSON.stringify(sortKeys(layout)) !== JSON.stringify(sortKeys(layoutBase));
  const count = dirty.length + (seoDirty ? 1 : 0) + (layoutDirty ? 1 : 0);

  useUnsaved(count > 0);

  const q = query.trim().toLowerCase();
  const [at, setAt] = useState<string | null>(null); // the open section: one at a time, all closed to begin with
  // opening a section closes the one above it: keep the heading that was clicked where it is on the screen
  const clicked = useRef<{ el: HTMLElement; top: number } | null>(null);
  useLayoutEffect(() => {
    const c = clicked.current;
    clicked.current = null;
    if (c?.el.isConnected) window.scrollBy({ top: c.el.getBoundingClientRect().top - c.top, behavior: "instant" });
  }, [at, query]);
  const toggle = (k: string, e: React.MouseEvent<HTMLElement>) => {
    clicked.current = { el: e.currentTarget, top: e.currentTarget.getBoundingClientRect().top };
    setAt(!q && at === k ? null : k);
    setQuery("");
  };
  const matches = (f: Field, g: FieldGroup) => `${values[f.key]} ${f.value} ${f.label} ${f.path?.map((s) => s.title).join(" ") ?? ""}`.toLowerCase().includes(q) || g.title.toLowerCase().includes(q);
  const shown = groups
    .map((g, i) => ({ ...g, i, id: g.sec?.key ?? `part-${i}`, fields: q ? g.fields.filter((f) => matches(f, g)) : g.fields }))
    .filter((g) => (q ? g.fields.length && !g.sec?.removed : true));
  /** A reused section's name follows its title as it is typed. */
  const headingOf = (g: FieldGroup) =>
    g.sec?.added && groups.find((x) => x.sec?.key === g.sec!.key)!.fields.filter((f) => /^(Section|Page) Title/.test(f.label) && !f.own?.removed).map((f) => values[f.key]).join(" ").trim();
  const changedIn = (g: FieldGroup) => g.fields.filter((f) => values[f.key] !== original[f.key]).length;

  function save() {
    setMsg(undefined);
    startSaving(async () => {
      const res = await savePage(page, dirty.map((key) => ({ key, value: values[key] })), seoDirty ? seoValues : undefined, layoutDirty ? layout : undefined);
      setMsg(res);
      if (res.ok) {
        setBase(values);
        setSeoBase(seoValues);
        setLayoutBase(layout);
      }
    });
  }
  const set = (key: string, v: string) => setValues((s) => ({ ...s, [key]: v }));

  /** One field: its name above, the box below, then notes and undo buttons.
   *  `inLine`: the only field of a line that has its own Remove button, so it does not show a second one. */
  const fieldRow = (f: Field, inLine = false) => {
    if (f.own?.removed)
      return (
        <div key={f.key} className="flex items-center gap-3 rounded-[12px] border border-dashed border-line px-4 py-3">
          <span className="flex-1 min-w-0 text-[13.5px] text-muted">
            <b className="text-ink font-semibold">{f.label}</b> removed from the page: <span className="italic">“{f.context.slice(0, 90)}{f.context.length > 90 ? "…" : ""}”</span>
          </span>
          {!q && <button type="button" className={btn.small} disabled={busy} onClick={() => texts.putBack(f.own!)}>Put Back</button>}
        </div>
      );
    const v = values[f.key] ?? "";
    const isDirty = v !== base[f.key];
    const isChanged = v !== f.value;
    const id = `fld-${f.key.replace(/[^\w-]/g, "-")}`;
    return (
      <div key={f.key} className={`relative ${isDirty ? "before:absolute before:-left-3 before:top-0 before:bottom-0 before:w-[3px] before:rounded-full before:bg-grad before:content-['']" : ""}`}>
        <div className="flex flex-wrap items-end justify-between gap-x-3">
          <label htmlFor={id} className={`${label} flex flex-wrap items-center gap-2`}>
            {f.label}
            {f.part && <span className="font-normal text-muted text-[12px]">({f.part})</span>}
            {f.locked && <Badge tone="amber">Set by Page Script</Badge>}
            {f.own?.item.includes("~") && <Badge tone="violet">Added</Badge>}
          </label>
          {f.own && !q && (f.own.canAdd || !inLine) && (
            <span className="flex gap-1.5 mb-1.5 flex-none">
              {f.own.canAdd && <button type="button" className={btn.small} disabled={busy} onClick={() => texts.addBelow(f.own!)}>+ Add Below</button>}
              {!inLine && <button type="button" className={btn.small} disabled={busy} onClick={() => texts.remove(f.own!, f)}>Remove</button>}
            </span>
          )}
        </div>
        {f.kind === "image" ? (
          <ImagePicker value={v} onChange={(u) => set(f.key, u)} disabled={f.locked} />
        ) : f.kind === "class" ? (
          <input id={id} value={v} spellCheck={false} autoCapitalize="none" onChange={(e) => set(f.key, e.target.value)}
            onBlur={() => set(f.key, cleanClass(v))} placeholder="promo summer-sale" className={input} />
        ) : v.length > 60 || f.value.length > 60 ? (
          <textarea id={id} rows={Math.min(6, Math.ceil(Math.max(v.length, 1) / 70))} value={v} disabled={f.locked} onChange={(e) => set(f.key, e.target.value)} className={`${input.replace("h-11", "min-h-11 py-2.5 leading-[1.5] resize-y")} disabled:bg-a-dim disabled:text-muted`} />
        ) : (
          <input id={id} value={v} disabled={f.locked} onChange={(e) => set(f.key, e.target.value)} className={`${input} disabled:bg-a-dim disabled:text-muted`} />
        )}
        {f.part && f.context && f.context !== f.value && <p className={help}>Part of: “{f.context}”</p>}
        {f.locked && f.lockedBy === "script" && <p className={help}>The website&apos;s script changes this while the page runs (counters, demos), so it can&apos;t be edited here.</p>}
        {f.kind === "class" && <p className={help}>Added to the section next to the classes of its design. Separate several with a space.</p>}
        {f.kind === "text" && !v.trim() && <p className="mt-1.5 mb-0 text-[12.5px] text-a-bad">Empty text is not saved: the original stays.{f.own ? " To take it off the page, use Remove." : ""}</p>}
        {(isDirty || isChanged) && !f.locked && (
          <div className="flex gap-2 mt-2">
            {isDirty && <button type="button" className={btn.small} onClick={() => set(f.key, base[f.key])}>Undo</button>}
            {isChanged && <button type="button" className={btn.small} onClick={() => set(f.key, f.value)}>Restore Original</button>}
          </div>
        )}
      </div>
    );
  };

  /* ------------------------------------------------ cards: add, remove, move (shown on the page once saved) */

  /** The current order of a group's cards, as the page shows it now. */
  const itemsOf = (gid: string) => {
    const items: string[] = [];
    for (const g of groups) for (const f of g.fields) for (const s of f.path ?? []) if (s.gid === gid) items[s.pos] = s.item;
    return items;
  };
  /** Applies a new card order: the server works out the fields; new copies start with the texts of their card. */
  function changeLayout(gid: string, items: string[] | undefined) {
    const next = { ...layout };
    if (items) next[gid] = items;
    else delete next[gid];
    setMsg(undefined);
    startPreview(async () => {
      const res = await previewPage(page, next);
      if (res.error || !res.groups) return setMsg({ error: res.error });
      const fresh = res.groups.flatMap((g) => g.fields).filter((f) => !(f.key in values));
      // a new copy's field "e60~k1:0" starts with the text of the same field in the card it was made from; a reused
      // section's fields ("e60~t9x2ab:0", not made here) start with their own text: "e60:0" is another text on this page
      const v0 = values;
      const startOf = (f: Field) => {
        const sfx = /~([a-z0-9]+):/.exec(f.key)?.[1];
        const made = sfx !== undefined ? sources.current[sfx] : undefined;
        return (made !== undefined && v0[f.key.replace(`~${sfx}:`, made ? `~${made}:` : ":")]) || f.value;
      };
      setValues((v) => ({ ...v, ...Object.fromEntries(fresh.map((f) => [f.key, startOf(f)])) }));
      setBase((b) => ({ ...b, ...Object.fromEntries(fresh.map((f) => [f.key, f.value])) }));
      setGroups(res.groups);
      setLayout(next);
    });
  }
  const sources = useRef<Record<string, string>>({}); // new copy → the copy it was made from ("" = a page-file card)
  const copyOf = (item: string) => {
    const [orig, from = ""] = item.split("~");
    const id = crypto.randomUUID().replace(/[^a-z0-9]/g, "").slice(0, 6);
    sources.current[id] = from;
    return `${orig}~${id}`;
  };
  const ops = {
    duplicate: (s: Step) => {
      const items = itemsOf(s.gid);
      changeLayout(s.gid, [...items.slice(0, s.pos + 1), copyOf(items[s.pos]), ...items.slice(s.pos + 1)]);
    },
    remove: (s: Step, noun: string) => {
      if (!confirm(`Remove this ${noun.toLowerCase()}${s.title ? ` (“${s.title}”)` : ""} from the page? It is removed when you save, and you can bring it back with Restore Original.`)) return;
      changeLayout(s.gid, itemsOf(s.gid).filter((_, i) => i !== s.pos));
    },
    move: (s: Step, by: number) => {
      const items = itemsOf(s.gid);
      [items[s.pos], items[s.pos + by]] = [items[s.pos + by], items[s.pos]];
      changeLayout(s.gid, items);
    },
  };

  /** Single texts: remove one, add a new one below it (made like it), put a removed one back. */
  const ownItems = (gid: string) => groups.flatMap((g) => g.fields).filter((f) => f.own?.gid === gid && !f.own.removed).map((f) => f.own!.item);
  const setOwn = (gid: string, items: string[]) => changeLayout(gid, items.length === 1 && items[0] === "0" ? undefined : items);
  const texts = {
    remove: (o: Own, f: Field) => {
      if (o.item.includes("~") && !confirm(`Delete this added ${f.label.toLowerCase()}? Its text is lost.`)) return;
      setOwn(o.gid, ownItems(o.gid).filter((it) => it !== o.item));
    },
    addBelow: (o: Own) => {
      const items = ownItems(o.gid);
      items.splice(items.indexOf(o.item) + 1, 0, copyOf(o.item));
      setOwn(o.gid, items);
    },
    putBack: (o: Own) => setOwn(o.gid, ["0", ...ownItems(o.gid)]),
  };

  /** Whole sections: remove one from the page, put it back, show one of another page below another. */
  const [choosing, setChoosing] = useState<string | null>(null); // the section a new one is being added below
  const [from, setFrom] = useState(reusable.find((p) => p.page !== page)?.page ?? ""); // the page whose sections are listed
  const setSections = (items: string[]) => changeLayout(SECTIONS_KEY, items.some((it) => /^[-+]/.test(it)) ? items : undefined);
  const sectionList = () => groups.flatMap((g) => (g.sec ? [{ key: g.sec.key, item: (g.sec.removed ? "-" : "") + g.sec.key }] : []));
  const sections = {
    remove: (s: Sec, name: string) => {
      if (s.added && !confirm(`Take the section “${name}” off this page? Texts you changed in it here are lost when you save. The original on the ${s.added} page stays.`)) return;
      if (at === s.key) setAt(null);
      setSections(sectionList().flatMap((x) => (x.key !== s.key ? [x.item] : s.added ? [] : [`-${s.key}`])));
    },
    putBack: (s: Sec) => setSections(sectionList().map((x) => (x.key === s.key ? s.key : x.item))),
    add: (from: string, name: string, below: string) => {
      const key = `+${from}.${name}~${crypto.randomUUID().replace(/[^a-z0-9]/g, "").slice(0, 6)}`;
      setSections(sectionList().flatMap((x) => (x.key === below ? [x.item, key] : [x.item])));
      setChoosing(null);
      setAt(null);
    },
    move: (s: Sec, by: number) => {
      const items = sectionList().map((x) => x.item), i = items.indexOf(s.key);
      [items[i], items[i + by]] = [items[i + by], items[i]];
      setSections(items);
    },
  };
  const secs = groups.filter((g) => g.sec);
  const canAdd = secs.filter((g) => g.sec!.added).length < 12;
  const lastSec = secs[secs.length - 1]?.sec!.key;

  /** The website's own sections to choose from, page by page, shown below the section the chosen one goes under. */
  const chooser = (below: string) => (
    <div className="rounded-card border-[1.5px] border-dashed border-violet bg-a-tint p-5 md:p-6" role="group" aria-label="Choose a Section">
      <div className="mb-1.5 flex items-center justify-between gap-3">
        <b className="font-display text-[17px] font-bold">Choose a Section From Your Website</b>
        <button type="button" className={btn.small} onClick={() => setChoosing(null)}>Cancel</button>
      </div>
      <p className="mt-0 mb-4 text-[13.5px] text-muted">It is shown here too, with the same design and content. The original page does not change.</p>
      <div className="mb-4 flex flex-wrap gap-1.5" role="group" aria-label="Page">
        {reusable.map((p) => (
          <button key={p.page} type="button" aria-pressed={from === p.page} onClick={() => setFrom(p.page)}
            className={`${btn.small} ${from === p.page ? "border-violet! bg-lilac! text-a-brand!" : ""}`}>{p.name}</button>
        ))}
      </div>
      <ul className="m-0 p-0 [list-style:none] grid grid-cols-1 gap-2">
        {reusable.find((p) => p.page === from)?.sections.map((x) => (
          <li key={x.key} className="flex max-md:flex-wrap items-center gap-2 rounded-[12px] border border-solid border-line bg-a-surface py-2.5 pl-4 pr-2.5">
            <span className="flex-1 max-md:basis-full min-w-0 text-[14.5px] font-semibold">{x.title}</span>
            <a href={x.at} target="_blank" rel="noopener" aria-label={`View ${x.title}`} className={btn.small}>View ↗</a>
            <button type="button" disabled={busy} aria-label={`Add ${x.title}`} onClick={() => sections.add(from, x.key, below)} className={btn.small}>Add</button>
          </li>
        ))}
      </ul>
    </div>
  );

  /** Small buttons on a card or line. */
  const controls = (s: Step, noun: string, remove = true) =>
    s.editable && !q ? (
      <span className="flex flex-wrap gap-1.5 sm:flex-none">
        <button type="button" className={btn.small} disabled={busy || s.pos === 0} aria-label={`Move ${noun} up`} onClick={() => ops.move(s, -1)}>↑</button>
        <button type="button" className={btn.small} disabled={busy || s.pos === s.of - 1} aria-label={`Move ${noun} down`} onClick={() => ops.move(s, 1)}>↓</button>
        <button type="button" className={btn.small} disabled={busy || s.of >= 40} onClick={() => ops.duplicate(s)}>Duplicate</button>
        {remove && <button type="button" className={btn.small} disabled={busy || s.of === 1} onClick={() => ops.remove(s, noun)}>Remove</button>}
      </span>
    ) : null;

  /** Fields in page order: plain fields, a box per card (plan, feature, step…), a row per one-line item; nested. */
  const renderFields = (all: Field[], depth: number): React.ReactNode => {
    // a removed text shows once (with Put Back), not once per piece
    const gone = new Set(all.filter((f) => f.own?.removed).map((f) => f.key.split(":")[0]));
    const fields = all.filter((f) => f.own?.removed || !gone.has(f.key.split(":")[0]));
    type Run = { step?: Step; fields: Field[] };
    const runs: Run[] = [];
    for (const f of fields) {
      const s = f.path?.[depth];
      const last = runs[runs.length - 1];
      if (last && (s ? last.step && last.step.gid === s.gid && last.step.item === s.item : !last.step)) last.fields.push(f);
      else runs.push({ step: s, fields: [f] });
    }
    return (
      <div className="grid grid-cols-1 gap-4">
        {runs.map((r, i) => {
          const s = r.step;
          if (!s) return <div key={i} className="grid grid-cols-1 gap-5">{r.fields.map((f) => fieldRow(f))}</div>;
          const line = s.size === 1 && r.fields.length === 1;
          // one Remove button per line: the line's own, or the text's when it is the last line and has to stay
          const textRemove = line && s.of === 1 && !!r.fields[0].own;
          const noun = line ? "Line" : depth === 0 ? "Card" : "Item";
          const lastOfGroup = !q && s.pos === s.of - 1 && runs[i + 1]?.step?.gid !== s.gid;
          const changed = !!layout[s.gid];
          // the box heading follows its title as it is typed
          const titleField = r.fields.find((f) => f.kind === "text" && f.value && s.title.startsWith(f.value.slice(0, 48)));
          const heading = (titleField && values[titleField.key]) || s.title;
          return (
            <div key={i} className="grid grid-cols-1 gap-4">
              {line ? (
                <div className="flex max-md:flex-col md:items-start gap-2 md:gap-3">
                  <div className="flex-1 min-w-0">{fieldRow(r.fields[0], s.editable && !textRemove)}</div>
                  {s.editable && !q && <span className="md:pt-[26px]">{controls(s, noun, !textRemove)}</span>}
                </div>
              ) : (
                <div className={`rounded-[14px] border border-solid border-line p-4 md:p-5 ${depth ? "bg-a-surface" : "bg-a-tint"}`}>
                  <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-2.5">
                    <p className="m-0 flex-1 max-xl:basis-full min-w-0 flex items-baseline gap-2">
                      <b className="font-semibold text-[15px] truncate">{heading}</b>
                      <small className="text-[12px] text-muted flex-none">{noun} {s.pos + 1} of {s.of}</small>
                    </p>
                    {controls(s, noun)}
                  </div>
                  {renderFields(r.fields, depth + 1)}
                </div>
              )}
              {lastOfGroup && s.editable && (
                <div className="flex flex-wrap items-center gap-3">
                  <button type="button" className={`${btn.secondary} border-dashed`} disabled={busy || s.of >= 40} onClick={() => ops.duplicate(s)}>+ Add {noun}</button>
                  {changed && <button type="button" className={btn.small} disabled={busy} onClick={() => changeLayout(s.gid, undefined)}>Restore Original {noun}s</button>}
                  <small className="text-[12.5px] text-muted">A new {noun.toLowerCase()} starts as a copy of the one above: change its text after adding it.</small>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };
  /** A section's class, then its fields. */
  const sectionBody = (all: Field[]) => {
    const fields = all.filter((f) => f.kind !== "class"), cls = all.find((f) => f.kind === "class");
    return (
      <div className="grid grid-cols-1 gap-6">
        {cls && <div className={fields.length ? "border-0 border-b border-solid border-line pb-6" : ""}>{fieldRow(cls)}</div>}
        {fields.length > 0 ? renderFields(fields, 0) : !q && <p className="m-0 text-[14px] text-muted">Its content is edited on another screen (Blog, or FAQ, Reviews &amp; Team).</p>}
      </div>
    );
  };

  return (
    <>
      <div className={stickyHead}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:flex-nowrap">
          <div className="min-w-0">
            <a href="/admin/pages" className="text-[13px] font-semibold text-muted hover:text-violet">← All Pages</a>
            <h1 className="mt-1.5 mb-0 font-display text-[26px] md:text-[30px] leading-[1.1] font-bold tracking-[-0.025em] truncate">{title}</h1>
          </div>
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find Text on This Page…" className={`${input} md:ml-auto md:-mr-3 md:w-48 xl:w-64 md:flex-none`} />
          <div className={saveBar}>
            <a href={route} target="_blank" rel="noopener" className={btn.secondary}>View Page ↗</a>
            <button type="button" onClick={save} disabled={!count || saving || busy} className={btn.primary}>
              {saving ? "Saving…" : busy ? "Updating…" : count ? `Save ${count} ${count === 1 ? "Change" : "Changes"}` : "Saved"}
            </button>
          </div>
        </div>
        <SaveNotice msg={msg} />
      </div>

      {note && <div className="mb-6"><Notice kind="info">{note}</Notice></div>}

      <div className="grid grid-cols-1 gap-3 min-w-0">
          {seo && !q && (
            <Section id="seo" tag="Page Settings" open={at === "seo"} onToggle={(e) => toggle("seo", e)} title="Google Search" sub="Page title and description" changed={seoDirty ? "Edited" : ""}>
              <p className="mt-0 mb-5 text-[14px] text-muted">The title shown in the browser tab and in Google results, and the short description under it.</p>
              <div className="grid grid-cols-1 gap-5">
                <div>
                  <label className={label} htmlFor="seo-title">Page Title <span className="font-normal text-muted">({seoValues.title.length}/60 recommended)</span></label>
                  <input id="seo-title" className={input} value={seoValues.title} onChange={(e) => setSeoValues((s) => ({ ...s, title: e.target.value }))} />
                </div>
                <div>
                  <label className={label} htmlFor="seo-desc">Description <span className="font-normal text-muted">({seoValues.description.length}/160 recommended)</span></label>
                  <textarea id="seo-desc" rows={2} className={input.replace("h-11", "min-h-18 py-2.5 leading-[1.5] resize-y")} value={seoValues.description} onChange={(e) => setSeoValues((s) => ({ ...s, description: e.target.value }))} />
                </div>
                {(seoValues.title !== seo.defaultTitle || seoValues.description !== seo.defaultDescription) && (
                  <div>
                    <button type="button" className={btn.small} onClick={() => setSeoValues({ title: seo.defaultTitle, description: seo.defaultDescription })}>Restore Original</button>
                  </div>
                )}
              </div>
            </Section>
          )}

          {q && shown.length === 0 && <p className="m-0 text-muted">No text on this page matches “{query}”.</p>}

          {shown.map((g) => {
            const sec = g.sec, name = headingOf(g) || g.title;
            const tag = `Section ${String(g.i + 1).padStart(2, "0")}`;
            if (sec?.removed)
              return (
                <div key={g.id} className="grid grid-cols-1 gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border-[1.5px] border-dashed border-line px-5 md:px-7 py-4">
                    <span className="flex-1 min-w-0 basis-56 text-[14px] text-muted">
                      <b className="block font-display text-[17px] font-bold text-ink">{name}</b>
                      {tag}: removed from the page. Its texts are kept.
                    </span>
                    <button type="button" className={btn.small} disabled={busy} onClick={() => sections.putBack(sec)}>Put Back</button>
                  </div>
                  {choosing === sec.key && chooser(sec.key)}
                </div>
              );
            const spot = sec ? secs.findIndex((x) => x.sec!.key === sec.key) : -1;
            return (
              <div key={g.id} className="grid grid-cols-1 gap-3 min-w-0">
                <Section id={`s${g.i}`} tag={tag} added={sec?.added} open={!!q || at === g.id} searching={!!q} onToggle={(e) => toggle(g.id, e)} title={name}
                  sub={`${g.fields.length} ${q ? "matching " : ""}${g.fields.length === 1 ? "field" : "fields"}`} changed={changedIn(g) ? `${changedIn(g)} Changed` : ""}
                  actions={sec && !q && (
                    <>
                      {sec.added && (
                        <>
                          <button type="button" className={btn.small} disabled={busy || spot <= 1} aria-label={`Move ${name} up`} onClick={() => sections.move(sec, -1)}>↑</button>
                          <button type="button" className={btn.small} disabled={busy || spot === secs.length - 1} aria-label={`Move ${name} down`} onClick={() => sections.move(sec, 1)}>↓</button>
                        </>
                      )}
                      {canAdd && <button type="button" className={btn.small} disabled={busy} aria-expanded={choosing === sec.key} aria-label={`Add a section below ${name}`} onClick={() => setChoosing(choosing === sec.key ? null : sec.key)}>+ Add Below</button>}
                      {sec.removable && <button type="button" className={btn.small} disabled={busy} aria-label={`Remove the section ${name}`} onClick={() => sections.remove(sec, name)}>Remove</button>}
                    </>
                  )}>
                  {sectionBody(g.fields)}
                </Section>
                {choosing === g.id && !q && chooser(g.id)}
              </div>
            );
          })}

          {!q && lastSec && canAdd && choosing !== lastSec && (
            <button type="button" className={`${btn.secondary} border-dashed justify-self-start`} disabled={busy} onClick={() => setChoosing(lastSec)}>+ Add Section</button>
          )}
      </div>
    </>
  );
}

/** One section of the page: its heading opens and closes the fields under it. While searching, matches are always open. */
function Section({ id, tag, added, open, searching, onToggle, title, sub, changed, actions, children }: {
  id: string; tag: string; added?: string; actions?: React.ReactNode; open: boolean; searching?: boolean; onToggle: (e: React.MouseEvent<HTMLElement>) => void; title: string; sub: string; changed: string; children: React.ReactNode;
}) {
  return (
    <section className={card}>
      <div className="flex max-md:flex-col md:items-center">
      <h2 className="m-0 flex-1 min-w-0">
        <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={`body-${id}`}
          className="w-full flex items-center gap-3 md:gap-4 px-5 md:px-7 py-4 md:py-5 rounded-[inherit] border-0 bg-transparent text-left font-[inherit] cursor-pointer">
          <span className="flex-1 min-w-0">
            <span className="flex w-fit items-center h-6 mb-2 px-2.5 rounded-full bg-lilac text-[12px] leading-none font-semibold text-a-brand">{tag}{added && ` · From ${added}`}</span>
            <b className={`block font-display text-[17px] md:text-[19px] leading-[1.3] font-bold ${open ? "text-violet" : "text-ink"}`}>{title}</b>
            <small className="block mt-0.5 text-[13px] font-normal text-muted">{sub}</small>
          </span>
          {changed && <Badge tone="violet">{changed}</Badge>}
          {searching ? (
            <span className="flex-none text-[13px] font-semibold text-violet">Show Whole Section</span>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-5 flex-none text-muted">
              <path d={open ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
            </svg>
          )}
        </button>
      </h2>
      {actions && <div className="flex flex-wrap gap-1.5 flex-none max-md:px-5 max-md:pb-4 md:pr-7">{actions}</div>}
      </div>
      <div id={`body-${id}`} hidden={!open} className="border-0 border-t border-solid border-line px-5 md:px-7 pt-5 md:pt-6 pb-5 md:pb-7">
        {open && children}
      </div>
    </section>
  );
}

/** The same card order whatever order its groups were changed in, so it can be compared. */
function sortKeys(state: RepeatState): RepeatState {
  return Object.fromEntries(Object.entries(state).sort(([a], [b]) => a.localeCompare(b)));
}
