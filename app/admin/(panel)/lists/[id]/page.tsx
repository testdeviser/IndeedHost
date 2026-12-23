import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ListEditor } from "@/components/admin/ListEditor";
import { requireUser } from "@/lib/auth";
import { getList } from "@/lib/lists";

export async function generateMetadata({ params }: PageProps<"/admin/lists/[id]">): Promise<Metadata> {
  const { id } = await params;
  return { title: getList(id)?.meta.title ?? "List" };
}

export default async function ListPage({ params }: PageProps<"/admin/lists/[id]">) {
  await requireUser();
  const { id } = await params;
  const list = getList(id);
  if (!list) notFound();
  // plain copies: the editor is a client component
  return <ListEditor {...JSON.parse(JSON.stringify(list))} />;
}
