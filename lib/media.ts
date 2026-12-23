import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getDb, UPLOAD_DIR } from "./db";
import { listOverview } from "./lists";
import { adminName, getPage } from "./pages";

/* Images uploaded in the admin panel: saved in data/uploads under a random name, listed in the media table,
   and served at /media/<file> (app/media/[file]/route.ts). Files added while the site runs can't go in public/:
   Next.js only serves what was there at build time. */

export const MAX_BYTES = 8 * 1024 * 1024;
export type MediaItem = { id: number; file: string; name: string; type: string; size: number; created_at: string; url: string };

const KINDS: { type: string; ext: string; test: (b: Buffer) => boolean }[] = [
  { type: "image/png", ext: "png", test: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { type: "image/jpeg", ext: "jpg", test: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/webp", ext: "webp", test: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  { type: "image/gif", ext: "gif", test: (b) => b.subarray(0, 4).toString() === "GIF8" },
];
export const FILE_RX = /^[a-f0-9]{16}-[a-z0-9-]{1,60}\.(png|jpg|webp|gif)$/;
export const typeOf = (file: string) => KINDS.find((k) => file.endsWith("." + k.ext))?.type ?? "application/octet-stream";

/** Checks the file really is a PNG, JPEG, WebP or GIF (by its first bytes, not its name) and saves it. */
export function saveUpload(name: string, bytes: Buffer): MediaItem {
  if (bytes.length > MAX_BYTES) throw new Error("The image is larger than 8 MB.");
  const kind = KINDS.find((k) => k.test(bytes));
  if (!kind) throw new Error("Only PNG, JPEG, WebP and GIF images can be uploaded.");
  const base = path.parse(name).name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "image";
  const file = `${crypto.randomBytes(8).toString("hex")}-${base}.${kind.ext}`;
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, file), bytes);
  const id = Number(
    getDb().prepare("INSERT INTO media (file, name, type, size) VALUES (?, ?, ?, ?)").run(file, name.slice(0, 120), kind.type, bytes.length).lastInsertRowid,
  );
  return { id, file, name, type: kind.type, size: bytes.length, created_at: new Date().toISOString(), url: `/media/${file}` };
}

export function listMedia(): MediaItem[] {
  const rows = getDb().prepare("SELECT * FROM media ORDER BY id DESC").all() as Omit<MediaItem, "url">[];
  return rows.map((r) => ({ ...r, url: `/media/${r.file}` }));
}

export function deleteMedia(id: number) {
  const row = getDb().prepare("SELECT file FROM media WHERE id = ?").get(id) as { file: string } | undefined;
  if (!row) return;
  getDb().prepare("DELETE FROM media WHERE id = ?").run(id);
  if (FILE_RX.test(row.file)) fs.rmSync(path.join(UPLOAD_DIR, row.file), { force: true });
}

const listName = (id: string) => listOverview().find((l) => l.id === id)?.title ?? id;

/** Where an image is still used (pages, header, lists, settings, posts), so it isn't deleted by mistake. */
export function mediaUsage(url: string): string[] {
  const db = getDb();
  const pageName = (slug: string) => {
    const p = getPage(slug);
    return p ? adminName(p) : slug;
  };
  const rows = <T>(sql: string, n = 1) => db.prepare(sql).all(...Array<string>(n).fill(url)) as T[];
  return [
    ...rows<{ page: string }>("SELECT DISTINCT page FROM texts WHERE instr(value, ?) > 0").map((r) => `Page: ${pageName(r.page)}`),
    ...rows<{ part: string }>("SELECT part FROM site_parts WHERE instr(data, ?) > 0").map((r) => (r.part === "header" ? "Logo in the Header" : "Footer")),
    ...rows<{ id: string }>("SELECT id FROM lists WHERE instr(items, ?) > 0").map((r) => `List: ${listName(r.id)}`),
    ...rows<{ key: string }>("SELECT key FROM settings WHERE instr(value, ?) > 0").map(() => "Browser Tab Icon"),
    ...rows<{ title: string }>("SELECT title FROM posts WHERE cover = ? OR author_photo = ? OR instr(body, ?) > 0", 3).map((r) => `Post: ${r.title}`),
  ];
}
