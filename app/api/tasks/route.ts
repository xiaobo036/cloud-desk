import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { parseId } from "@/lib/workspace";

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const params = new URL(request.url).searchParams;
  const workspaceId = parseId(params.get("workspaceId"));
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const tab = params.get("tab") ?? "todo";
  const q = params.get("q")?.trim().toLowerCase();

  const where: Record<string, unknown> = { ticket: { workspaceId } };
  if (tab === "todo") where.done = false;
  if (tab === "mine") {
    where.done = false;
    where.assigneeId = user.id;
  }
  if (tab === "done") where.done = true;
  if (q) where.text = { contains: q };

  const [tasks, allCount, doneCount] = await Promise.all([
    prisma.ticketTask.findMany({
      where: where as never,
      orderBy: [{ done: "asc" }, { id: "asc" }],
      take: 200,
      select: {
        id: true,
        text: true,
        done: true,
        due: true,
        ticketId: true,
        ticket: { select: { title: true, status: true } },
        assignee: { select: { id: true, name: true } },
      },
    }),
    prisma.ticketTask.count({ where: { ticket: { workspaceId } } }),
    prisma.ticketTask.count({ where: { ticket: { workspaceId }, done: true } }),
  ]);

  return ok({
    total: allCount,
    done: doneCount,
    tasks: tasks.map((t) => ({
      id: t.id,
      text: t.text,
      done: t.done,
      due: t.due?.toISOString() ?? null,
      ticketId: t.ticketId,
      ticketTitle: t.ticket.title,
      ticketStatus: t.ticket.status,
      assignee: t.assignee ? { id: t.assignee.id.toString(), name: t.assignee.name } : null,
    })),
  });
}
