import { createHash, randomUUID } from "crypto";
import { prisma } from "@/lib/db";
import { redis } from "@/lib/redis";
import { signAccess, signRefresh, ACCESS_TTL, REFRESH_TTL } from "@/lib/jwt";
import type { AccessPayload } from "@/lib/jwt";

const BLACKLIST_PREFIX = "jwt:blacklist:";
const RATE_PREFIX = "auth:rate:";

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function ensureRedis() {
  try {
    if (redis.status === "wait") await redis.connect();
    return true;
  } catch {
    return false;
  }
}

export async function blacklistAccess(token: string) {
  if (!(await ensureRedis())) return;
  const ttl = ACCESS_TTL;
  await redis.set(`${BLACKLIST_PREFIX}${hashToken(token)}`, "1", "EX", ttl);
}

export async function isAccessBlacklisted(token: string) {
  if (!(await ensureRedis())) return false;
  return Boolean(await redis.get(`${BLACKLIST_PREFIX}${hashToken(token)}`));
}

export async function checkRateLimit(key: string, limit: number, windowSec: number) {
  if (!(await ensureRedis())) return { allowed: true, remaining: limit };
  const k = `${RATE_PREFIX}${key}`;
  const count = await redis.incr(k);
  if (count === 1) await redis.expire(k, windowSec);
  return { allowed: count <= limit, remaining: Math.max(0, limit - count) };
}

export async function clearRateLimit(key: string) {
  if (!(await ensureRedis())) return;
  await redis.del(`${RATE_PREFIX}${key}`);
}

export async function createSession(
  user: { id: bigint; email: string; name: string },
  ip?: string,
  userAgent?: string,
) {
  const jti = randomUUID();
  const accessToken = signAccess({
    sub: user.id.toString(),
    email: user.email,
    name: user.name,
  });
  const refreshToken = signRefresh({ sub: user.id.toString(), jti });

  await prisma.authSession.create({
    data: {
      userId: user.id,
      refreshTokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL * 1000),
      ip,
      userAgent,
    },
  });

  return { accessToken, refreshToken, expiresIn: ACCESS_TTL };
}

export function toAccessPayload(user: { id: bigint; email: string; name: string }): AccessPayload {
  return { sub: user.id.toString(), email: user.email, name: user.name };
}
