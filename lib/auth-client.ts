const ACCESS_KEY = "cd_access_token";
const CURRENT_WS_KEY = "cd_current_ws";
const FLASH_KEY = "cd_flash";

export type WorkspaceSummary = {
  id: string;
  name: string;
  slug: string;
  short: string | null;
  gradient: string | null;
  plan: string;
  memberCount: number;
  role: string;
};

export type AuthData = {
  user: { id: string; email: string; name: string };
  workspaces: WorkspaceSummary[];
  accessToken: string;
  expiresIn: number;
};

export type MeData = {
  user: { id: string; email: string; name: string };
  workspaces: WorkspaceSummary[];
};

export type FlashMessage = {
  title: string;
  text: string;
  kind?: "ok" | "todo";
  ico?: string;
};

export type ApiResult<T> = { ok: true; data: T } | { ok: false; message: string };

export function setAccessToken(token: string) {
  localStorage.setItem(ACCESS_KEY, token);
}

export function getAccessToken() {
  return localStorage.getItem(ACCESS_KEY);
}

export function clearAccessToken() {
  localStorage.removeItem(ACCESS_KEY);
}

export function getCurrentWorkspace() {
  return localStorage.getItem(CURRENT_WS_KEY);
}

export function setCurrentWorkspace(id: string) {
  localStorage.setItem(CURRENT_WS_KEY, id);
}

export function setFlash(flash: FlashMessage) {
  sessionStorage.setItem(FLASH_KEY, JSON.stringify(flash));
}

export function consumeFlash(): FlashMessage | null {
  const raw = sessionStorage.getItem(FLASH_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(FLASH_KEY);
  try {
    return JSON.parse(raw) as FlashMessage;
  } catch {
    return null;
  }
}

export async function postAuth<T>(path: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`/api/auth/${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(getAccessToken() ? { Authorization: `Bearer ${getAccessToken()}` } : {}),
      },
      credentials: "include",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      return { ok: false, message: json.message ?? "请求失败" };
    }
    return { ok: true, data: json.data as T };
  } catch {
    return { ok: false, message: "网络连接失败，请稍后重试" };
  }
}
