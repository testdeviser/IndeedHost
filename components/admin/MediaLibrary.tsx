"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { removeMedia } from "@/app/admin/(panel)/media/actions";
import { Badge, btn, card, input, Notice } from "./ui";

type Item = { id: number; url: string; name: string; size: number; created_at: string; usedIn: string[] };

const line = "fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round]";
const PICTURE = "M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 100-.01";

/** Where an uploaded image can be used, for the empty library. */
const PLACES = [
  { href: "/admin/pages", name: "Pages", about: "Photos and pictures in any section", icon: "M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6" },
  { href: "/admin/blog", name: "Blog", about: "Cover pictures and images in posts", icon: "M5 19V5h10l4 4v10zM9 9h4M9 13h6M9 16h6" },
  { href: "/admin/header-footer", name: "Header & Footer", about: "Your logo on every page", icon: "M4 5h16v4H4zM4 15h16v4H4zM8 11v2M16 11v2" },
];

const sizeText = (bytes: number) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`);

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

  const uploadButton = (
    <button type="button" className={btn.primary} disabled={busy} onClick={() => fileRef.current?.click()}>
      <svg viewBox="0 0 24 24" className={`size-4.5 stroke-2 ${line}`} aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></svg>
      {busy ? "Uploading…" : "Upload Images"}
    </button>
  );

  return (
    <>
      <input ref={fileRef} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { if (e.target.files?.length) upload(e.target.files); e.target.value = ""; }} />
      {error && <div className="mb-5"><Notice kind="error">{error}</Notice></div>}
      {items.length === 0 ? (
        <section className={`${card} overflow-hidden`}>
          <div className="flex flex-col items-center px-5 py-10 md:py-14 text-center">
            {/* three pictures, one in front */}
            <div className="relative w-44 h-24 mb-7" aria-hidden="true">
              {["left-0 -rotate-8", "right-0 rotate-8"].map((side) => (
                <span key={side} className={`absolute top-3 ${side} w-24 h-19 grid place-items-center rounded-[14px] bg-lilac border border-solid border-a-lilac-line text-a-lilac-edge`}>
                  <svg viewBox="0 0 24 24" className={`size-7 stroke-[1.6] ${line}`}><path d={PICTURE} /></svg>
                </span>
              ))}
              <span className="absolute inset-x-0 mx-auto top-0 w-28 h-23 grid place-items-center rounded-[16px] bg-grad text-white border-4 border-solid border-a-surface shadow-grad">
                <svg viewBox="0 0 24 24" className={`size-9 stroke-[1.6] ${line}`}><path d={PICTURE} /></svg>
              </span>
            </div>
            <h2 className="m-0 font-display text-[22px] md:text-[26px] leading-[1.2] font-bold tracking-[-0.02em]">Upload Your First Image</h2>
            <p className="mt-2 mb-6 max-w-[440px] text-[15px] leading-[1.6] text-muted">All your images are kept here, ready to use on any page or blog post. You can choose several at once.</p>
            {uploadButton}
            <ul className="mt-6 mb-0 p-0 list-none flex flex-wrap justify-center gap-1.5" aria-label="Allowed images">
              {["PNG", "JPEG", "WebP", "GIF", "Up to 8 MB Each"].map((t) => <li key={t}><Badge>{t}</Badge></li>)}
            </ul>
          </div>
          <div className="border-0 border-t border-solid border-line bg-a-soft px-5 md:px-7 py-6">
            <h3 className="mt-0 mb-3.5 text-[13.5px] font-semibold text-muted">Where You Can Use Them</h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {PLACES.map((p) => (
                <Link key={p.href} href={p.href} className="flex items-center gap-3.5 rounded-[14px] border border-solid border-line bg-a-surface p-3.5 hover:border-a-edge">
                  <span className="size-10 flex-none grid place-items-center rounded-[11px] bg-lilac text-a-brand">
                    <svg viewBox="0 0 24 24" className={`size-5 stroke-[1.8] ${line}`} aria-hidden="true"><path d={p.icon} /></svg>
                  </span>
                  <span className="min-w-0">
                    <b className="block text-[14.5px] font-semibold leading-[1.35] text-ink">{p.name}</b>
                    <small className="block text-[13px] leading-[1.4] text-muted">{p.about}</small>
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <>
          <div className={`${card} flex max-md:flex-col md:items-center gap-3 md:gap-4 p-3.5 md:pl-6 mb-5`}>
            <div className="flex-1 min-w-0 max-md:px-1">
              <b className="block text-[15px] font-semibold leading-[1.35]">{items.length} {items.length === 1 ? "Image" : "Images"} · {sizeText(items.reduce((n, m) => n + m.size, 0))}</b>
              <small className="block text-[13px] leading-[1.4] text-muted">PNG, JPEG, WebP or GIF, up to 8 MB each</small>
            </div>
            <input type="search" aria-label="Find an image" placeholder="Find an Image…" className={`${input} md:w-60`} value={query} onChange={(e) => setQuery(e.target.value)} />
            {uploadButton}
          </div>
          {found.length === 0 ? (
            <div className={`${card} p-10 text-center text-muted`}>No images found. Try another name.</div>
          ) : (
            <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4 md:gap-5">
              {found.map((m) => (
                <figure key={m.id} className={`${card} m-0 p-2.5 flex flex-col`}>
                  {/* eslint-disable-next-line @next/next/no-img-element -- uploaded images */}
                  <img src={m.url} alt={m.name} className="block w-full aspect-[4/3] object-cover rounded-[12px] bg-a-dim" />
                  <figcaption className="flex-1 flex flex-col px-1.5 pt-3.5 pb-1.5">
                    <b className="block truncate text-[14.5px] font-semibold" title={m.name}>{m.name}</b>
                    <span className="mt-2 flex items-center justify-between gap-2">
                      <small className="text-[13px] text-muted">{sizeText(m.size)}</small>
                      <Badge tone={m.usedIn.length ? "green" : "grey"}>{m.usedIn.length ? `Used in ${m.usedIn.length} ${m.usedIn.length === 1 ? "Place" : "Places"}` : "Not Used"}</Badge>
                    </span>
                    {m.usedIn.length > 0 && <small className="mt-1.5 block truncate text-[12.5px] text-muted" title={m.usedIn.join("\n")}>{m.usedIn.join(", ")}</small>}
                    <div className="flex gap-2 mt-auto pt-3.5">
                      <button type="button" className={`${btn.small} flex-1`} onClick={() => { navigator.clipboard.writeText(location.origin + m.url); setCopied(m.id); }}>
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
      )}
    </>
  );
}
