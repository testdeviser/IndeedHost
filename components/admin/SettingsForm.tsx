"use client";

import { useState, useTransition } from "react";
import type { FormState } from "@/app/admin/actions";
import { saveSiteSettings } from "@/app/admin/(panel)/settings/actions";
import type { Setting } from "@/lib/settings";
import { ImagePicker } from "./ImagePicker";
import { btn, card, help, input, label, Notice } from "./ui";
import { useUnsaved } from "./useUnsaved";

export function SettingsForm({ settings, values }: { settings: Setting[]; values: Record<string, string> }) {
  const [base, setBase] = useState(values);
  const [now, setNow] = useState(values);
  const [state, setState] = useState<FormState>();
  const [pending, start] = useTransition();
  const dirty = settings.some((s) => (now[s.key] ?? "") !== (base[s.key] ?? ""));
  useUnsaved(dirty);
  const groups = [...new Set(settings.map((s) => s.group))];
  const set = (key: string, v: string) => setNow((n) => ({ ...n, [key]: v }));

  return (
    <form
      noValidate // an uploaded picture has a short address (/media/…), which the browser would refuse; the server checks every field
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData();
        for (const s of settings) fd.set(s.key, now[s.key] ?? "");
        start(async () => {
          const r = await saveSiteSettings(undefined, fd);
          setState(r);
          if (r?.ok) setBase(now);
        });
      }}
      className="grid gap-5"
    >
      {groups.map((g) => (
        <section key={g} className={`${card} p-5 md:p-7`}>
          <h2 className="m-0 mb-5 font-display text-[19px] font-bold">{g}</h2>
          <div className="grid md:grid-cols-2 gap-x-6 gap-y-5">
            {settings.filter((s) => s.group === g).map((s) => (
              <div key={s.key} className={`min-w-0 ${s.image ? "md:col-span-2" : ""}`}>
                <label htmlFor={s.image ? undefined : `set-${s.key}`} className={label}>{s.label}</label>
                {s.image ? (
                  <ImagePicker removable value={now[s.key] ?? ""} onChange={(u) => set(s.key, u)} />
                ) : (
                  <input id={`set-${s.key}`} value={now[s.key] ?? ""} onChange={(e) => set(s.key, e.target.value)} placeholder={s.placeholder ? `Now: ${s.placeholder}` : "Not set"} className={input} />
                )}
                <p className={help}>{s.help}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {state?.ok && !dirty && <Notice kind="ok">{state.ok}</Notice>}
      <div><button className={btn.primary} disabled={pending || !dirty}>{pending ? "Saving…" : dirty ? "Save Settings" : "Saved"}</button></div>
    </form>
  );
}
