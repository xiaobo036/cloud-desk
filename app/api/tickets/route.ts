import { prisma } from "@/lib/db";
import { fail, ok, validationFail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { z } from "zod";
import { assertWorkspaceAccess, parseId, relativeTime, serializeTags } from "@/lib/workspace";

const createSchema = z.object({
  workspaceId: z.string().min(1),
  title: z.string().trim().min(1, "请输入工单标题").max(200),
  description: z.string().optional(),
  status: z.enum(["OPEN", "PROGRESS", "REVIEW", "DONE", "CLOSED"]).optional(),
  priority: z.enum(["URGENT", "HIGH", "MED", "LOW"]).optional(),
  assigneeId: z.string().nullable().optional(),
  source: z.string().optional(),
  dueDate: z.string().nullable().optional(),
  project: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const params = new URL(request.url).searchParams;
  const workspaceId = parseId(params.get("workspaceId"));
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权访问该工作区", 403);

  const status = params.get("status");
  const priority = params.get("priority");
  const tab = params.get("tab");
  const q = params.get("q")?.trim();
  const tag = params.get("tag");
  const assignee = params.get("assignee");
  const sort = params.get("sort") ?? "updated";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const size = Math.min(100, Math.max(1, Number(params.get("size")) || 10));

  const where: Record<string, unknown> = { workspaceId };
  if (status && status !== "ALL") where.status = status;
  if (priority && priority !== "ALL") where.priority = priority;
  if (tab === "unresolved") where.status = { notIn: ["DONE", "CLOSED"] };
  if (tab === "mine") {
    where.status = { notIn: ["DONE", "CLOSED"] };
    where.assigneeId = user.id;
  }
  if (tab === "done") where.status = "DONE";
  if (tab === "closed") where.status = "CLOSED";
  if (assignee) where.assigneeId = assignee === "none" ? null : parseId(assignee);
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { id: q.match(/^\d+$/) ? Number(q) : -1 },
      { tags: { contains: q } },
    ];
  }
  if (tag) where.tags = { contains: tag };

  const orderBy =
    sort === "priority"
      ? [{ priority: "asc" as const }, { updatedAt: "desc" as const }]
      : sort === "id"
        ? [{ id: "desc" as const }]
        : sort === "due"
          ? [{ dueDate: "asc" as const }]
          : [{ updatedAt: "desc" as const }];

  const [total, rows] = await Promise.all([
    prisma.ticket.count({ where: where as never }),
    prisma.ticket.findMany({
      where: where as never,
      orderBy,
      skip: (page - 1) * size,
      take: size,
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        reporter: { select: { id: true, name: true, email: true } },
        _count: { select: { tasks: true, comments: true, watchers: true } },
      },
    }),
  ]);

  return ok({
    total,
    page,
    size,
    pages: Math.max(1, Math.ceil(total / size)),
    tickets: rows.map((t) => ({
      id: t.id,
      title: t.title,
      status: t.status,
      priority: t.priority,
      source: t.source,
      mentions: t.mentions,
      project: t.project,
      tags: serializeTags(t.tags),
      assignee: t.assignee ? { id: t.assignee.id.toString(), name: t.assignee.name } : null,
      reporter: t.reporter ? { id: t.reporter.id.toString(), name: t.reporter.name } : null,
      taskCount: t._count.tasks,
      commentCount: t._count.comments,
      updated: relativeTime(t.updatedAt),
      dueDate: t.dueDate?.toISOString() ?? null,
    })),
  });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("请求体不是有效 JSON", 400);
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const data = parsed.data;
  const workspaceId = parseId(data.workspaceId);
  if (!workspaceId) return fail("workspaceId 无效", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权访问该工作区", 403);

  const ticket = await prisma.ticket.create({
    data: {
      workspaceId,
      title: data.title,
      description: data.description ?? "",
      status: data.status ?? "OPEN",
      priority: data.priority ?? "MED",
      assigneeId: parseId(data.assigneeId ?? null),
      reporterId: user.id,
      source: data.source ?? "客户成功",
      dueDate: data.dueDate ? new Date(data.dueDate) : null,
      project: data.project ?? null,
      tags: JSON.stringify(data.tags ?? []),
    },
  });

  await prisma.auditLog.create({
    data: {
      workspaceId,
      actorId: user.id,
      action: "创建了工单",
      target: `#${ticket.id}`,
    },
  });

  return ok({ id: ticket.id }, 201);
}
