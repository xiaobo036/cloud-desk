import { z } from "zod";
import { prisma } from "@/lib/db";
import { fail, ok, validationFail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess, canManage, parseId } from "@/lib/workspace";

const inviteSchema = z.object({
  workspaceId: z.string().min(1),
  email: z.string().trim().toLowerCase().email("请输入有效的邮箱地址"),
  role: z.enum(["OWNER", "ADMIN", "AGENT", "MEMBER", "VIEWER"]).default("MEMBER"),
});

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const workspaceId = parseId(new URL(request.url).searchParams.get("workspaceId"));
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权访问该工作区", 403);

  const members = await prisma.workspaceMember.findMany({
    where: { workspaceId },
    orderBy: { joinedAt: "asc" },
    select: {
      id: true,
      role: true,
      status: true,
      joinedAt: true,
      user: { select: { id: true, name: true, email: true, lastLoginAt: true } },
    },
  });

  return ok({
    members: members.map((m) => ({
      id: m.id.toString(),
      userId: m.user.id.toString(),
      name: m.user.name,
      email: m.user.email,
      role: m.role,
      status: m.status,
      joinedAt: m.joinedAt?.toISOString() ?? null,
      lastActive: m.user.lastLoginAt?.toISOString() ?? null,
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

  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const { email, role } = parsed.data;
  const workspaceId = parseId(parsed.data.workspaceId)!;

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || access.status !== "ACTIVE" || !canManage(access.role)) {
    return fail("无权邀请成员", 403);
  }

  let invited = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (!invited) {
    const bcrypt = await import("bcrypt");
    invited = await prisma.user.create({
      data: {
        email,
        name: email.split("@")[0],
        passwordHash: await bcrypt.hash("12345678", 10),
      },
    });
  }

  const existing = await prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId: invited.id } },
  });
  if (existing) return fail("该成员已在工作区中", 409);

  await prisma.workspaceMember.create({
    data: { workspaceId, userId: invited.id, role, status: "PENDING", joinedAt: new Date() },
  });
  await prisma.auditLog.create({
    data: { workspaceId, actorId: user.id, action: `邀请了成员 ${email}`, target: "成员" },
  });

  return ok({ message: "邀请已发送" }, 201);
}
