import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { getSettings, SETTINGS } from "@/lib/settings";

export const metadata: Metadata = { title: "Site Settings" };

export default async function SettingsPage() {
  await requireUser();
  return (
    <>
      <PageHead title="Site Settings" sub="Contact details and social links used across the whole website. Each one replaces the placeholder everywhere it appears. Leave a field empty to keep the current text." />
      <SettingsForm settings={SETTINGS} values={getSettings()} />
    </>
  );
}
