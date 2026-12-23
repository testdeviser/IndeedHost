import type { Metadata } from "next";
import Link from "next/link";
import { Badge, card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { listOverview } from "@/lib/lists";

export const metadata: Metadata = { title: "FAQ, Reviews & Team" };

const date = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });

export default async function ListsPage() {
  await requireUser();
  const lists = listOverview();
  return (
    <>
      <PageHead title="FAQ, Reviews & Team" sub="Add, remove and reorder questions, customer reviews and team members. Changes show on the website as soon as you save." />
      {(["FAQ", "Reviews", "Team"] as const).map((group) => (
        <section key={group} className="mb-8">
          <h2 className="mt-0 mb-3 text-[13px] font-semibold uppercase tracking-[0.06em] text-muted">{group}</h2>
          <div className={`${card} overflow-hidden`}>
            {lists.filter((l) => l.group === group).map((l, i) => (
              <Link
                key={l.id}
                href={`/admin/lists/${l.id}`}
                className={`flex items-center max-md:flex-wrap gap-x-4 gap-y-2 px-5 md:px-6 min-h-17 py-3 md:py-2 hover:bg-[#FCF8F6] ${i ? "border-t border-solid border-line border-x-0 border-b-0" : ""}`}
              >
                <span className="flex-1 min-w-0 max-md:basis-full">
                  <b className="block truncate font-semibold">{l.title}</b>
                  <small className="block truncate text-[12.5px] text-muted">{l.where}</small>
                </span>
                <span className="text-[13.5px] text-muted whitespace-nowrap">
                  {l.count} {l.count === 1 ? l.noun : l.plural}
                </span>
                {l.changed ? <Badge tone="violet">Changed {date(l.changed)}</Badge> : <Badge>Original</Badge>}
                <span className="text-muted max-md:ml-auto" aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
