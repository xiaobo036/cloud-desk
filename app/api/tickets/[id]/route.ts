import { z } from "zod";
import { prisma } from "@/lib/db";
import { fail, ok, validationFail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess, parseId, relativeTime, serializeTags } from "@/lib/workspace";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const id = Number((await params).id);
  if (!Number.isFinite(id)) return fail("工单编号无效", 400);

  const ticket = await prisma.ticket.findUnique({
    where: { id },
    include: {
      workspace: true,
      assignee: { select: { id: true, name: true, email: true } },
      reporter: { select: { id: true, name: true, email: true } },
      tasks: {
        orderBy: { id: "asc" },
        include: { assignee: { select: { id: true, name: true } } },
      },
      comments: {
        orderBy: { createdAt: "asc" },
        include: { author: { select: { id: true, name: true, email: true } } },
      },
      watchers: { include: { user: { select: { id: true, name: true, email: true } } } },
    },
  });
  if (!ticket) return fail("工单不存在", 404);

  const access = await assertWorkspaceAccess(user.id, ticket.workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权访问该工单", 403);

  const related = await prisma.ticket.findMany({
    where: {
      workspaceId: ticket.workspaceId,
      id: { not: ticket.id },
      OR: [
        { project: ticket.project ?? "__none__" },
        { tags: { contains: serializeTags(ticket.tags)[0] ?? "__none__" } },
      ],
    },
    take: 4,
    select: { id: true, title: true },
  });

  return ok({
    id: ticket.id,
    title: ticket.title,
    description: ticket.description ?? "",
    status: ticket.status,
    priority: ticket.priority,
    source: ticket.source,
    mentions: ticket.mentions,
    project: ticket.project,
    tags: serializeTags(ticket.tags),
    dueDate: ticket.dueDate?.toISOString() ?? null,
    createdAt: relativeTime(ticket.createdAt),
    updated: relativeTime(ticket.updatedAt),
    assignee: ticket.assignee
      ? { id: ticket.assignee.id.toString(), name: ticket.assignee.name }
      : null,
    reporter: ticket.reporter
      ? { id: ticket.reporter.id.toString(), name: ticket.reporter.name }
      : null,
    tasks: ticket.tasks.map((k) => ({
      id: k.id,
      text: k.text,
      done: k.done,
      due: k.due?.toISOString() ?? null,
      assignee: k.assignee ? { id: k.assignee.id.toString(), name: k.assignee.name } : null,
    })),
    comments: ticket.comments.map((c) => ({
      id: c.id,
      text: c.text,
      internal: c.internal,
      time: relativeTime(c.createdAt),
      author: c.author
        ? { id: c.author.id.toString(), name: c.author.name, email: c.author.email }
        : { id: "system", name: "系统", email: "" },
    })),
    watchers: ticket.watchers.map((w) => ({
      id: w.user.id.toString(),
      name: w.user.name,
      email: w.user.email,
    })),
    related,
  });
}

const patchSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().optional(),
  status: z.enum(["OPEN", "PROGRESS", "REVIEW", "DONE", "CLOSED"]).optional(),
  priority: z.enum(["URGENT", "HIGH", "MED", "LOW"]).optional(),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.string().nullable().optional(),
  project: z.string().nullable().optional(),
  tags: z.array(z.string()).optional(),
});

export async function PATCH(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const id = Number((await params).id);
  const ticket = await prisma.ticket.findUnique({ where: { id }, select: { workspaceId: true } });
  if (!ticket) return fail("工单不存在", 404);

  const access = await assertWorkspaceAccess(user.id, ticket.workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权操作该工单", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("请求体不是有效 JSON", 400);
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const d = parsed.data;
  const updated = await prisma.ticket.update({
    where: { id },
    data: {
      ...(d.title !== undefined ? { title: d.title } : {}),
      ...(d.description !== undefined ? { description: d.description } : {}),
      ...(d.status !== undefined ? { status: d.status } : {}),
      ...(d.priority !== undefined ? { priority: d.priority } : {}),
      ...(d.assigneeId !== undefined ? { assigneeId: parseId(d.assigneeId) } : {}),
      ...(d.dueDate !== undefined ? { dueDate: d.dueDate ? new Date(d.dueDate) : null } : {}),
      ...(d.project !== undefined ? { project: d.project } : {}),
      ...(d.tags !== undefined ? { tags: JSON.stringify(d.tags) } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      workspaceId: ticket.workspaceId,
      actorId: user.id,
      action: "更新了工单",
      target: `#${id}`,
    },
  });

  return ok({ id: updated.id, status: updated.status });
}
