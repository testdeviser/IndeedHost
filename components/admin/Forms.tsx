"use client";

import { startTransition, useActionState, useId } from "react";
import type { FormState } from "@/app/admin/actions";
import { btn, help, input, label, Notice } from "./ui";

type Field = { name: string; label: string; type?: string; autoComplete?: string; help?: string; required?: boolean; defaultValue?: string };

/** A simple form tied to a server action: fields, one button, and the action's message. */
export function ActionForm({
  action, fields, submit, hidden, resetOnOk = true,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
  hidden?: Record<string, string>;
  resetOnOk?: boolean;
}) {
  const [state, run, pending] = useActionState(action, undefined);
  const uid = useId();
  return (
    // submitted by hand (not <form action>), so React doesn't empty the fields when the action answers with an error
    <form
      key={resetOnOk && state?.ok ? state.ok : "form"}
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => run(fd));
      }}
      className="grid gap-4.5"
    >
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {fields.map((f) => (
        <div key={f.name}>
          <label htmlFor={`${uid}-${f.name}`} className={label}>{f.label}</label>
          <input id={`${uid}-${f.name}`} name={f.name} type={f.type || "text"} autoComplete={f.autoComplete} required={f.required ?? true} defaultValue={f.defaultValue} className={input} />
          {f.help && <p className={help}>{f.help}</p>}
        </div>
      ))}
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      {state?.ok && <Notice kind="ok">{state.ok}</Notice>}
      <div>
        <button type="submit" className={btn.primary} disabled={pending}>{pending ? "Please Wait…" : submit}</button>
      </div>
    </form>
  );
}
