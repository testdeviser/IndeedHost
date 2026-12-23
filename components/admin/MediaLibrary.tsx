"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { removeMedia } from "@/app/admin/(panel)/media/actions";
import { btn, card, input, Notice } from "./ui";

type Item = { id: number; url: string; name: string; size: number; created_at: string; usedIn: string[] };

export function MediaLibrary({ items }: { items: Item[] }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState<number>();
  const [, startRemoving] = useTransition();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = items.filter((m) => !q || m.name.toLowerCase().includes(q));

  async function upload(files: FileList) {
    setBusy(true);
    setError("");
    for (const f of Array.from(files)) {
      const fd = new FormData();
      fd.append("file", f);
      const res = await fetch("/admin/api/upload", { method: "POST", body: fd });
      if (!res.ok) setError(`${f.name}: ${(await res.json()).error}`);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6">
        <button type="button" className={btn.primary} disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? "Uploading…" : "Upload Images"}</button>
        <span className="text-[13.5px] text-muted">PNG, JPEG, WebP or GIF, up to 8 MB each.</span>
        {items.length > 0 && <input type="search" aria-label="Find an image" placeholder="Find an Image…" className={`${input} sm:w-64 md:ml-auto`} value={query} onChange={(e) => setQuery(e.target.value)} />}
        <input ref={fileRef} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ""; }} />
      </div>
      {error && <div className="mb-5"><Notice kind="error">{error}</Notice></div>}
      {items.length === 0 ? (
        <div className={`${card} p-10 text-center text-muted`}>No images yet. Upload one here, or from any image field in Pages and Blog.</div>
      ) : found.length === 0 ? (
        <div className={`${card} p-10 text-center text-muted`}>No images found. Try another name.</div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-4">
          {found.map((m) => (
            <figure key={m.id} className={`${card} m-0 overflow-hidden`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- uploaded images */}
              <img src={m.url} alt={m.name} className="block w-full aspect-[4/3] object-cover bg-a-dim" />
              <figcaption className="p-3 md:p-4">
                <b className="block truncate text-[13.5px]" title={m.name}>{m.name}</b>
                <small className="block text-[12px] text-muted">{(m.size / 1024).toFixed(0)} KB · {m.usedIn.length ? `Used in ${m.usedIn.length} ${m.usedIn.length === 1 ? "place" : "places"}` : "Not used"}</small>
                {m.usedIn.length > 0 && <small className="block truncate text-[12px] text-muted" title={m.usedIn.join("\n")}>{m.usedIn.join(", ")}</small>}
                <div className="flex flex-wrap gap-2 mt-3">
                  <button type="button" className={btn.small} onClick={() => { navigator.clipboard.writeText(location.origin + m.url); setCopied(m.id); }}>
                    {copied === m.id ? "Copied" : "Copy Address"}
                  </button>
                  <button
                    type="button"
                    className={`${btn.small} hover:border-a-bad-line hover:text-a-bad`}
                    onClick={() => {
                      const warn = m.usedIn.length ? `\n\nIt is still used here:\n${m.usedIn.join("\n")}\n\nThose places will show a broken image.` : "";
                      if (confirm(`Delete “${m.name}”? This can't be undone.${warn}`)) startRemoving(() => removeMedia(m.id));
                    }}
                  >
                    Delete
                  </button>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
