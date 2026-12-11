import jwt from "jsonwebtoken";

export type AccessPayload = {
  sub: string;
  email: string;
  name: string;
};

export type RefreshPayload = {
  sub: string;
  jti: string;
};

const accessSecret = process.env.JWT_ACCESS_SECRET ?? "dev-access-secret-change-me";
const refreshSecret = process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret-change-me";

export const ACCESS_TTL = 15 * 60;
export const REFRESH_TTL = 7 * 24 * 60 * 60;

export function signAccess(user: AccessPayload) {
  return jwt.sign(user, accessSecret, { expiresIn: ACCESS_TTL });
}

export function signRefresh(payload: RefreshPayload) {
  return jwt.sign(payload, refreshSecret, { expiresIn: REFRESH_TTL });
}

export function verifyAccess(token: string): AccessPayload {
  return jwt.verify(token, accessSecret) as AccessPayload;
}

export function verifyRefresh(token: string): RefreshPayload {
  return jwt.verify(token, refreshSecret) as RefreshPayload;
}
