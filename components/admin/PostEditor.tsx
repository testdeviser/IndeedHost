"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { deletePostAction, previewMarkdown, savePostAction } from "@/app/admin/(panel)/blog/actions";
import type { Post } from "@/lib/blog";
import { ImagePicker } from "./ImagePicker";
import { btn, card, help, input, label, textarea, saveBar, SaveNotice, stickyHead } from "./ui";

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

/* Toolbar: each button wraps the selected text, or inserts an example where the cursor is. */
const TOOLS: { label: string; title: string; before: string; after?: string; sample: string; block?: boolean }[] = [
  { label: "H2", title: "Heading", before: "## ", sample: "Heading", block: true },
  { label: "H3", title: "Small Heading", before: "### ", sample: "Small heading", block: true },
  { label: "B", title: "Bold", before: "**", after: "**", sample: "bold text" },
  { label: "I", title: "Italic", before: "*", after: "*", sample: "italic text" },
  { label: "Link", title: "Link", before: "[", after: "](https://)", sample: "link text" },
  { label: "• List", title: "Bullet List", before: "- ", sample: "First point\n- Second point", block: true },
  { label: "1. List", title: "Numbered List", before: "1. ", sample: "First step\n2. Second step", block: true },
  { label: "Highlight", title: "Highlighted Paragraph", before: "> ", sample: "An important sentence, shown larger.", block: true },
  { label: "Image", title: "Image With Caption", before: "![Describe the picture](", after: ' "Caption under the picture")', sample: "https://", block: true },
  { label: "Button Box", title: "Call-to-Action Box", before: "[[cta: ", after: " | One line of text | Button Text | /pricing]]", sample: "Box Title", block: true },
];

