import { prisma } from "@/lib/db";
import { verifyAccess } from "@/lib/jwt";
import { isAccessBlacklisted } from "@/lib/session";

export function bearerToken(request: Request) {
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return header.slice(7).trim();
}

export async function requireUser(request: Request) {
  const token = bearerToken(request);
  if (!token) return null;
  if (await isAccessBlacklisted(token)) return null;

  try {
    const payload = verifyAccess(token);
    return prisma.user.findUnique({
      where: { id: BigInt(payload.sub) },
      select: {
        id: true,
        email: true,
        name: true,
        status: true,
        deletedAt: true,
      },
    });
  } catch {
    return null;
  }
}
