import { getAccessToken, getCurrentWorkspace } from "@/lib/auth-client";

export async function apiGet<T>(
  path: string,
): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const res = await fetch(path, {
      headers: { Authorization: `Bearer ${getAccessToken()}` },
      credentials: "include",
    });
    const json = await res.json();
    if (!res.ok || !json.success) return { ok: false, message: json.message ?? "请求失败" };
    return { ok: true, data: json.data as T };
  } catch {
    return { ok: false, message: "网络连接失败" };
  }
}

export async function apiSend<T = unknown>(
  path: string,
  method: string,
  body?: unknown,
): Promise<{ ok: true; data: T } | { ok: false; message: string }> {
  try {
    const res = await fetch(path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${getAccessToken()}`,
      },
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok || !json.success) return { ok: false, message: json.message ?? "请求失败" };
    return { ok: true, data: json.data as T };
  } catch {
    return { ok: false, message: "网络连接失败" };
  }
}

export function currentWorkspaceId() {
  return getCurrentWorkspace() ?? "";
}