export function PostEditor({
  post, categories, articleClass, initialPreview,
}: {
  post: Post;
  categories: { key: string; label: string }[];
  articleClass: string;
  initialPreview: string;
}) {
  const router = useRouter();
  const [id, setId] = useState(post.id); // 0 until a new post is first saved
  const [f, setF] = useState(post);
  const [saved, setSaved] = useState(post);
  const [slugTouched, setSlugTouched] = useState(post.id > 0);
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [preview, setPreview] = useState(initialPreview);
  const [msg, setMsg] = useState<{ ok?: string; error?: string }>();
  const [pending, start] = useTransition();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const dirty = JSON.stringify(f) !== JSON.stringify(saved);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const set = <K extends keyof Post>(k: K, v: Post[K]) =>
    setF((s) => ({ ...s, [k]: v, ...(k === "title" && !slugTouched ? { slug: slugify(String(v)) } : {}) }));

  function tool(t: (typeof TOOLS)[number]) {
    const el = bodyRef.current!;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const chosen = value.slice(a, b) || t.sample;
    // a block starts after a blank line
    const before = value.slice(0, a);
    const lead = !t.block || !before.trim() || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const text = lead + t.before + chosen + (t.after ?? "") + (t.block ? "\n\n" : "");
    const next = value.slice(0, a) + text + value.slice(b);
    set("body", next);
    requestAnimationFrame(() => {
      el.focus();
      const s = a + lead.length + t.before.length;
      el.setSelectionRange(s, s + chosen.length);
    });
  }

  function showPreview() {
    setTab("preview");
    start(async () => setPreview(await previewMarkdown(f.body)));
  }

  function save(status: Post["status"]) {
    setMsg(undefined);
    const next = { ...f, status };
    start(async () => {
      const res = await savePostAction(id, next);
      if (res.error) return setMsg({ error: res.error });
      const done = { ...next, id: res.id!, slug: res.slug! };
      setF(done);
      setSaved(done);
      setSlugTouched(true);
      setMsg({ ok: status === "published" ? "Published. The post is live on the website." : "Saved as a draft. It is not on the website." });
      if (!id) {
        // the new post now has its own address; change it without reloading, so the message stays
        setId(res.id!);
        window.history.replaceState(null, "", `/admin/blog/${res.id}`);
      }
    });
  }

  function remove() {
    if (!confirm(`Delete “${f.title || "this post"}”? This can't be undone.`)) return;
    start(async () => {
      await deletePostAction(id);
      router.push("/admin/blog");
    });
  }

  const live = saved.status === "published";
  return (
    <>
      <div className={stickyHead}>
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 md:flex-nowrap">
          <div className="min-w-0">
            <a href="/admin/blog" className="text-[13px] font-semibold text-muted hover:text-violet">← All Posts</a>
            <h1 className="mt-1.5 mb-0 font-display text-[26px] md:text-[30px] leading-[1.1] font-bold tracking-[-0.025em] truncate">{id ? f.title || "Untitled Post" : "New Post"}</h1>
          </div>
          <div className={saveBar}>
            {id > 0 && live && <a href={`/blog/${saved.slug}`} target="_blank" rel="noopener" className={btn.secondary}>View Post ↗</a>}
            <button type="button" className={btn.secondary} disabled={pending} onClick={() => save("draft")}>{live ? "Unpublish" : "Save Draft"}</button>
            <button type="button" className={btn.primary} disabled={pending || (live && !dirty)} onClick={() => save("published")}>
              {pending ? "Saving…" : live ? (dirty ? "Update Post" : "Published") : "Publish"}
            </button>
          </div>
        </div>
        <SaveNotice msg={msg} />
      </div>

      <div className="grid xl:grid-cols-[minmax(0,1fr)_340px] gap-5 xl:gap-6 items-start">
        <div className="grid gap-5 min-w-0">
          <section className={`${card} p-5 md:p-7 grid gap-5`}>
            <div>
              <label htmlFor="p-title" className={label}>Title</label>
              <input id="p-title" className={`${input} h-13 text-[19px] font-semibold`} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="What Makes a Website Load Fast?" />
            </div>
            <div>
              <label htmlFor="p-slug" className={label}>Web Address</label>
              <div className="flex items-center rounded-[10px] border-[1.5px] border-solid border-line bg-[#FCF8F6] focus-within:border-violet">
                <span className="pl-3.5 text-[14px] text-muted whitespace-nowrap">/blog/</span>
                <input id="p-slug" className="flex-1 min-w-0 h-11 border-0 bg-transparent px-1 font-[inherit] text-[15px] outline-none" value={f.slug}
                  onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
              </div>
              {live && saved.slug !== f.slug && <p className="mt-1.5 mb-0 text-[12.5px] text-amber">Changing the address of a published post breaks links already shared.</p>}
            </div>
            <div>
              <label htmlFor="p-excerpt" className={label}>Short Summary</label>
              <textarea id="p-excerpt" rows={2} className={textarea.replace("min-h-24", "min-h-18")} value={f.excerpt} onChange={(e) => set("excerpt", e.target.value)} />
              <p className={help}>One or two sentences: shown on the blog cards and in Google results. {f.excerpt.length}/160 recommended.</p>
            </div>
          </section>

          <section className={`${card} overflow-hidden`}>
            <div className="flex flex-col items-start gap-2 px-4 py-3 bg-[#FCF8F6] border-b border-solid border-line border-x-0 border-t-0">
              <div className="flex gap-1 p-1 rounded-[11px] bg-white border border-solid border-line">
                {(["write", "preview"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => (t === "preview" ? showPreview() : setTab("write"))}
                    className={`h-8 px-3.5 rounded-[8px] border-0 font-[inherit] text-[13.5px] font-semibold cursor-pointer ${tab === t ? "bg-grad text-white" : "bg-transparent text-muted hover:text-ink"}`}>
                    {t === "write" ? "Write" : "Preview"}
                  </button>
                ))}
              </div>
              {tab === "write" && (
                <div className="flex flex-wrap gap-1 -ml-1">
                  {TOOLS.map((t) => (
                    <button key={t.label} type="button" title={t.title} onClick={() => tool(t)}
                      className="h-8 px-2.5 rounded-[8px] border-0 bg-transparent font-[inherit] text-[13px] font-semibold text-muted cursor-pointer hover:bg-white hover:text-violet">
                      {t.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {tab === "write" ? (
              <textarea ref={bodyRef} value={f.body} onChange={(e) => set("body", e.target.value)} spellCheck
                className="block w-full min-h-[560px] border-0 p-5 md:p-7 font-mono text-[14px] leading-[1.75] text-ink outline-none resize-y bg-white" />
            ) : (
              <div className="p-5 md:p-10 bg-white">
                <article className={articleClass} dangerouslySetInnerHTML={{ __html: preview }} />
              </div>
            )}
            <p className="m-0 px-5 md:px-7 py-4 [overflow-wrap:anywhere] text-[12.5px] leading-[1.6] text-muted bg-[#FCF8F6] border-t border-solid border-line border-x-0 border-b-0">
              <b className="text-ink">How to write:</b> <code>## Heading</code> · <code>**bold**</code> · <code>[link](https://…)</code> · <code>- list</code> ·{" "}
              <code>&gt; highlighted line</code> · <code>![description](image address &quot;caption&quot;)</code> · a blank line starts a new paragraph. Upload images in Media, then copy their address.
            </p>
          </section>
        </div>

        <aside className="grid md:max-xl:grid-cols-2 items-start gap-5 min-w-0 xl:sticky top-[150px]">
          <section className={`${card} p-6 grid gap-4.5`}>
            <div>
              <label htmlFor="p-cat" className={label}>Category</label>
              <select id="p-cat" className={`${input} cursor-pointer`} value={f.category} onChange={(e) => set("category", e.target.value)}>
                {categories.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="p-date" className={label}>Publish Date</label>
              <input id="p-date" type="date" className={input} value={f.published_at} onChange={(e) => set("published_at", e.target.value)} />
              <p className={help}>A future date keeps the post hidden until that day.</p>
            </div>
            <div>
              <label htmlFor="p-tags" className={label}>Tags</label>
              <input id="p-tags" className={input} value={f.tags} onChange={(e) => set("tags", e.target.value)} placeholder="Page Speed, NVMe" />
              <p className={help}>Separate with commas.</p>
            </div>
          </section>
          <section className={`${card} p-6 grid gap-4`}>
            <span className={label}>Cover Image</span>
            <ImagePicker value={f.cover} onChange={(u) => set("cover", u)} />
            <div>
              <label htmlFor="p-alt" className={label}>Cover Description (alt)</label>
              <input id="p-alt" className={input} value={f.cover_alt} onChange={(e) => set("cover_alt", e.target.value)} placeholder="What the picture shows" />
            </div>
          </section>
          <section className={`${card} p-6 grid gap-4`}>
            <div>
              <label htmlFor="p-author" className={label}>Author</label>
              <input id="p-author" className={input} value={f.author} onChange={(e) => set("author", e.target.value)} />
            </div>
            <span className={label}>Author Photo</span>
            <ImagePicker value={f.author_photo} onChange={(u) => set("author_photo", u)} />
          </section>
          {id > 0 && (
            <button type="button" className={btn.danger} disabled={pending} onClick={remove}>Delete Post</button>
          )}
        </aside>
      </div>
    </>
  );
}
