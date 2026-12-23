"use client";

import { useRef, useState } from "react";
import { btn } from "./ui";

type Media = { id: number; url: string; name: string };

/** Pick an image: upload a new one, choose one from the media library, or paste an image address.
    removable: also a Remove button, for pictures that may be left empty (the file stays in Media). */
export function ImagePicker({ value, onChange, disabled, removable }: { value: string; onChange: (url: string) => void; disabled?: boolean; removable?: boolean }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [library, setLibrary] = useState<Media[] | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/admin/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    setBusy(false);
    if (!res.ok) return setError(data.error || "Upload failed.");
    onChange(data.url);
    setLibrary((l) => (l ? [data, ...l] : l));
  }
  async function openLibrary() {
    if (library) return setLibrary(null);
    const res = await fetch("/admin/api/media");
    setLibrary(res.ok ? await res.json() : []);
  }

  return (
    <div>
      <div className="flex items-start gap-4 max-[439px]:flex-col">
        <div className="size-24 flex-none rounded-[12px] border border-solid border-line bg-a-dim overflow-hidden grid place-items-center">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- a preview of any address, including uploads
            <img src={value} alt="" className="block size-full object-cover" />
          ) : (
            <span className="text-[12px] text-muted">No Image</span>
          )}
        </div>
        <div className="min-w-0 flex-1 max-[439px]:w-full">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn.small} disabled={disabled || busy} onClick={() => fileRef.current?.click()}>
              {busy ? "Uploading…" : "Upload Image"}
            </button>
            <button type="button" className={btn.small} disabled={disabled} onClick={openLibrary}>
              {library ? "Close Library" : "Choose From Library"}
            </button>
            {removable && value && (
              <button type="button" className={`${btn.small} hover:border-a-bad-line hover:text-a-bad`} disabled={disabled || busy} onClick={() => { setError(""); onChange(""); }}>
                Remove
              </button>
            )}
          </div>
          <input
            type="url"
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            placeholder="or paste an image address (https://…)"
            className="mt-2 block w-full h-9 rounded-[9px] border-[1.5px] border-solid border-line bg-a-surface px-3 font-[inherit] text-[13px] text-muted outline-none focus:border-violet"
          />
          {error && <p className="mt-1.5 mb-0 text-[12.5px] text-a-bad">{error}</p>}
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
      {library && (
        <div className="mt-3 rounded-[12px] border border-solid border-line bg-a-soft p-3 max-h-64 overflow-y-auto">
          {library.length === 0 ? (
            <p className="m-0 text-[13px] text-muted">No images uploaded yet.</p>
          ) : (
            <div className="grid grid-cols-4 md:grid-cols-6 gap-2">
              {library.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  title={m.name}
                  onClick={() => {
                    onChange(m.url);
                    setLibrary(null);
                  }}
                  className={`p-0 aspect-square rounded-[10px] overflow-hidden cursor-pointer bg-a-surface border-2 border-solid ${value === m.url ? "border-violet" : "border-transparent hover:border-a-edge"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- library thumbnails */}
                  <img src={m.url} alt={m.name} className="block size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
