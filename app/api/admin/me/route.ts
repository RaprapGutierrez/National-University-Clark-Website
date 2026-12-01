import { getStaffSession } from "@/lib/auth/rbac";

/** Staff session probe — returns 404 for anyone without a staff role. */
export async function GET() {
  const session = await getStaffSession();
  if (!session) {
    return Response.json({ error: "Not found" }, { status: 404 });
  }
  return Response.json({
    userId: session.userId,
    email: session.email,
    roles: session.roles,
    isDeveloper: session.isDeveloper,
    isSuperadmin: session.isSuperadmin,
  });
}
