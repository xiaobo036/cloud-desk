import { randomBytes } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ok, fail, validationFail } from "@/lib/api-response";
import { registerSchema, slugify, shortName } from "@/lib/validation";
import { createSession } from "@/lib/session";
import { REFRESH_TTL } from "@/lib/jwt";

const GRADIENTS = [
  "linear-gradient(135deg,#1e40af,#334155)",
  "linear-gradient(135deg,#0f766e,#1e3a5f)",
  "linear-gradient(135deg,#7c3aed,#1e293b)",
  "linear-gradient(135deg,#b45309,#1e293b)",
];

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("请求体不是有效 JSON", 400);
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const { email, password, workspace } = parsed.data;

  const exists = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (exists) return fail("该邮箱已注册", 409);

  const bcrypt = await import("bcrypt");
  const passwordHash = await bcrypt.hash(password, 12);

  const baseSlug = slugify(workspace);
  let slug = baseSlug;
  if (await prisma.workspace.findUnique({ where: { slug }, select: { id: true } })) {
    slug = `${baseSlug}-${randomBytes(3).toString("hex")}`;
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, passwordHash, name: email.split("@")[0] },
      });
      const ws = await tx.workspace.create({
        data: {
          name: workspace,
          slug,
          short: shortName(workspace),
          gradient: GRADIENTS[Math.floor(Math.random() * GRADIENTS.length)],
          ownerId: user.id,
        },
      });
      await tx.workspaceMember.create({
        data: {
          workspaceId: ws.id,
          userId: user.id,
          role: "OWNER",
          joinedAt: new Date(),
        },
      });
      return { user, ws };
    });

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0] ?? null;
    const userAgent = request.headers.get("user-agent") ?? null;
    const session = await createSession(result.user, ip ?? undefined, userAgent ?? undefined);

    const response = ok(
      {
        user: {
          id: result.user.id.toString(),
          email: result.user.email,
          name: result.user.name,
        },
        workspaces: [
          {
            id: result.ws.id.toString(),
            name: result.ws.name,
            slug: result.ws.slug,
            short: result.ws.short,
            gradient: result.ws.gradient,
            plan: result.ws.plan,
            memberCount: 1,
            role: "OWNER",
          },
        ],
        accessToken: session.accessToken,
        expiresIn: session.expiresIn,
      },
      201,
    );

    response.cookies.set("refresh_token", session.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: REFRESH_TTL,
    });

    return response;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return fail("邮箱或工作区标识已存在", 409);
    }
    console.error("[register]", error);
    return fail("注册失败，请稍后重试", 500);
  }
}
