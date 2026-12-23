import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/SettingsForm";
import { btn, card, PageHead } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { backupSize } from "@/lib/backup";
import { getSettings, SETTINGS } from "@/lib/settings";

export const metadata: Metadata = { title: "Site Settings" };

export default async function SettingsPage() {
  await requireUser();
  return (
    <>
      <PageHead title="Site Settings" sub="Contact details and social links used across the whole website. Each one replaces the placeholder everywhere it appears. Leave a field empty to keep the current text." />
      <SettingsForm settings={SETTINGS} values={getSettings()} />
      <section className={`${card} mt-5 p-5 md:p-7`}>
        <h2 className="m-0 mb-1 font-display text-[19px] font-bold">Backup</h2>
        <p className="mt-0 mb-5 text-[14px] leading-[1.6] text-muted max-w-[720px]">
          One file with everything you changed here: page texts, lists, blog posts, settings, admin accounts and uploaded images, plus what visitors send through the website&apos;s forms. Download it
          regularly and keep it somewhere private, because it includes your customers&apos; messages.
        </p>
        <a href="/admin/api/backup" className={btn.secondary}>Download Backup <span className="max-[374px]:hidden">({backupSize()})</span></a>
      </section>
    </>
  );
}
