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
const email = (process.argv[2] || "admin@nu-clark.edu.ph").toLowerCase();
const password = process.argv[3] || "NUClarkAdmin!2026";
const fullName = process.argv[4] || "NU Clark Developer";
const recover = process.argv.includes("--recover");

if (!url || !service) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

if (password.length < 12) {
  console.error("Password must be at least 12 characters");
  process.exit(1);
}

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

const developerExists = (count ?? 0) > 0;
if (developerExists && !recover) {
  console.log(
    "Developer already exists. Re-run with --recover to reset password, e.g.\n  node scripts/bootstrap-superadmin.mjs admin@nu-clark.edu.ph 'YourNewPass!' --recover",
  );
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
  if (recover) {
    console.error("No auth user found for", email);
    process.exit(1);
  }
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
} else {
  const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (updateError) {
    console.error("Password update failed:", updateError.message);
    process.exit(1);
  }
}

await admin.from("profiles").upsert({
  id: userId,
  email,
  full_name: fullName,
});

// Role trigger only allows the first developer (or an existing developer session).
// Skip role writes on recover — password reset is enough.
if (!recover) {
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
}

console.log(
  JSON.stringify(
    {
      ok: true,
      email,
      password,
      user_id: userId,
      roles: ["developer", "superadmin"],
      mode: recover ? "recover" : "create",
    },
    null,
    2,
  ),
);
