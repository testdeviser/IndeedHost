import type { Metadata } from "next";
import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { listMedia, mediaUsage } from "@/lib/media";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage() {
  await requireUser();
  const items = listMedia().map((m) => ({ ...m, usedIn: mediaUsage(m.url) }));
  return (
    <>
      <PageHead title="Media" sub="Every image uploaded for the website. Use them in any image field of Pages and Blog." />
      <MediaLibrary items={items} />
    </>
  );
}
