import { auth } from "@/auth";
import { connectDB } from "@/lib/db";
import { clientIp, limitedResponse, rateLimit } from "@/lib/rate-limit";

const ROLES = new Set(["admin", "superadmin"]);

/**
 * Use at the top of every /api/admin handler:
 *   const g = await guardAdmin(req); if (g.error) return g.error;
 * Verifies the Auth.js session, role, and applies a per-admin rate limit.
 */
export async function guardAdmin(req: Request) {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string } | undefined;
  if (!user?.id || !user.role || !ROLES.has(user.role)) {
    return { error: Response.json({ error: "Unauthorized" }, { status: 401 }) } as const;
  }
  const rl = rateLimit(`admin:${user.id}:${clientIp(req)}`, 120, 60_000);
  if (!rl.ok) return { error: limitedResponse(rl.retryAfter) } as const;
  await connectDB();
  return { user: { id: user.id, role: user.role }, error: null } as const;
}

/** For server components / pages: returns the admin or null. */
export async function getAdmin() {
  const session = await auth();
  const user = session?.user as { id?: string; role?: string; name?: string | null; email?: string | null } | undefined;
  if (!user?.id || !user.role || !ROLES.has(user.role)) return null;
  return user;
}
