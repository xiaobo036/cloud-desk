import { NextResponse } from "next/server";
import type { ZodError } from "zod";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ success: false, message }, { status });
}

export function readJson<T>(value: unknown): T | null {
  if (!value || typeof value !== "object") return null;
  return value as T;
}

export function validationFail(error: ZodError) {
  const message = error.issues[0]?.message ?? "请求参数有误";
  return fail(message, 400);
}
