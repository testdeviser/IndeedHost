import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { DocEditor } from "@/components/admin/DocEditor";
import { PageEditor } from "@/components/admin/PageEditor";
import { requireUser } from "@/lib/auth";
import { CHROME, getEdits, getRepeats, pageFields } from "@/lib/content";
import { getDoc, isDocPage } from "@/lib/docs";
import { adminName, getPage } from "@/lib/pages";
import { reusablePages } from "@/lib/reuse";

export const metadata: Metadata = { title: "Edit Page" };

const NOTES: Record<string, string> = {
  index: "The three blog cards on the homepage show your latest posts: change them in Blog.",
  blog: "The post cards and category counts come from your posts: change them in Blog.",
  "blog-post": "This is the design every blog post uses. The article itself, its title, cover and tags are written per post in Blog; here you can change the parts around it (newsletter box, “Keep Reading” heading, share labels).",
};

export default async function EditPage({ params }: PageProps<"/admin/pages/[page]">) {
  await requireUser();
  const { page } = await params;
  if (page in CHROME) redirect("/admin/header-footer"); // the header and footer have their own screen
  const info = getPage(page);
  const chrome = page in CHROME;
  if ((!info && !chrome) || page === "404" || info?.converted) notFound();
  const edits = getEdits(page);
  // the legal pages are simple documents with a rich text editor
  if (info && isDocPage(page)) {
    return (
      <DocEditor
        page={page}
        route={info.route}
        initial={{ ...getDoc(page) }}
        seo={{ title: edits.get("_title") ?? info.title, description: edits.get("_desc") ?? info.description ?? "", defaultTitle: info.title, defaultDescription: info.description ?? "" }}
      />
    );
  }
  const title = chrome ? (page === "_nav" ? "Header" : "Footer") : adminName(info!);
  return (
    <PageEditor
      page={page}
      title={title}
      route={chrome ? "/" : info!.route}
      note={chrome ? `Shown on every page of the website.` : NOTES[page]}
      groups={pageFields(page)}
      repeats={getRepeats(page)}
      reusable={reusablePages()}
      saved={Object.fromEntries([...edits].filter(([k]) => !k.startsWith("_")))}
      seo={chrome ? undefined : { title: edits.get("_title") ?? info!.title, description: edits.get("_desc") ?? info!.description ?? "", defaultTitle: info!.title, defaultDescription: info!.description ?? "" }}
    />
  );
}
