import { prisma } from "@/lib/db";
import { ok, fail, validationFail } from "@/lib/api-response";
import { resetSchema } from "@/lib/validation";
import { hashToken } from "@/lib/session";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("请求体不是有效 JSON", 400);
  }

  const parsed = resetSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const { token, password } = parsed.data;
  const record = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
  });

  if (!record || record.usedAt || record.expiresAt < new Date()) {
    return fail("重置链接无效或已过期", 400);
  }

  const bcrypt = await import("bcrypt");
  const passwordHash = await bcrypt.hash(password, 12);

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
    prisma.authSession.updateMany({
      where: { userId: record.userId, revokedAt: null },
      data: { revokedAt: new Date() },
    }),
  ]);

  return ok({ message: "密码已重置，请重新登录" });
}
