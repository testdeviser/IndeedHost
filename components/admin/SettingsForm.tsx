"use client";

import { startTransition, useActionState } from "react";
import { saveSiteSettings } from "@/app/admin/(panel)/settings/actions";
import type { Setting } from "@/lib/settings";
import { btn, card, help, input, label, Notice } from "./ui";

export function SettingsForm({ settings, values }: { settings: Setting[]; values: Record<string, string> }) {
  const [state, run, pending] = useActionState(saveSiteSettings, undefined);
  const groups = [...new Set(settings.map((s) => s.group))];
  return (
    // submitted by hand (not <form action>), so React keeps the typed values when there is an error
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => run(fd));
      }}
      className="grid gap-5"
    >
      {groups.map((g) => (
        <section key={g} className={`${card} p-5 md:p-7`}>
          <h2 className="m-0 mb-5 font-display text-[19px] font-bold">{g}</h2>
          <div className="grid md:grid-cols-2 gap-x-6 gap-y-5">
            {settings.filter((s) => s.group === g).map((s) => (
              <div key={s.key}>
                <label htmlFor={`set-${s.key}`} className={label}>{s.label}</label>
                <input id={`set-${s.key}`} name={s.key} defaultValue={values[s.key] ?? ""} placeholder={s.placeholder ? `Now: ${s.placeholder}` : "Not set"} className={input} />
                <p className={help}>{s.help}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {state?.ok && <Notice kind="ok">{state.ok}</Notice>}
      <div><button className={btn.primary} disabled={pending}>{pending ? "Saving…" : "Save Settings"}</button></div>
    </form>
  );
}
