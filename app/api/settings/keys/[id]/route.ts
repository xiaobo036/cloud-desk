import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess, canManage, parseId } from "@/lib/workspace";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const id = parseId((await params).id);
  if (!id) return fail("Key 编号无效", 400);

  const key = await prisma.apiKey.findUnique({ where: { id } });
  if (!key) return fail("Key 不存在", 404);

  const access = await assertWorkspaceAccess(user.id, key.workspaceId);
  if (!access || !canManage(access.role)) return fail("无权管理 API Key", 403);

  const updated = await prisma.apiKey.update({
    where: { id },
    data: { revokedAt: key.revokedAt ? null : new Date() },
  });

  return ok({ active: !updated.revokedAt });
}
