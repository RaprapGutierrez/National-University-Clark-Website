import fs from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const service = env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.argv[2] || "admin@nu-clark.edu.ph";
const password = process.argv[3] || "NUClarkAdmin!2026";
const fullName = process.argv[4] || "NU Clark Developer";

const admin = createClient(url, service, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const { count, error: countError } = await admin
  .from("user_roles")
  .select("*", { count: "exact", head: true })
  .eq("role", "developer");

if (countError) {
  console.error("DB not ready:", countError.message);
  process.exit(1);
}

if ((count ?? 0) > 0) {
  console.log("Developer already exists");
  process.exit(0);
}

const { data: list } = await admin.auth.admin.listUsers({
  page: 1,
  perPage: 200,
});
const existing = list?.users?.find(
  (u) => u.email?.toLowerCase() === email.toLowerCase(),
);

let userId = existing?.id;

if (!userId) {
  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (createError || !created.user) {
    console.error("Create user failed:", createError?.message);
    process.exit(1);
  }
  userId = created.user.id;
}

await admin.from("profiles").upsert({
  id: userId,
  email,
  full_name: fullName,
});

const { error: roleError } = await admin.from("user_roles").upsert(
  [
    { user_id: userId, role: "developer" },
    { user_id: userId, role: "superadmin" },
  ],
  { onConflict: "user_id,role" },
);

if (roleError) {
  console.error("Role grant failed:", roleError.message);
  process.exit(1);
}

console.log(
  JSON.stringify(
    { ok: true, email, password, user_id: userId, roles: ["developer", "superadmin"] },
    null,
    2,
  ),
);
