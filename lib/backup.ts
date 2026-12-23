import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { DATA_DIR, getDb, UPLOAD_DIR } from "./db";

/* A backup of everything edited in the admin: the database and the uploaded images, as one .tar file that Mac,
   Windows and Linux can open. Unpacked, it is the site's data/ folder. */

const BLOCK = 512;

/** The 512-byte header a .tar file has before each file. */
function header(name: string, size: number, time: number): Buffer {
  const h = Buffer.alloc(BLOCK);
  const oct = (n: number, len: number) => Math.floor(n).toString(8).padStart(len - 1, "0") + "\0";
  h.write(name, 0, 100);
  h.write(oct(0o644, 8), 100);
  h.write(oct(0, 8), 108);
  h.write(oct(0, 8), 116);
  h.write(oct(size, 12), 124);
  h.write(oct(time / 1000, 12), 136);
  h.write("        ", 148); // the checksum counts as spaces while it is added up
  h.write("0", 156);
  h.write("ustar\0" + "00", 257);
  h.write(h.reduce((a, b) => a + b, 0).toString(8).padStart(6, "0") + "\0 ", 148);
  return h;
}
const pad = (size: number) => Buffer.alloc((BLOCK - (size % BLOCK)) % BLOCK);

/** A clean copy of the database, taken while the site runs. Logins that are open now are left out of it. */
function databaseCopy(): Buffer {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ih-backup-"));
  const file = path.join(dir, "site.db");
  try {
    getDb().prepare("VACUUM INTO ?").run(file);
    const copy = new DatabaseSync(file);
    copy.exec("DELETE FROM sessions; VACUUM;");
    copy.close();
    return fs.readFileSync(file);
  } finally {
    fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
}

export async function* backupTar(): AsyncGenerator<Uint8Array> {
  const db = databaseCopy();
  yield header("data/site.db", db.length, Date.now());
  yield db;
  yield pad(db.length);
  for (const name of fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).sort() : []) {
    const file = path.join(UPLOAD_DIR, name);
    const st = fs.statSync(file);
    if (!st.isFile() || name.startsWith(".")) continue;
    const bytes = await fs.promises.readFile(file);
    yield header(`data/uploads/${name}`, bytes.length, st.mtimeMs);
    yield bytes;
    yield pad(bytes.length);
  }
  yield Buffer.alloc(BLOCK * 2);
}

/** About how big the backup will be, e.g. "5.7 MB". */
export function backupSize(): string {
  const size = (f: string) => (fs.existsSync(f) ? fs.statSync(f).size : 0);
  const uploads = fs.existsSync(UPLOAD_DIR) ? fs.readdirSync(UPLOAD_DIR).reduce((n, f) => n + size(path.join(UPLOAD_DIR, f)), 0) : 0;
  return `${Math.max(0.1, (size(path.join(DATA_DIR, "site.db")) + uploads) / 1048576).toFixed(1)} MB`;
}
