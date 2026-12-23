"use client";

import { useEffect, useState, useTransition } from "react";
import { savePricesAction } from "@/app/admin/(panel)/prices/actions";
import type { PriceGroup } from "@/lib/prices";
import { Badge, btn, card, saveBar, SaveNotice, stickyHead } from "./ui";

type Field = { id: string; label: string; unit: string; value: number; original: number };
type Group = Omit<PriceGroup, "items"> & { items: { key: string; name: string; about?: string; fields: Field[] }[] };

const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

/** Every price on the website in one place. A change here updates every page that shows that price. */
export function PriceEditor({ groups }: { groups: Group[] }) {
  const start = Object.fromEntries(groups.flatMap((g) => g.items.flatMap((it) => it.fields.map((f) => [`${it.key}.${f.id}`, String(f.value)]))));
  const original = Object.fromEntries(groups.flatMap((g) => g.items.flatMap((it) => it.fields.map((f) => [`${it.key}.${f.id}`, String(f.original)]))));
  const [base, setBase] = useState(start);
  const [values, setValues] = useState(start);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>();
  const [pending, startSaving] = useTransition();
  const [tab, setTab] = useState(groups[0].id);
  const dirty = Object.keys(values).filter((k) => values[k] !== base[k]);

  useEffect(() => {
    if (!dirty.length) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty.length]);

  function save() {
    setMsg(undefined);
    startSaving(async () => {
      const res = await savePricesAction(values);
      setMsg(res);
      if (res.ok) setBase(values);
    });
  }
  const n = (k: string) => Number(values[k]);
  const group = groups.find((g) => g.id === tab)!;

  return (
    <>
      <div className={stickyHead}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:flex-nowrap">
          <div>
            <h1 className="m-0 font-display text-[26px] md:text-[30px] leading-[1.1] font-bold tracking-[-0.025em]">Plans &amp; Prices</h1>
            <p className="mt-1.5 mb-0 text-[14.5px] text-muted">Every price on the website, in rupees. Change one here and every page that shows it updates.</p>
          </div>
          <div className={saveBar}>
            <button type="button" className={btn.primary} disabled={!dirty.length || pending} onClick={save}>
              {pending ? "Saving…" : dirty.length ? `Save ${dirty.length} ${dirty.length === 1 ? "Change" : "Changes"}` : "Saved"}
            </button>
          </div>
        </div>
        <SaveNotice msg={msg} />
        <div className="flex flex-wrap gap-2 mt-5">
          {groups.map((g) => {
            const c = g.items.flatMap((it) => it.fields.map((f) => `${it.key}.${f.id}`)).filter((k) => values[k] !== base[k]).length;
            return (
              <button key={g.id} type="button" onClick={() => setTab(g.id)}
                className={`h-9.5 px-4 rounded-full border-[1.5px] border-solid font-[inherit] text-[14px] font-semibold cursor-pointer inline-flex items-center gap-2 ${tab === g.id ? "bg-grad border-transparent text-white" : "bg-white border-line text-ink hover:border-magenta"}`}>
                {g.title}
                {c > 0 && <span className={`text-[11.5px] px-1.5 rounded-full ${tab === g.id ? "bg-white/25" : "bg-lilac text-violet"}`}>{c}</span>}
              </button>
            );
          })}
        </div>
      </div>

      <section className={`${card} overflow-hidden`}>
        <p className="m-0 px-5 md:px-6 py-4 text-[13.5px] leading-[1.55] text-muted bg-[#FCF8F6] border-b border-solid border-line border-x-0 border-t-0">{group.note}</p>
        {/* a table; on phones each product is a block with its prices under its name */}
        <div className="md:grid md:[grid-template-columns:var(--cols)]" style={{ "--cols": `minmax(160px,1fr) repeat(${group.items[0].fields.length}, minmax(118px,170px)) 130px` } as React.CSSProperties}>
          <div className="hidden md:contents text-[12px] font-semibold uppercase tracking-[0.05em] text-muted">
            <span className="px-6 py-3">{({ domains: "Extension", bundles: "Bundle", addons: "Add-On", offer: "Offer" } as Record<string, string>)[group.id] ?? "Plan"}</span>
            {group.items[0].fields.map((f) => <span key={f.id} className="px-3 py-3">{f.label}</span>)}
            <span className="px-3 py-3" />
          </div>
          {group.items.map((it) => {
            const keys = it.fields.map((f) => `${it.key}.${f.id}`);
            const changed = keys.some((k) => values[k] !== original[k]);
            const mo = `${it.key}.mo`, yr = `${it.key}.yr`, reg = `${it.key}.reg`, renew = `${it.key}.renew`;
            const hint = mo in values && n(mo) > 0 ? `Yearly saves ${Math.max(0, Math.round(100 * (1 - n(yr) / n(mo))))}%`
              : reg in values && n(renew) > n(reg) && n(renew) > 0 && Math.round(100 * (1 - n(reg) / n(renew))) >= 10 ? `First year ${Math.round(100 * (1 - n(reg) / n(renew)))}% off` : "";
            return (
              <div key={it.key} className="max-md:grid max-md:grid-cols-2 max-md:gap-x-3 max-md:gap-y-3 max-md:px-5 max-md:py-4 max-md:border-0 max-md:border-b max-md:border-solid max-md:border-line max-md:last:border-b-0 md:contents">
                <div className="md:px-6 md:py-3.5 border-0 md:border-t border-solid border-line min-w-0 max-md:order-first">
                  <b className="block font-semibold">{it.name}</b>
                  {it.about && <small className="block text-[12.5px] text-muted truncate">{it.about}</small>}
                  {hint && <small className="block text-[12.5px] text-violet font-semibold">{hint}</small>}
                </div>
                {it.fields.map((f) => {
                  const k = `${it.key}.${f.id}`;
                  const bad = !/^\d+$/.test(values[k]);
                  return (
                    <div key={f.id} className="md:px-3 md:py-3.5 border-0 md:border-t border-solid border-line">
                      <span className="md:hidden block mb-1.5 text-[12.5px] font-semibold text-muted">{f.label}</span>
                      <label className={`flex items-center h-10 rounded-[10px] border-[1.5px] border-solid bg-white focus-within:border-violet ${bad ? "border-[#E58A8A]" : values[k] !== base[k] ? "border-violet" : "border-line"}`}>
                        <span className="pl-3 text-muted">₹</span>
                        <input aria-label={`${it.name} ${f.label}`} inputMode="numeric" value={values[k]} onChange={(e) => setValues((s) => ({ ...s, [k]: e.target.value.replace(/[^\d]/g, "") }))}
                          className="w-full min-w-0 h-full border-0 bg-transparent px-1.5 font-[inherit] text-[16px] md:text-[15px] font-semibold text-ink outline-none" />
                        {f.unit && <span className="pr-3 text-[12.5px] text-muted whitespace-nowrap">{f.unit}</span>}
                      </label>
                      {values[k] !== original[k] && <small className="block mt-1 text-[11.5px] text-muted">Was {inr(Number(original[k]))}</small>}
                    </div>
                  );
                })}
                <div className="md:px-3 md:py-3.5 border-0 md:border-t border-solid border-line flex items-start md:pt-5 max-md:justify-end max-md:order-first">
                  {changed ? (
                    <button type="button" className={btn.small} onClick={() => setValues((s) => ({ ...s, ...Object.fromEntries(keys.map((k) => [k, original[k]])) }))}>Restore</button>
                  ) : <Badge>Original</Badge>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <p className="mt-5 text-[13px] leading-[1.6] text-muted max-w-[820px]">
        Totals, “You Save” amounts, “Save N%” badges and “Today you pay” lines are worked out from these prices. Prices written inside sentences (for example in FAQ answers) are page text: change them in Pages. Once WHMCS is set up, its product prices must match these.
      </p>
    </>
  );
}
