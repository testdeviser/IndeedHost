import type { Metadata } from "next";
import { PriceEditor } from "@/components/admin/PriceEditor";
import { requireUser } from "@/lib/auth";
import { getCatalog } from "@/lib/prices";

export const metadata: Metadata = { title: "Plans & Prices" };

export default async function PricesPage() {
  await requireUser();
  return <PriceEditor groups={getCatalog().groups} />;
}
