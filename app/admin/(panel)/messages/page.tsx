import type { Metadata } from "next";
import Link from "next/link";
import { MessageButtons } from "@/components/admin/MessageButtons";
import { Badge, btn, card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { countMessages, KINDS, listMessages, REPLY_BY, type Message, type Show } from "@/lib/messages";

export const metadata: Metadata = { title: "Messages" };

const TABS: { key: Show; label: string }[] = [
  { key: "new", label: "New" },
  { key: "done", label: "Done" },
  { key: "newsletter", label: "Newsletter" },
];
const EMPTY: Record<Show, string> = {
  new: "No new messages. When someone fills in a form on the website, it shows up here.",
  done: "Nothing here yet. Messages you mark as done move here.",
  newsletter: "Nobody has joined the newsletter yet.",
};
const when = (utc: string) =>
  new Date(utc.replace(" ", "T") + "Z").toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const link = "font-semibold text-violet hover:underline [overflow-wrap:anywhere]";

/** The customer's email or phone number, ready to click. */
function Contact({ m }: { m: Message }) {
  if (!m.contact) return <span>No contact details (this form doesn&apos;t ask for them)</span>;
  if (m.contact.includes("@")) return <a href={`mailto:${m.contact}`} className={link}>{m.contact}</a>;
  const digits = m.contact.replace(/\D/g, "");
  return (
    <span className="inline-flex flex-wrap gap-x-4">
      <a href={`tel:${m.contact.startsWith("+") ? "+" : ""}${digits}`} className={link}>{m.contact}</a>
      {/* WhatsApp needs the country code; a plain 10-digit number is taken as Indian */}
      <a href={`https://wa.me/${digits.length === 10 ? "91" + digits : digits}`} target="_blank" rel="noopener" className={link}>WhatsApp&nbsp;↗</a>
    </span>
  );
}

/* Not in the admin menu (the user's choice, 2026-12-23): open it at /admin/messages. The forms still save here. */
export default async function MessagesPage({ searchParams }: PageProps<"/admin/messages">) {
  await requireUser();
  const want = (await searchParams).show;
  const show = TABS.find((t) => t.key === want)?.key ?? "new";
  const items = listMessages(show);
  return (
    <>
      <PageHead title="Messages" sub="What visitors send through the forms on your website: free call bookings, support requests, website moves, domain transfers and newsletter sign-ups.">
        {items.length > 0 && (
          <a href={`/admin/api/messages?what=${show === "newsletter" ? "newsletter" : "messages"}`} className={btn.secondary}>Download List</a>
        )}
      </PageHead>
      <nav className="flex flex-wrap gap-2 mb-5" aria-label="Messages">
        {TABS.map((t) => (
          <Link key={t.key} href={t.key === "new" ? "/admin/messages" : `/admin/messages?show=${t.key}`} aria-current={show === t.key ? "page" : undefined}
            className={`h-9.5 px-4 rounded-full border-[1.5px] border-solid text-[14px] font-semibold inline-flex items-center gap-2 ${show === t.key ? "bg-grad bg-origin-border border-transparent text-white" : "bg-a-surface border-line text-ink hover:border-magenta"}`}>
            {t.label}
            <span className={`text-[11.5px] px-1.5 rounded-full ${show === t.key ? "bg-white/25" : "bg-lilac text-violet"}`}>{countMessages(t.key)}</span>
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <div className={`${card} p-10 text-center text-muted`}>{EMPTY[show]}</div>
      ) : show === "newsletter" ? (
        <div className={`${card} overflow-hidden`}>
          {items.map((m) => (
            <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 px-5 md:px-6 py-3 border-0 border-t first:border-t-0 border-solid border-line">
              <span className="min-w-0"><a href={`mailto:${m.contact}`} className={link}>{m.contact}</a><small className="block text-[12.5px] text-muted">Joined {when(m.created_at)}</small></span>
              <MessageButtons id={m.id} done={false} who={m.contact} newsletter />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((m) => (
            <article key={m.id} className={`${card} p-5 md:p-6 min-w-0`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <Badge tone="violet">{KINDS[m.kind]}</Badge>
                {m.topic && <Badge>{m.topic}</Badge>}
                <small className="text-[12.5px] text-muted sm:ml-auto">{when(m.created_at)}{m.ref && ` · ${m.ref}`}</small>
              </div>
              <h2 className="mt-3 mb-0 font-display text-[19px] font-bold [overflow-wrap:anywhere]">{m.name || m.site}</h2>
              {m.body && <p className="mt-2 mb-0 leading-[1.6] whitespace-pre-line [overflow-wrap:anywhere]">{m.body}</p>}
              <dl className="mt-4 mb-4 grid sm:grid-cols-[auto_minmax(0,1fr)] gap-x-5 sm:gap-y-1.5 text-[14px] [&_dt]:text-muted [&_dd]:m-0 max-sm:[&_dd]:mb-2">
                <dt>Contact</dt><dd><Contact m={m} /></dd>
                {m.reply_by && <><dt>Wants a Reply By</dt><dd>{REPLY_BY[m.reply_by]}</dd></>}
                {m.site && m.name && <><dt>Website</dt><dd className="[overflow-wrap:anywhere]">{m.site}</dd></>}
              </dl>
              <MessageButtons id={m.id} done={!!m.done} who={m.name || m.site} />
            </article>
          ))}
        </div>
      )}
    </>
  );
}
