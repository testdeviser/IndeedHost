"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { duplicatePostAction } from "@/app/admin/(panel)/blog/actions";
import { Badge, card, input } from "./ui";

export type PostRow = { id: number; slug: string; title: string; category: string; date: string; state: "Published" | "Scheduled" | "Draft" };
const TONE = { Published: "green", Scheduled: "violet", Draft: "amber" } as const;
const SHOW = ["All", "Published", "Scheduled", "Draft"] as const;
const action = "text-[13px] font-semibold text-violet whitespace-nowrap";

/** The blog posts, with a search box and a filter by status. */
export function PostList({ posts }: { posts: PostRow[] }) {
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<(typeof SHOW)[number]>("All");
  const [pending, start] = useTransition();
  const count = (s: (typeof SHOW)[number]) => (s === "All" ? posts.length : posts.filter((p) => p.state === s).length);
  const q = query.trim().toLowerCase();
  const found = posts.filter((p) => (show === "All" || p.state === show) && (!q || `${p.title} ${p.category} ${p.slug}`.toLowerCase().includes(q)));
  const cols = "xl:grid-cols-[1fr_140px_120px_110px_150px]";

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <input type="search" aria-label="Find a post" placeholder="Find a Post…" className={`${input} sm:w-72`} value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
          {SHOW.map((s) => (
            <button key={s} type="button" aria-pressed={show === s} onClick={() => setShow(s)}
              className={`h-9.5 px-3.5 rounded-full border-[1.5px] border-solid font-[inherit] text-[13.5px] font-semibold cursor-pointer inline-flex items-center gap-2 ${show === s ? "bg-lilac border-a-lilac-edge text-a-brand-deep" : "bg-a-surface border-line text-muted hover:border-magenta"}`}>
              {s} <span className="text-[12px] opacity-80">{count(s)}</span>
            </button>
          ))}
        </div>
      </div>
      <div className={`${card} overflow-hidden`}>
        <div className={`hidden xl:grid ${cols} gap-4 px-6 h-11 items-center text-[12.5px] font-semibold uppercase tracking-[0.04em] text-muted bg-a-soft`}>
          <span>Title</span><span>Category</span><span>Date</span><span>Status</span><span />
        </div>
        {found.map((p) => (
          <div key={p.id} className={`flex flex-wrap xl:grid ${cols} gap-x-4 gap-y-2 px-5 md:px-6 min-h-16 py-3.5 xl:py-3 items-center border-t border-solid border-line border-x-0 border-b-0`}>
            <Link href={`/admin/blog/${p.id}`} className="min-w-0 max-xl:w-full font-semibold hover:text-violet">
              <span className="block truncate">{p.title}</span>
              <small className="block truncate font-normal text-[12.5px] text-muted">/blog/{p.slug}</small>
            </Link>
            <span className="text-[14px]">{p.category}</span>
            <span className="text-[14px] text-muted">{p.date}</span>
            <span><Badge tone={TONE[p.state]}>{p.state}</Badge></span>
            <span className="flex justify-end gap-4 max-xl:ml-auto">
              <button type="button" disabled={pending} title="Make a copy as a draft" onClick={() => start(() => duplicatePostAction(p.id))}
                className={`${action} border-0 bg-transparent p-0 font-[inherit] cursor-pointer disabled:opacity-50`}>Duplicate</button>
              {p.state === "Published" && <a href={`/blog/${p.slug}`} target="_blank" rel="noopener" className={action}>View&nbsp;↗</a>}
            </span>
          </div>
        ))}
        {found.length === 0 && <p className="m-0 px-6 py-10 text-center text-muted">{posts.length ? "No posts found. Try another word or status." : "No posts yet."}</p>}
      </div>
    </>
  );
}
