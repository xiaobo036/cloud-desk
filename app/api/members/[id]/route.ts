import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess, canManage } from "@/lib/workspace";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const id = BigInt((await params).id);
  const member = await prisma.workspaceMember.findUnique({ where: { id } });
  if (!member) return fail("成员不存在", 404);

  const access = await assertWorkspaceAccess(user.id, member.workspaceId);
  if (!access || access.status !== "ACTIVE" || !canManage(access.role)) {
    return fail("无权修改成员", 403);
  }

  const body = await request.json().catch(() => ({}));
  const updated = await prisma.workspaceMember.update({
    where: { id },
    data: {
      ...(body.role ? { role: body.role } : {}),
      ...(body.status ? { status: body.status } : {}),
    },
  });

  await prisma.auditLog.create({
    data: {
      workspaceId: member.workspaceId,
      actorId: user.id,
      action: `更新了成员角色为 ${updated.role}`,
      target: "成员",
    },
  });

  return ok({ role: updated.role, status: updated.status });
}
