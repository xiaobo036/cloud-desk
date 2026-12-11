import { prisma } from "@/lib/db";
import { ok, fail, validationFail } from "@/lib/api-response";
import { loginSchema } from "@/lib/validation";
import { createSession, checkRateLimit, clearRateLimit } from "@/lib/session";
import { REFRESH_TTL } from "@/lib/jwt";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("请求体不是有效 JSON", 400);
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const { email, password } = parsed.data;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";

  const rate = await checkRateLimit(`login:${ip}:${email}`, 10, 60);
  if (!rate.allowed) return fail("尝试次数过多，请 1 分钟后再试", 429);

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      email: true,
      name: true,
      passwordHash: true,
      status: true,
      deletedAt: true,
    },
  });

  if (!user || user.deletedAt || user.status !== "ACTIVE") {
    return fail("邮箱或密码不正确", 401);
  }

  const bcrypt = await import("bcrypt");
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return fail("邮箱或密码不正确", 401);

  await clearRateLimit(`login:${ip}:${email}`);
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  const memberships = await prisma.workspaceMember.findMany({
    where: { userId: user.id, status: "ACTIVE" },
    select: {
      role: true,
      workspace: {
        select: {
          id: true,
          name: true,
          slug: true,
          short: true,
          gradient: true,
          plan: true,
          deletedAt: true,
          _count: { select: { members: true } },
        },
      },
    },
  });

  const workspaces = memberships
    .filter((m) => !m.workspace.deletedAt)
    .map((m) => ({
      id: m.workspace.id.toString(),
      name: m.workspace.name,
      slug: m.workspace.slug,
      short: m.workspace.short,
      gradient: m.workspace.gradient,
      plan: m.workspace.plan,
      memberCount: m.workspace._count.members,
      role: m.role,
    }));

  const userAgent = request.headers.get("user-agent") ?? null;
  const session = await createSession(
    user,
    ip === "unknown" ? undefined : ip,
    userAgent ?? undefined,
  );

  const response = ok({
    user: { id: user.id.toString(), email: user.email, name: user.name },
    workspaces,
    accessToken: session.accessToken,
    expiresIn: session.expiresIn,
  });

  response.cookies.set("refresh_token", session.refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TTL,
  });

  return response;
}
