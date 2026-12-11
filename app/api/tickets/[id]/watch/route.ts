import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess } from "@/lib/workspace";

type Params = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const ticketId = Number((await params).id);
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { workspaceId: true },
  });
  if (!ticket) return fail("工单不存在", 404);

  const access = await assertWorkspaceAccess(user.id, ticket.workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权操作该工单", 403);

  const existing = await prisma.ticketWatcher.findUnique({
    where: { ticketId_userId: { ticketId, userId: user.id } },
  });

  if (existing) {
    await prisma.ticketWatcher.delete({
      where: { ticketId_userId: { ticketId, userId: user.id } },
    });
    return ok({ watching: false });
  }

  await prisma.ticketWatcher.create({ data: { ticketId, userId: user.id } });
  return ok({ watching: true });
}
