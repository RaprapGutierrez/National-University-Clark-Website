import type { AppRole } from "@/lib/supabase/database.types";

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
};
