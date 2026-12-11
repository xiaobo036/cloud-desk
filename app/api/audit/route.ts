import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { parseId, relativeTime } from "@/lib/workspace";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const params = new URL(request.url).searchParams;
  const workspaceId = parseId(params.get("workspaceId"));
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const type = params.get("type");
  const where: Record<string, unknown> = { workspaceId };
  if (type && type !== "all") where.action = { contains: type };

  const logs = await prisma.auditLog.findMany({
    where: where as never,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      action: true,
      target: true,
      createdAt: true,
      actor: { select: { name: true, email: true } },
    },
  });

  return ok({
    logs: logs.map((l) => ({
      id: l.id.toString(),
      action: l.action,
      target: l.target,
      who: l.actor?.name ?? "系统",
      email: l.actor?.email ?? "",
      time: relativeTime(l.createdAt),
    })),
  });
}
