import type { AppPermission, AppRole } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { resolveStaffSession } from "@/lib/auth/staff-gate";

export {
  ASSIGNABLE_STAFF_ROLES,
  EDITOR_ASSIGNABLE_ROLES,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
} from "@/lib/auth/roles";

export type StaffSession = {
  userId: string;
  email: string | null;
  roles: AppRole[];
  isDeveloper: boolean;
  isSuperadmin: boolean;
  /** UML Administrator = superadmin or developer. */
  isAdministrator: boolean;
};

export async function getStaffSession(): Promise<StaffSession | null> {
  return resolveStaffSession();
}

export async function requireStaffSession(): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) {
    throw new AuthError("Unauthorized", 401);
  }
  return session;
}

export async function requirePermission(
  permission: AppPermission,
): Promise<StaffSession> {
  const session = await requireStaffSession();

  // Granting developer / mutating role_permissions stays developer-only.
  if (permission === "roles.manage") {
    if (!session.isDeveloper) {
      throw new AuthError("Developer required", 403);
    }
    return session;
  }

  // Invite Editors: Administrator or Developer.
  if (permission === "users.write") {
    if (!session.isAdministrator) {
      throw new AuthError("Administrator required", 403);
    }
    return session;
  }

  if (session.isDeveloper || session.isSuperadmin) return session;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("authorize", {
    requested: permission,
  });

  if (error || !data) {
    throw new AuthError("Forbidden", 403);
  }
  return session;
}

export async function requireDeveloper(): Promise<StaffSession> {
  const session = await requireStaffSession();
  if (!session.isDeveloper) {
    throw new AuthError("Developer required", 403);
  }
  return session;
}

/** UML Administrator (superadmin) or platform Developer. */
export async function requireAdministrator(): Promise<StaffSession> {
  const session = await requireStaffSession();
  if (!session.isAdministrator) {
    throw new AuthError("Administrator required", 403);
  }
  return session;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = "AuthError";
    this.status = status;
  }
}

export function jsonAuthError(error: unknown) {
  const prod = process.env.NODE_ENV === "production";

  if (error instanceof AuthError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof Error) {
    const status =
      /required|invalid|unsupported|exceeds|not found|too large|payload/i.test(
        error.message,
      )
        ? 400
        : 500;
    if (status === 400) {
      return Response.json({ error: error.message }, { status });
    }
    console.error(error);
    return Response.json(
      {
        error: prod
          ? "Something went wrong. Please try again."
          : error.message || "Internal server error",
      },
      { status: 500 },
    );
  }
  console.error(error);
  return Response.json(
    {
      error: prod
        ? "Something went wrong. Please try again."
        : "Internal server error",
    },
    { status: 500 },
  );
}
