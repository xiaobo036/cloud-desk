import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess } from "@/lib/workspace";

type Params = { params: Promise<{ id: string; taskId: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const { id, taskId } = await params;
  const ticket = await prisma.ticket.findUnique({
    where: { id: Number(id) },
    select: { workspaceId: true },
  });
  if (!ticket) return fail("工单不存在", 404);

  const access = await assertWorkspaceAccess(user.id, ticket.workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权操作该工单", 403);

  const body = await request.json().catch(() => ({}));
  const task = await prisma.ticketTask.update({
    where: { id: Number(taskId), ticketId: Number(id) },
    data: {
      ...(typeof body.done === "boolean" ? { done: body.done } : {}),
      ...(body.assigneeId !== undefined
        ? { assigneeId: body.assigneeId ? BigInt(body.assigneeId) : null }
        : {}),
    },
  });

  return ok({ id: task.id, done: task.done });
}

export async function DELETE(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const { id, taskId } = await params;
  const ticket = await prisma.ticket.findUnique({
    where: { id: Number(id) },
    select: { workspaceId: true },
  });
  if (!ticket) return fail("工单不存在", 404);

  const access = await assertWorkspaceAccess(user.id, ticket.workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权操作该工单", 403);

  await prisma.ticketTask.delete({ where: { id: Number(taskId), ticketId: Number(id) } });
  return ok({ message: "任务已删除" });
}
