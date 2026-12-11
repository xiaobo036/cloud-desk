import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("请输入有效的邮箱地址");
export const passwordSchema = z.string().min(6, "密码至少 6 位").max(72, "密码不能超过 72 位");

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  workspace: z.string().trim().min(1, "请输入工作区名称").max(40, "工作区名称最多 40 个字符"),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "请输入密码"),
  remember: z.boolean().optional().default(false),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, "缺少 refreshToken"),
});

export const forgotSchema = z.object({
  email: emailSchema,
});

export const resetSchema = z.object({
  token: z.string().min(1, "缺少重置令牌"),
  password: passwordSchema,
});

export function slugify(name: string) {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return base || "workspace";
}

export function shortName(name: string) {
  return name.slice(0, 2).toUpperCase();
}
