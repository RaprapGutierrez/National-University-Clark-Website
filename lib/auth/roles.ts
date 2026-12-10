import type { AppRole } from "@/lib/supabase/database.types";

/**
 * Roles a developer can assign to campus staff.
 * Administrators may only invite Editors (`admin`).
 */
export const ASSIGNABLE_STAFF_ROLES: AppRole[] = [
  "superadmin",
  "admin",
];

/** Roles an Administrator (non-developer) may invite or toggle. */
export const EDITOR_ASSIGNABLE_ROLES: AppRole[] = ["admin"];

export const ROLE_LABELS: Record<AppRole, string> = {
  developer: "Developer",
  superadmin: "Administrator",
  admin: "Editor",
};

export const ROLE_DESCRIPTIONS: Record<AppRole, string> = {
  developer:
    "Platform access: invite Administrators, change any staff role, and manage the desk.",
  superadmin:
    "Inherits Editor powers, plus manage Editors and site settings.",
  admin:
    "Write, publish, manage photos and categories, and moderate comments.",
};
