import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const file = resolve(
  "supabase/migrations/20261202010000_cms_rbac_media.sql",
);
const sql = readFileSync(file, "utf8");
console.log(`Migration file: ${file}`);
console.log(`Bytes: ${Buffer.byteLength(sql)}`);
console.log("\nPaste this into Supabase → SQL Editor → Run\n");
console.log("--- BEGIN SQL ---");
console.log(sql);
console.log("--- END SQL ---");
