import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess, canManage, parseId } from "@/lib/workspace";

type Body = { workspaceId?: string; name?: string; color?: string; kind?: string };

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const body = (await request.json().catch(() => ({}))) as Body;
  const workspaceId = parseId(body.workspaceId ?? null);
  const name = body.name?.trim();
  if (!workspaceId || !name) return fail("缺少参数", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || !canManage(access.role)) return fail("无权管理标签与项目", 403);

  if (body.kind === "project") {
    const item = await prisma.project.create({ data: { workspaceId, name } });
    return ok({ id: item.id.toString() }, 201);
  }

  const item = await prisma.tag.create({
    data: { workspaceId, name, color: body.color ?? "#eff6ff" },
  });
  return ok({ id: item.id.toString() }, 201);
}

export async function DELETE(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const params = new URL(request.url).searchParams;
  const workspaceId = parseId(params.get("workspaceId"));
  const id = parseId(params.get("id"));
  if (!workspaceId || !id) return fail("缺少参数", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || !canManage(access.role)) return fail("无权管理标签与项目", 403);

  if (params.get("kind") === "project") {
    await prisma.project.deleteMany({ where: { id, workspaceId } });
  } else {
    await prisma.tag.deleteMany({ where: { id, workspaceId } });
  }

  return ok({ message: "已删除" });
}
