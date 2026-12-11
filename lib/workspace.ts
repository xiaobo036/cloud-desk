import { prisma } from "@/lib/db";

export async function assertWorkspaceAccess(userId: bigint, workspaceId: bigint) {
  return prisma.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId, userId } },
    select: { workspaceId: true, role: true, status: true },
  });
}

export function canManage(role: string) {
  return role === "OWNER" || role === "ADMIN";
}

export function parseId(value: string | null) {
  if (!value) return null;
  const id = Number(value);
  return Number.isFinite(id) && id > 0 ? BigInt(id) : null;
}

export function serializeTags(raw: string): string[] {
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.map(String) : [];
  } catch {
    return [];
  }
}

export function relativeTime(date: Date) {
  const diff = Date.now() - date.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "刚刚";
  if (min < 60) return `${min} 分钟前`;
  const hour = Math.floor(min / 60);
  if (hour < 24) return `${hour} 小时前`;
  const day = Math.floor(hour / 24);
  if (day < 7) return `${day} 天前`;
  return `${Math.floor(day / 7)} 周前`;
}
