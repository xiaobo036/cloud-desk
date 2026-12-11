"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { App, Dropdown } from "antd";
import {
  clearAccessToken,
  getCurrentWorkspace,
  getAccessToken,
  setCurrentWorkspace,
  type MeData,
  type WorkspaceSummary,
} from "@/lib/auth-client";
import { Avatar, Icon } from "@/components/ui/TicketBits";

type NavItem = { key: string; label: string; href: string; icon: React.ReactNode };

const NAV: { label: string; items: NavItem[] }[] = [
  {
    label: "工作区",
    items: [
      {
        key: "home",
        label: "概览",
        href: "/app/home",
        icon: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9 21v-7h6v7" />,
      },
      {
        key: "tickets",
        label: "工单",
        href: "/app/tickets",
        icon: <path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" />,
      },
      {
        key: "board",
        label: "看板",
        href: "/app/board",
        icon: (
          <>
            <rect x="3" y="4" width="5" height="16" rx="1.2" />
            <rect x="10" y="4" width="5" height="10" rx="1.2" />
            <rect x="17" y="4" width="4" height="13" rx="1.2" />
          </>
        ),
      },
      {
        key: "tasks",
        label: "我的任务",
        href: "/app/tasks",
        icon: <path d="M9 6h11M9 12h11M9 18h11M3 6l2 2 3-3M3 12l2 2 3-3M3 18l2 2 3-3" />,
      },
    ],
  },
  {
    label: "管理",
    items: [
      {
        key: "members",
        label: "成员",
        href: "/app/members",
        icon: (
          <>
            <path d="M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9.5" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          </>
        ),
      },
      {
        key: "audit",
        label: "审计日志",
        href: "/app/audit",
        icon: (
          <>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <path d="M14 2v6h6M8 13h8M8 17h5" />
          </>
        ),
      },
      {
        key: "settings",
        label: "设置",
        href: "/app/settings",
        icon: (
          <>
            <circle cx="12" cy="12" r="3" />
            <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
          </>
        ),
      },
    ],
  },
];

function titleFor(pathname: string) {
  const all = NAV.flatMap((g) => g.items);
  if (pathname.startsWith("/app/tickets/")) return "工单详情";
  return all.find((i) => pathname.startsWith(i.href))?.label ?? "概览";
}

export default function AppShell({
  children,
  extra,
  onNewTicket,
  search,
  onSearch,
}: {
  children: React.ReactNode;
  extra?: React.ReactNode;
  onNewTicket?: () => void;
  search?: string;
  onSearch?: (value: string) => void;
}) {
  const { message } = App.useApp();
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<MeData | null>(null);
  const [current, setCurrent] = useState<WorkspaceSummary | null>(null);

  useEffect(() => {
    const token = getAccessToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    fetch("/api/auth/me", { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (!res.ok) {
          router.replace("/login");
          return null;
        }
        return res.json();
      })
      .then((json: { success: boolean; data: MeData } | null) => {
        if (!json?.success) return;
        setMe(json.data);
        const saved = getCurrentWorkspace();
        const ws = json.data.workspaces.find((w) => w.id === saved) ?? json.data.workspaces[0];
        if (ws) {
          setCurrent(ws);
          setCurrentWorkspace(ws.id);
        }
      })
      .catch(() => message.error("加载用户信息失败"));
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

  if (!current) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f6f7f9]">
        <span className="text-sm text-[#94a3b8]">加载工作区…</span>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Dropdown
          trigger={["click"]}
          placement="bottomLeft"
          menu={{
            items: [
              ...(me?.workspaces ?? []).map((w) => ({
                key: w.id,
                label: `${w.id === current.id ? "✓ " : ""}${w.name}`,
              })),
              { type: "divider" as const },
              { key: "manage", label: "管理工作区" },
              { key: "logout", label: "退出登录" },
            ],
            onClick: ({ key }) => {
              if (key === "manage") {
                router.push("/workspaces");
                return;
              }
              if (key === "logout") {
                logout();
                return;
              }
              const ws = me?.workspaces.find((w) => w.id === key);
              if (ws) {
                setCurrentWorkspace(ws.id);
                setCurrent(ws);
                router.push("/app/home");
              }
            },
          }}
        >
          <div className="ws">
            <span className="ws-logo" style={{ background: current.gradient ?? undefined }}>
              {current.short}
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="ws-name">{current.name}</div>
              <div className="ws-sub">
                {current.plan} · {current.memberCount} 名成员
              </div>
            </div>
            <Icon className="chev">
              <path d="m6 9 6 6 6-6" />
            </Icon>
          </div>
        </Dropdown>

        <nav className="nav">
          {NAV.map((group) => (
            <div key={group.label}>
              <div className="nav-label">{group.label}</div>
              {group.items.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className={pathname.startsWith(item.href) ? "on" : ""}
                >
                  <Icon viewBox="0 0 24 24">{item.icon}</Icon>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          ))}
        </nav>

        <Dropdown
          trigger={["click"]}
          placement="topLeft"
          menu={{
            items: [
              { key: "profile", label: "个人设置" },
              { key: "workspace", label: "工作区设置" },
              { type: "divider" as const },
              { key: "logout", label: "退出登录" },
            ],
            onClick: ({ key }) => {
              if (key === "logout") logout();
              else message.info("该页面开发中");
            },
          }}
        >
          <div className="sidebar-foot">
            <Avatar name={me?.user.name} size="md" />
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 12.5, fontWeight: 600 }}>{me?.user.name}</div>
              <div className="ws-sub">{current.role}</div>
            </div>
          </div>
        </Dropdown>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="page-title">{titleFor(pathname)}</div>
          {extra}
          <div className="search-box">
            <Icon viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </Icon>
            <input
              placeholder="搜索标题、编号或标签…"
              value={search ?? ""}
              onChange={(e) => onSearch?.(e.target.value)}
            />
          </div>
          <button
            className="app-btn icon"
            aria-label="通知"
            onClick={() => message.info("暂无新通知")}
          >
            <Icon viewBox="0 0 24 24">
              <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
            </Icon>
          </button>
          <button className="app-btn primary" onClick={onNewTicket}>
            ＋ 新建工单
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
