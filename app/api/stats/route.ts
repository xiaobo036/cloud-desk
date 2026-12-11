import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { parseId, relativeTime } from "@/lib/workspace";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const workspaceId = parseId(new URL(request.url).searchParams.get("workspaceId"));
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const [counts, recent, assigned, logs] = await Promise.all([
    prisma.ticket.groupBy({
      by: ["status"],
      where: { workspaceId },
      _count: { _all: true },
    }),
    prisma.ticket.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: { id: true, title: true, status: true, updatedAt: true },
    }),
    prisma.ticket.findMany({
      where: {
        workspaceId,
        assigneeId: user.id,
        status: { notIn: ["DONE", "CLOSED"] },
      },
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        priority: true,
        updatedAt: true,
        dueDate: true,
        _count: { select: { tasks: true } },
      },
    }),
    prisma.auditLog.findMany({
      where: { workspaceId },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        action: true,
        target: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
    }),
  ]);

  const statusCounts = { OPEN: 0, PROGRESS: 0, REVIEW: 0, DONE: 0, CLOSED: 0 };
  counts.forEach((c) => {
    statusCounts[c.status] = c._count._all;
  });

  return ok({
    counts: statusCounts,
    total: Object.values(statusCounts).reduce((a, b) => a + b, 0),
    urgent: await prisma.ticket.count({
      where: { workspaceId, priority: "URGENT", status: { notIn: ["DONE", "CLOSED"] } },
    }),
    myTasks: await prisma.ticketTask.count({
      where: { done: false, assigneeId: user.id, ticket: { workspaceId } },
    }),
    recent: recent.map((t) => ({ ...t, updated: relativeTime(t.updatedAt) })),
    assigned: assigned.map((t) => ({ ...t, updated: relativeTime(t.updatedAt) })),
    logs: logs.map((l) => ({
      id: l.id.toString(),
      action: l.action,
      target: l.target,
      who: l.actor?.name ?? "系统",
      time: relativeTime(l.createdAt),
    })),
  });
}
