import { z } from "zod";
import { prisma } from "@/lib/db";
import { fail, ok, validationFail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth";
import { assertWorkspaceAccess } from "@/lib/workspace";

type Params = { params: Promise<{ id: string }> };

const createSchema = z.object({
  text: z.string().trim().min(1, "请输入评论内容"),
  internal: z.boolean().optional().default(false),
});

export async function POST(request: Request, { params }: Params) {
  const user = await requireUser(request);
  if (!user) return fail("未登录或登录已过期", 401);

  const ticketId = Number((await params).id);
  const ticket = await prisma.ticket.findUnique({
    where: { id: ticketId },
    select: { workspaceId: true },
  });
  if (!ticket) return fail("工单不存在", 404);

  const access = await assertWorkspaceAccess(user.id, ticket.workspaceId);
  if (!access || access.status !== "ACTIVE") return fail("无权操作该工单", 403);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("请求体不是有效 JSON", 400);
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) return validationFail(parsed.error);

  const comment = await prisma.comment.create({
    data: {
      ticketId,
      authorId: user.id,
      text: parsed.data.text,
      internal: parsed.data.internal,
    },
  });

  await prisma.ticket.update({ where: { id: ticketId }, data: { updatedAt: new Date() } });

  return ok({ id: comment.id }, 201);
}
