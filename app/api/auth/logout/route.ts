import { prisma } from "@/lib/db";
import { ok } from "@/lib/api-response";
import { bearerToken } from "@/lib/auth";
import { blacklistAccess, hashToken } from "@/lib/session";

export async function POST(request: Request) {
  const fromCookie = request.headers.get("cookie")?.match(/refresh_token=([^;]+)/)?.[1];
  const body = await request.json().catch(() => ({}));
  const refreshToken = (body as { refreshToken?: string })?.refreshToken ?? fromCookie;

  if (refreshToken) {
    await prisma.authSession.updateMany({
      where: { refreshTokenHash: hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  const accessToken = bearerToken(request);
  if (accessToken) await blacklistAccess(accessToken);

  const response = ok({ message: "已退出登录" });
  response.cookies.set("refresh_token", "", { path: "/", maxAge: 0 });
  return response;
}
