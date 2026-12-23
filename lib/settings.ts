import * as cheerio from "cheerio";
import { getDb } from "./db";

/* Site settings: contact details and social links that appear on many pages.
   Each setting has the value the page files use today (mostly placeholders); when it is changed in the admin,
   applySettings() swaps it in everywhere it appears (text, links, copy buttons). */

export type Setting = { key: string; label: string; help: string; placeholder: string; group: string; image?: boolean };

export const SETTINGS: Setting[] = [
  { key: "email", group: "Contact Details", label: "Support Email", help: "Shown in the footer, on the Contact page and in the legal pages.", placeholder: "support@indeedhost.com" },
  { key: "phone", group: "Contact Details", label: "Phone (India)", help: "Shown on the Contact page with a Call button. Write it the way people should read it, e.g. +91 98765 43210.", placeholder: "+91 XXXXX XXXXX" },
  { key: "phone_intl", group: "Contact Details", label: "Phone (International)", help: "The second number on the Contact page, for customers outside India.", placeholder: "+XX XXX XXX XXXX" },
  { key: "whatsapp", group: "Contact Details", label: "WhatsApp Number", help: "With country code, e.g. +91 98765 43210. Used by the WhatsApp links in the footer and on the Support page.", placeholder: "" },
  { key: "instagram", group: "Social Links", label: "Instagram", help: "Full address, e.g. https://instagram.com/indeedhost", placeholder: "" },
  { key: "x", group: "Social Links", label: "X (Twitter)", help: "Full address, e.g. https://x.com/indeedhost", placeholder: "" },
  { key: "linkedin", group: "Social Links", label: "LinkedIn", help: "Full address of the company page.", placeholder: "" },
  { key: "youtube", group: "Social Links", label: "YouTube", help: "Full address of the channel.", placeholder: "" },
  { key: "icon", group: "Browser Tab Icon", label: "Icon Picture", help: "The small picture in the browser tab. Use a square PNG, 128 × 128 or larger. Without one, the IndeedHost lightning icon is shown.", placeholder: "", image: true },
];

/** What the page files contain today, for each setting. */
const DEFAULT_EMAIL = "support@indeedhost.com";
const DEFAULT_PHONE = { text: "+91 XXXXX XXXXX", tel: "tel:+910000000000" };
const DEFAULT_PHONE_INTL = { text: "+XX XXX XXX XXXX", tel: "tel:+000000000000" };
const SOCIAL_LABEL: Record<string, string> = { instagram: "Instagram", x: "X", linkedin: "LinkedIn", youtube: "YouTube" };

export function getSettings(): Record<string, string> {
  const rows = getDb().prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

export function saveSettings(values: Record<string, string>) {
  const db = getDb();
  const del = db.prepare("DELETE FROM settings WHERE key = ?");
  const put = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value");
  for (const s of SETTINGS) {
    const v = (values[s.key] ?? "").trim();
    if (!v) del.run(s.key);
    else put.run(s.key, v);
  }
}

export function checkSettings(values: Record<string, string>): string[] {
  const errors: string[] = [];
  const v = (k: string) => (values[k] ?? "").trim();
  if (v("email") && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v("email"))) errors.push("Support Email is not an email address.");
  for (const k of ["phone", "phone_intl", "whatsapp"])
    if (v(k) && !/^\+?[\d\s()-]{7,20}$/.test(v(k))) errors.push(`${SETTINGS.find((s) => s.key === k)!.label}: use digits, spaces and an optional + only.`);
  for (const k of Object.keys(SOCIAL_LABEL))
    if (v(k) && !/^https:\/\/\S+$/.test(v(k))) errors.push(`${SETTINGS.find((s) => s.key === k)!.label}: start the address with https://`);
  if (v("icon") && !/^(\/media\/|https:\/\/)\S+$/.test(v("icon"))) errors.push("Browser Tab Icon: upload a picture, or start the address with https://");
  return errors;
}

const digits = (s: string) => s.replace(/\D/g, "");
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Puts the saved settings into finished page HTML (page, header and footer together). */
export function applySettings(raw: string, s = getSettings()): string {
  // an arrow stays on the same line as the word before it ("Help Me Choose →"), also in texts typed in the admin
  const html = raw.replace(/\s+(?=[→↗])/g, "\u00a0");
  if (!Object.keys(s).length) return html;
  let out = html;
  if (s.email) out = out.split(DEFAULT_EMAIL).join(esc(s.email));
  if (s.phone) out = out.split(DEFAULT_PHONE.tel).join(`tel:+${digits(s.phone)}`).split(DEFAULT_PHONE.text).join(esc(s.phone));
  if (s.phone_intl)
    out = out.split(DEFAULT_PHONE_INTL.tel).join(`tel:+${digits(s.phone_intl)}`).split(DEFAULT_PHONE_INTL.text).join(esc(s.phone_intl));
  const social = Object.keys(SOCIAL_LABEL).filter((k) => s[k]);
  if (s.whatsapp || social.length) {
    const $ = cheerio.load(out, { xml: { xmlMode: false, decodeEntities: false } }, false);
    if (s.whatsapp) {
      const wa = `https://wa.me/${digits(s.whatsapp)}`;
      $('a[aria-label="WhatsApp"]').attr("href", wa);
      $('a[href="#"]').filter((_, a) => /whatsapp/i.test($(a).text())).attr("href", wa);
    }
    for (const k of social) $(`footer a[aria-label="${SOCIAL_LABEL[k]}"]`).attr("href", s[k]);
    out = $.html();
  }
  return out;
}
