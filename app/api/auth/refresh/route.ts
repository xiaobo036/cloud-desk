import { prisma } from "@/lib/db";
import { ok, fail, validationFail } from "@/lib/api-response";
import { refreshSchema } from "@/lib/validation";
import { verifyRefresh, signRefresh, ACCESS_TTL, REFRESH_TTL } from "@/lib/jwt";
import { hashToken } from "@/lib/session";

export async function POST(request: Request) {
  const fromCookie = request.headers.get("cookie")?.match(/refresh_token=([^;]+)/)?.[1];
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    // 允许空 body，仅用 cookie
  }

  const parsed = refreshSchema.safeParse({
    refreshToken: (body as { refreshToken?: string })?.refreshToken ?? fromCookie,
  });
  if (!parsed.success) return validationFail(parsed.error);

  const token = parsed.data.refreshToken;

  let payload;
  try {
    payload = verifyRefresh(token);
  } catch {
    return fail("刷新令牌无效或已过期", 401);
  }

  const session = await prisma.authSession.findUnique({
    where: { refreshTokenHash: hashToken(token) },
  });

  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    return fail("刷新令牌已失效，请重新登录", 401);
  }

  const user = await prisma.user.findUnique({
    where: { id: BigInt(payload.sub) },
    select: {
      id: true,
      email: true,
      name: true,
      status: true,
      deletedAt: true,
    },
  });
  if (!user || user.deletedAt || user.status !== "ACTIVE") {
    return fail("账号不可用", 401);
  }

  const { signAccess } = await import("@/lib/jwt");
  const accessToken = signAccess({
    sub: user.id.toString(),
    email: user.email,
    name: user.name,
  });
  const newRefreshToken = signRefresh({
    sub: user.id.toString(),
    jti: payload.jti,
  });

  await prisma.authSession.update({
    where: { id: session.id },
    data: {
      refreshTokenHash: hashToken(newRefreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL * 1000),
    },
  });

  const response = ok({
    accessToken,
    expiresIn: ACCESS_TTL,
    user: { id: user.id.toString(), email: user.email, name: user.name },
  });

  response.cookies.set("refresh_token", newRefreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_TTL,
  });

  return response;
}
