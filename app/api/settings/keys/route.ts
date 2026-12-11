import { randomBytes } from "crypto";
import { createHash } from "crypto";
import { prisma } from "@/lib/db";
import { fail, ok } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess, canManage, parseId } from "@/lib/workspace";

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const body = await request.json().catch(() => ({}));
  const workspaceId = parseId(body.workspaceId ?? null);
  if (!workspaceId) return fail("缺少 workspaceId", 400);

  const access = await assertWorkspaceAccess(user.id, workspaceId);
  if (!access || !canManage(access.role)) return fail("无权管理 API Key", 403);

  const raw = `cd_live_${randomBytes(24).toString("hex")}`;
  await prisma.apiKey.create({
    data: {
      workspaceId,
      name: body.name?.slice(0, 100) ?? "未命名 Key",
      prefix: "cd_live_",
      keyHash: createHash("sha256").update(raw).digest("hex"),
      scope: body.scope === "read" ? "read" : "readwrite",
    },
  });

  return ok({ key: raw }, 201);
}
