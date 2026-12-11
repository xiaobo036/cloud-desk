"use client";

import { startTransition, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App, Dropdown, Spin } from "antd";
import PushNotice from "@/components/ui/PushNotice";
import {
  clearAccessToken,
  consumeFlash,
  getAccessToken,
  getCurrentWorkspace,
  setCurrentWorkspace,
  type MeData,
  type WorkspaceSummary,
} from "@/lib/auth-client";

type Notice = {
  id: number;
  title: string;
  text: string;
  kind?: "ok" | "todo";
  ico?: string;
};

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  AGENT: "Agent",
  MEMBER: "Member",
  VIEWER: "Viewer",
};

const PLAN_LABEL: Record<string, string> = {
  FREE: "Free",
  PRO: "Pro",
  ENTERPRISE: "Enterprise",
};

export default function WorkspacesPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const [user, setUser] = useState<MeData["user"] | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [notices, setNotices] = useState<Notice[]>([]);
  const [currentId, setCurrentId] = useState<string | undefined>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const flash = consumeFlash();
    if (flash) {
      startTransition(() => setNotices([{ id: Date.now(), ...flash }]));
    }
  }, []);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    fetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
      credentials: "include",
    })
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/login");
          return null;
        }
        return res.json();
      })
      .then((json: { success: boolean; data: MeData } | null) => {
        if (json?.success) {
          setUser(json.data.user);
          setWorkspaces(json.data.workspaces);
          setCurrentId(getCurrentWorkspace() ?? json.data.workspaces[0]?.id);
        }
      })
      .catch(() => message.error("加载工作区失败"))
      .finally(() => setLoading(false));
  }, [router, message]);

  const logout = async () => {
    await fetch("/api/auth/logout", {
      method: "POST",
      headers: { Authorization: `Bearer ${getAccessToken()}` },
      credentials: "include",
    });
    clearAccessToken();
    localStorage.removeItem("cd_current_ws");
    router.replace("/login");
  };

  const enterWorkspace = (ws: WorkspaceSummary) => {
    setCurrentWorkspace(ws.id);
    setCurrentId(ws.id);
    message.success(`已进入「${ws.name}」`);
    router.push("/app/home");
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7f9]">
        <Spin size="large" />
      </main>
    );
  }

  return (
    <>
      <div className="pointer-events-none fixed right-[18px] top-[60px] z-[460] flex flex-col gap-2.5">
        {notices.map((n) => (
          <PushNotice
            key={n.id}
            {...n}
            onClose={() => setNotices((list) => list.filter((x) => x.id !== n.id))}
          />
        ))}
      </div>

      <main className="min-h-screen bg-[#f6f7f9] px-6 py-16">
        <div className="mx-auto w-full max-w-[880px]">
          <h2 className="text-[24px] font-semibold tracking-[-0.02em]">选择一个工作区</h2>
          <p className="mt-2 mb-[26px] text-[13.5px] text-[#6b7280]">
            你当前属于 {workspaces.length} 个工作区。数据完全隔离，点击卡片进入，点击 ···
            可编辑或删除。
          </p>

          <div className="ws-grid">
            {workspaces.map((ws) => (
              <div
                key={ws.id}
                onClick={() => enterWorkspace(ws)}
                className="flex cursor-pointer items-center gap-[13px] rounded-xl border border-[#e6e8ee] bg-white p-4 transition hover:-translate-y-px hover:border-[#bfdbfe] hover:shadow-[0_4px_16px_rgba(29,78,216,.08)]"
              >
                <span
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[13px] font-bold text-white"
                  style={{
                    background: ws.gradient ?? "linear-gradient(135deg,#1e40af,#334155)",
                  }}
                >
                  {ws.short}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14px] font-semibold">{ws.name}</div>
                  <div className="truncate text-[11px] text-[#94a3b8]">
                    {PLAN_LABEL[ws.plan] ?? ws.plan} · {ws.memberCount} 名成员 · 你是{" "}
                    {ROLE_LABEL[ws.role] ?? ws.role}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-[5px]">
                  {ws.id === currentId && (
                    <span className="inline-flex h-[22px] items-center gap-[5px] rounded-full bg-[#ecfdf5] px-2 text-[11.5px] font-semibold text-[#047857]">
                      <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      当前
                    </span>
                  )}
                  <Dropdown
                    trigger={["click"]}
                    menu={{
                      items: [
                        { key: "enter", label: "进入工作区" },
                        {
                          key: "settings",
                          label: "工作区设置",
                          disabled: true,
                        },
                        { key: "copy", label: "复制工作区标识" },
                      ],
                      onClick: ({ key, domEvent }) => {
                        domEvent.stopPropagation();
                        if (key === "enter") enterWorkspace(ws);
                        if (key === "copy") {
                          navigator.clipboard?.writeText(ws.slug);
                          message.success("工作区标识已复制");
                        }
                      },
                    }}
                  >
                    <button
                      type="button"
                      onClick={(e) => e.stopPropagation()}
                      className="rounded-md px-2 py-1 text-[13px] text-[#64748b] transition hover:bg-[#f1f3f9]"
                      aria-label="管理工作区"
                    >
                      ···
                    </button>
                  </Dropdown>
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={() => message.info("创建新工作区功能开发中")}
              className="flex min-h-[74px] items-center justify-center rounded-xl border border-dashed border-[#d5d9e3] bg-white text-[13px] font-medium text-[#8892a4] transition hover:border-[#bfdbfe] hover:text-[#1d4ed8]"
            >
              ＋ 创建新工作区
            </button>
          </div>

          <p className="mt-[30px] text-[12.5px] text-[#8892a4]">
            以 {user?.email} 登录 ·{" "}
            <button type="button" onClick={logout} className="text-[#1d4ed8] hover:underline">
              退出登录
            </button>
          </p>
        </div>
      </main>
    </>
  );
}
