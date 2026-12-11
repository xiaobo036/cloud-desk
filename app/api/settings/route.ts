import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess, canManage, parseId } from "@/lib/workspace";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const workspaceId = parseId(new URL(request.url).searchParams.get("workspaceId"));
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权访问该工作区", 403);

  const [workspace, tags, projects, keys] = await Promise.all([
    prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        id: true,
        name: true,
        slug: true,
        short: true,
        gradient: true,
        plan: true,
        ownerId: true,
      },
    }),
    prisma.tag.findMany({
      where: { workspaceId },
      select: { id: true, name: true, color: true },
    }),
    prisma.project.findMany({
      where: { workspaceId },
      select: { id: true, name: true },
    }),
    prisma.apiKey.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        prefix: true,
        scope: true,
        lastUsedAt: true,
        revokedAt: true,
        createdAt: true,
      },
    }),
  ]);

  const tagCounts = await prisma.ticket.groupBy({
    by: ["project"],
    where: { workspaceId },
    _count: { _all: true },
  });

  return ok({
    workspace: workspace
      ? {
          ...workspace,
          id: workspace.id.toString(),
          ownerId: workspace.ownerId.toString(),
        }
      : null,
    role: access.role,
    tags: tags.map((t) => ({
      id: t.id.toString(),
      name: t.name,
      color: t.color,
    })),
    projects: projects.map((p) => ({ id: p.id.toString(), name: p.name })),
    tagCounts: tagCounts.reduce<Record<string, number>>((acc, row) => {
      if (row.project) acc[row.project] = row._count._all;
      return acc;
    }, {}),
    keys: keys.map((k) => ({
      id: k.id.toString(),
      name: k.name,
      masked: `${k.prefix}${"•".repeat(12)}${k.id.toString().slice(-4)}`,
      scope: k.scope,
      active: !k.revokedAt,
      created: k.createdAt.toISOString().slice(0, 10),
      last: k.lastUsedAt ? k.lastUsedAt.toISOString().slice(0, 10) : "从未使用",
    })),
  });
}

export async function PATCH(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const body = await request.json().catch(() => ({}));
  const workspaceId = parseId(body.workspaceId ?? null);
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || access.status !== "ACTIVE" || !canManage(access.role)) {
    return fail("无权修改工作区设置", 403);
  }

  const updated = await prisma.workspace.update({
    where: { id: workspaceId },
    data: {
      ...(body.name ? { name: body.name.slice(0, 100) } : {}),
      ...(body.short !== undefined
        ? { short: body.short ? String(body.short).slice(0, 2) : null }
        : {}),
    },
  });

  return ok({ name: updated.name, short: updated.short });
}
