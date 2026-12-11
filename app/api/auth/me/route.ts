import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user || user.deletedAt || user.status !== "ACTIVE") {
    return fail("未登录或登录已过期", 401);
  }

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    select: {
      role: true,
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
          short: true,
          gradient: true,
          plan: true,
          deletedAt: true,
          _count: { select: { members: true } },
        },
      },
    },
  });

  return ok({
    user: { id: user.id.toString(), email: user.email, name: user.name },
    workspaces: memberships
      .filter((m) => !m.workspace.deletedAt)
      .map((m) => ({
        id: m.workspace.id.toString(),
        name: m.workspace.name,
        slug: m.workspace.slug,
        short: m.workspace.short,
        gradient: m.workspace.gradient,
        plan: m.workspace.plan,
        memberCount: m.workspace._count.members,
        role: m.role,
      })),
  });
}
