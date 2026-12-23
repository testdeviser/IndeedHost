"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, useTransition } from "react";
import { restoreListAction, saveListAction } from "@/app/admin/(panel)/lists/actions";
import type { Item, ListField, ListMeta, Option } from "@/lib/lists";
import { ImagePicker } from "./ImagePicker";
import { Badge, btn, card, help, input, label, textarea, saveBar, SaveNotice, stickyHead } from "./ui";

type Props = { meta: ListMeta; options: Record<string, Option[]>; items: Item[]; original: Item[]; changed?: string };

const TILES = ["#D9C8FF", "#FFD3B8", "#FFC9DC", "#FFE1A6", "#CCD8FF", "#EACFFB"];
const MD_HELP = "Leave an empty line between paragraphs. Start lines with “- ” for a list. Put **two stars** around words to make them bold.";

/** Add, remove, reorder and edit the items of one list (FAQ questions, reviews, team members). */
export function ListEditor({ meta, options, items: start, original, changed }: Props) {
  const [items, setItems] = useState<Item[]>(start);
  const [base, setBase] = useState(JSON.stringify(start));
  const [isChanged, setIsChanged] = useState(!!changed);
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>();
  const [pending, startSaving] = useTransition();
  const scrollTo = useRef<string | null>(null);
  const dirty = JSON.stringify(items) !== base;
  const savedIds = new Set((JSON.parse(base) as Item[]).map((it) => it._id));
  const isNew = (it: Item) => !savedIds.has(it._id);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (!scrollTo.current) return;
    document.getElementById(`item-${scrollTo.current}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    scrollTo.current = null;
  });

  const fieldsFor = (it: Item) => meta.fields.filter((f) => !f.kinds || f.kinds.includes(it._kind ?? ""));
  const title = (it: Item) => it.q || it.name || `New ${meta.noun}`;
  const set = (id: string, key: string, value: string) =>
    setItems((list) => {
      const next = list.map((it) => (it._id === id ? { ...it, [key]: value } : it));
      if (meta.groupBy && key === meta.groupBy) {
        // moved to another topic: it goes to the end of that topic
        const it = next.find((x) => x._id === id)!;
        const rest = next.filter((x) => x._id !== id);
        const lastOfGroup = rest.map((x) => x[key]).lastIndexOf(value);
        rest.splice(lastOfGroup + 1, 0, it);
        scrollTo.current = id;
        return rest;
      }
      return next;
    });
  const move = (id: string, dir: -1 | 1) =>
    setItems((list) => {
      const i = list.findIndex((x) => x._id === id);
      const same = (x: Item) => !meta.groupBy || x[meta.groupBy] === list[i][meta.groupBy];
      let j = i + dir;
      while (j >= 0 && j < list.length && !same(list[j])) j += dir;
      if (j < 0 || j >= list.length) return list;
      const next = [...list];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const remove = (it: Item) => {
    if (!confirm(`Remove “${title(it)}” from the list? It goes when you save.`)) return;
    setItems((list) => list.filter((x) => x._id !== it._id));
  };
  const add = (kind?: string, group?: string) => {
    const it = { _id: `n${crypto.randomUUID().slice(0, 8)}` } as Item;
    if (kind) it._kind = kind;
    for (const f of fieldsFor(it)) {
      it[f.key] =
        f.type === "stars" ? "5"
        : f.type === "color" ? TILES[items.length % TILES.length]
        : f.type === "select" && f.key === meta.groupBy && group ? group
        : f.type === "select" ? (options[f.key]?.[0]?.value ?? "")
        : f.key === "date" ? new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
        : "";
    }
    setItems((list) => {
      if (!meta.groupBy || !group) return [...list, it];
      const next = [...list];
      next.splice(next.map((x) => x[meta.groupBy!]).lastIndexOf(group) + 1, 0, it);
      return next;
    });
    setOpen((s) => new Set(s).add(it._id));
    scrollTo.current = it._id;
  };
  function save() {
    setMsg(undefined);
    startSaving(async () => {
      const res = await saveListAction(meta.id, items);
      setMsg(res);
      if (res.ok) {
        setBase(JSON.stringify(items));
        setIsChanged(true);
      }
    });
  }
  function restore() {
    if (!confirm("Go back to the original list? Every change you saved to this list is removed.")) return;
    setMsg(undefined);
    startSaving(async () => {
      const res = await restoreListAction(meta.id);
      setItems(original);
      setBase(JSON.stringify(original));
      setIsChanged(false);
      setMsg(res);
    });
  }
  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOpen = items.length > 0 && items.every((it) => open.has(it._id));

  const groups = meta.groupBy ? options[meta.groupBy] : [{ value: "", label: "" }];
  let number = 0;

  return (
    <>
      <div className={stickyHead}>
        <div>
          <Link href="/admin/lists" className="text-[13.5px] font-semibold text-muted hover:text-magenta">← FAQ, Reviews &amp; Team</Link>
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 mt-2 md:flex-nowrap">
            <div className="min-w-0">
              <h1 className="m-0 font-display text-[26px] md:text-[30px] leading-[1.1] font-bold tracking-[-0.025em]">{meta.title}</h1>
              <p className="mt-1.5 mb-0 text-[14.5px] text-muted">
                {meta.where} ·{" "}
                <a href={meta.path} target="_blank" rel="noreferrer" className="font-semibold text-violet">View on Website ↗</a>
              </p>
            </div>
            <div className={saveBar}>
              {dirty ? (
                <button type="button" className={btn.secondary} disabled={pending} onClick={() => setItems(JSON.parse(base))}>Undo Changes</button>
              ) : isChanged ? (
                <button type="button" className={btn.secondary} disabled={pending} onClick={restore}>Restore Original</button>
              ) : null}
              <button type="button" className={btn.primary} disabled={!dirty || pending} onClick={save}>{pending ? "Saving…" : dirty ? "Save Changes" : "Saved"}</button>
            </div>
          </div>
          <SaveNotice msg={msg} />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between gap-3 mb-3">
          <span className="text-[14px] text-muted">{items.length} {items.length === 1 ? meta.noun : meta.plural} · Use ↑ ↓ to change the order.</span>
          <button type="button" className={btn.small} onClick={() => setOpen(allOpen ? new Set() : new Set(items.map((it) => it._id)))}>{allOpen ? "Close All" : "Open All"}</button>
        </div>

        {groups.map((g) => {
          const mine = items.filter((it) => !meta.groupBy || it[meta.groupBy] === g.value);
          return (
            <Fragment key={g.value}>
              {meta.groupBy && (
                <h2 className="mt-8 mb-3 flex items-center gap-3 font-display text-[19px] font-bold">
                  {g.label} <Badge>{mine.length}</Badge>
                </h2>
              )}
              <ol className="list-none m-0 p-0 grid gap-3">
                {mine.map((it, k) => {
                  number++;
                  const isOpen = open.has(it._id);
                  return (
                    <li key={it._id} id={`item-${it._id}`} className={`${card} overflow-hidden ${isNew(it) ? "outline-2 outline-solid outline-[#E0D2FB]" : ""}`}>
                      <div className="flex items-center gap-3 pl-4 pr-3 md:h-15 max-md:flex-wrap max-md:gap-y-2.5 max-md:py-3">
                        <span className="size-8 flex-none grid place-items-center rounded-full bg-[#F4EFED] text-[13px] font-semibold text-muted">{number}</span>
                        <button type="button" onClick={() => toggle(it._id)} aria-expanded={isOpen}
                          className="flex-1 max-md:basis-[calc(100%-44px)] min-w-0 flex items-center gap-2.5 min-h-8 md:h-full border-0 bg-transparent p-0 text-left font-[inherit] text-[15px] text-ink cursor-pointer">
                          {it.photo || it.picture ? (
                            // eslint-disable-next-line @next/next/no-img-element -- a preview of any address, including uploads
                            <img src={it.photo || it.picture} alt="" className="size-8 flex-none rounded-full object-cover" />
                          ) : null}
                          <b className="truncate font-semibold">{title(it)}</b>
                          {it.role && <span className="max-md:hidden truncate text-[13.5px] text-muted">{it.role}</span>}
                          {meta.kinds && <Badge tone={it._kind === "video" ? "amber" : "grey"}>{meta.kinds.find((x) => x.value === it._kind)?.label}</Badge>}
                          {isNew(it) && <Badge tone="violet">New</Badge>}
                          <svg viewBox="0 0 24 24" aria-hidden="true" className={`ml-auto size-4.5 flex-none fill-none stroke-current stroke-2 text-muted transition-transform ${isOpen ? "rotate-180" : ""}`}><path d="M6 9l6 6 6-6" /></svg>
                        </button>
                        <button type="button" className={`${btn.small} max-md:ml-11`} aria-label="Move up" disabled={k === 0} onClick={() => move(it._id, -1)}>↑</button>
                        <button type="button" className={btn.small} aria-label="Move down" disabled={k === mine.length - 1} onClick={() => move(it._id, 1)}>↓</button>
                        <button type="button" className={`${btn.small} hover:border-[#F3C4C4]! hover:text-[#B91C1C]!`} onClick={() => remove(it)}>Remove</button>
                      </div>
                      {isOpen && (
                        <div className="grid md:grid-cols-2 gap-x-5 gap-y-4 px-4 md:px-5 pt-4 pb-5 border-t border-solid border-line border-x-0 border-b-0 bg-[#FFFCFB]">
                          {fieldsFor(it).map((f) => (
                            <FieldInput key={f.key} f={f} value={it[f.key] ?? ""} options={options[f.key]} onChange={(v) => set(it._id, f.key, v)} id={`${it._id}-${f.key}`} />
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>
              <div className="flex flex-wrap gap-3 mt-3">
                {meta.kinds ? (
                  meta.kinds.map((kd) => <button key={kd.value} type="button" className={btn.secondary} onClick={() => add(kd.value)}>+ Add {kd.label}</button>)
                ) : (
                  <button type="button" className={btn.secondary} onClick={() => add(undefined, g.value || undefined)}>
                    + Add {meta.noun}{meta.groupBy ? ` to ${g.label}` : ""}
                  </button>
                )}
              </div>
            </Fragment>
          );
        })}
      </div>
    </>
  );
}

function FieldInput({ f, value, options, onChange, id }: { f: ListField; value: string; options?: Option[]; onChange: (v: string) => void; id: string }) {
  const head = (
    <label htmlFor={id} className={label}>
      {f.label}
      {f.required && <span className="text-magenta"> *</span>}
    </label>
  );
  const note = f.type === "md" ? MD_HELP : f.help;
  let control: React.ReactNode;
  if (f.type === "textarea" || f.type === "md") control = <textarea id={id} className={textarea} rows={f.type === "md" ? 5 : 3} value={value} onChange={(e) => onChange(e.target.value)} />;
  else if (f.type === "image") control = <ImagePicker value={value} onChange={onChange} />;
  else if (f.type === "select")
    control = (
      <select id={id} className={input} value={value} onChange={(e) => onChange(e.target.value)}>
        {options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );
  else if (f.type === "multi") {
    const on = new Set(value.split(" ").filter(Boolean));
    control = (
      <div id={id} className="flex flex-wrap gap-2">
        {options?.map((o) => (
          <button key={o.value} type="button" aria-pressed={on.has(o.value)}
            onClick={() => { const n = new Set(on); if (n.has(o.value)) n.delete(o.value); else n.add(o.value); onChange(options.filter((x) => n.has(x.value)).map((x) => x.value).join(" ")); }}
            className={`h-9 px-3.5 rounded-full border-[1.5px] border-solid font-[inherit] text-[13.5px] font-semibold cursor-pointer ${on.has(o.value) ? "bg-lilac border-[#C9B2F7] text-[#5B21B6]" : "bg-white border-line text-muted hover:border-magenta"}`}>
            {on.has(o.value) ? "✓ " : ""}{o.label}
          </button>
        ))}
      </div>
    );
  } else if (f.type === "stars")
    control = (
      <div id={id} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} stars`} onClick={() => onChange(String(n))}
            className={`size-9 border-0 bg-transparent p-0 text-[24px] cursor-pointer ${n <= +(value || 5) ? "text-[#F5A524]" : "text-[#E5D9D4]"}`}>★</button>
        ))}
      </div>
    );
  else if (f.type === "color")
    control = (
      <div id={id} className="flex gap-2">
        {options?.map((o) => (
          <button key={o.value} type="button" aria-label={o.label} aria-pressed={value === o.value} onClick={() => onChange(o.value)}
            style={{ background: o.value }}
            className={`size-9 rounded-full cursor-pointer border-[3px] border-solid ${value === o.value ? "border-violet" : "border-white shadow-[0_0_0_1px_#E5D9D4]"}`} />
        ))}
      </div>
    );
  else control = <input id={id} className={input} value={value} onChange={(e) => onChange(e.target.value)} placeholder={f.type === "url" ? "https://" : undefined} />;
  return (
    <div className={f.wide || f.type === "md" || f.type === "image" ? "min-w-0 md:col-span-2" : "min-w-0"}>
      {head}
      {control}
      {note && <p className={help}>{note}</p>}
    </div>
  );
}
