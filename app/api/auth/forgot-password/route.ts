import { randomBytes } from "crypto";
import { prisma } from "@/lib/db";
import { ok, fail, validationFail } from "@/lib/api-response";
import { forgotSchema } from "@/lib/validation";
import { hashToken, checkRateLimit } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("请求体不是有效 JSON", 400);
  }

  const parsed = forgotSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const { email } = parsed.data;
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "unknown";
  const rate = await checkRateLimit(`forgot:${ip}`, 5, 3600);
  if (!rate.allowed) return fail("请求过于频繁，请稍后再试", 429);

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  if (user) {
    const token = randomBytes(32).toString("hex");
    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + 30 * 60 * 1000),
      },
    });
    // TODO: 接入邮件服务发送带 token 的链接
    console.log(`[forgot-password] reset token for ${email}: ${token}`);
  }

  return ok({ message: "如果邮箱存在，重置链接已发送" });
}
