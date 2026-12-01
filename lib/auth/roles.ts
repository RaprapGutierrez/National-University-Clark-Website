import type { AppPermission, AppRole } from "@/lib/supabase/database.types";

/** Any role that unlocks /admin (students with no role stay locked out). */
export const STAFF_ROLES: AppRole[] = [
  "developer",
  "superadmin",
  "admin",
];

/**
 * Roles a developer can assign to campus staff.
 * `developer` is separate and gated — only developers grant developer.
 */
export const ASSIGNABLE_STAFF_ROLES: AppRole[] = [
  "superadmin",
  "admin",
];

export const ROLE_LABELS: Record<AppRole, string> = {
  developer: "Developer",
  superadmin: "Full editor",
  admin: "Editor",
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  developer:
    "Can do everything, including inviting staff and changing access.",
  superadmin:
    "Can write, publish, and manage photos. Cannot invite staff.",
  admin: "Can write stories, publish, and upload photos.",
}
export const ALL_PERMISSIONS: AppPermission[] = [
  "cms.read",
  "cms.write",
  "cms.publish",
  "cms.delete",
  "media.read",
  "media.write",
  "media.delete",
  "users.read",
  "users.write",
  "roles.manage",
];
