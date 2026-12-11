"use client";

import { startTransition, useEffect, useState } from "react";
import Link from "next/link";
import { App } from "antd";
import { apiGet, currentWorkspaceId } from "@/lib/app-data";
import { Priority, StatusBadge } from "@/components/ui/TicketBits";

type Stats = {
  counts: Record<string, number>;
  total: number;
  urgent: number;
  myTasks: number;
  recent: { id: number; title: string; status: string; updated: string }[];
  assigned: {
    id: number;
    title: string;
    status: string;
    priority: string;
    updated: string;
    dueDate: string | null;
    _count: { tasks: number };
  }[];
  logs: { id: string; action: string; target: string; who: string; time: string }[];
};

const TREND = [38, 62, 45, 78, 56, 88, 70];
const DAYS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

export default function HomePage() {
  const { message } = App.useApp();
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    const ws = currentWorkspaceId();
    if (!ws) return;
    apiGet<Stats>(`/api/stats?workspaceId=${ws}`).then((r) => {
      if (r.ok) startTransition(() => setStats(r.data));
      else message.error(r.message);
    });
  }, [message]);

  if (!stats) return <div className="content muted">加载中…</div>;

  const cards = [
    { label: "全部工单", value: stats.total, desc: "本工作区累计", color: "#1d4ed8" },
    {
      label: "待处理",
      value: stats.counts.OPEN,
      desc: "需要尽快分派",
      color: "#ea580c",
      href: "/app/tickets",
    },
    {
      label: "进行中",
      value: stats.counts.PROGRESS,
      desc: "正在推进",
      color: "#2563eb",
      href: "/app/board",
    },
    {
      label: "待审核",
      value: stats.counts.REVIEW,
      desc: "等待确认",
      color: "#b45309",
      href: "/app/tickets",
    },
    {
      label: "紧急工单",
      value: stats.urgent,
      desc: "高优先级关注",
      color: "#dc2626",
      href: "/app/tickets",
    },
    {
      label: "我的任务",
      value: stats.myTasks,
      desc: "指派给我未完成",
      color: "#059669",
      href: "/app/tasks",
    },
  ];

  return (
    <div className="content">
      <div className="home-hero">
        <div>
          <div className="hero-eyebrow">工作区概览</div>
          <h2>你好，继续加油</h2>
          <p>
            当前有 <b style={{ color: "#1d4ed8" }}>{stats.counts.OPEN}</b> 个工单待处理、
            <b style={{ color: "#1d4ed8" }}>{stats.myTasks}</b> 个任务待执行，保持节奏。
          </p>
        </div>
        <div className="quick-grid">
          <Link href="/app/tickets" className="quick">
            <b>全部工单</b>
            <span>查看与筛选</span>
          </Link>
          <Link href="/app/tasks" className="quick">
            <b>我的任务</b>
            <span>待执行事项</span>
          </Link>
          <Link href="/app/members" className="quick">
            <b>成员</b>
            <span>协作团队</span>
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        {cards.map((c) => (
          <div key={c.label} className="card stat" style={{ borderTop: `2px solid ${c.color}` }}>
            <div className="l">{c.label}</div>
            <div className="n">{c.value}</div>
            <div className="d">
              {c.href ? (
                <Link href={c.href} className="link-like">
                  {c.desc} →
                </Link>
              ) : (
                c.desc
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="two-col">
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card" style={{ padding: "16px 18px" }}>
            <div className="task-head">
              <div className="sec-title" style={{ margin: 0 }}>
                我的待办
              </div>
              <Link href="/app/tickets" className="link-like" style={{ fontSize: 12 }}>
                全部工单 →
              </Link>
            </div>
            {stats.assigned.length ? (
              stats.assigned.map((t) => (
                <Link key={t.id} href={`/app/tickets/${t.id}`} className="list-row">
                  <StatusBadge status={t.status} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="t-title">{t.title}</div>
                    <div className="muted" style={{ fontSize: 11 }}>
                      任务 {t._count.tasks} 项 · {t.updated}
                      {t.dueDate ? ` · 截止 ${t.dueDate.slice(0, 10)}` : ""}
                    </div>
                  </div>
                  <Priority value={t.priority} />
                </Link>
              ))
            ) : (
              <div className="empty">
                <b>待办已清空</b>
                当前没有指派给你的工单
              </div>
            )}
          </div>

          <div className="card" style={{ padding: "16px 18px" }}>
            <div className="task-head">
              <div className="sec-title" style={{ margin: 0 }}>
                最近工单
              </div>
              <Link href="/app/board" className="link-like" style={{ fontSize: 12 }}>
                看板视图 →
              </Link>
            </div>
            {stats.recent.map((t) => (
              <Link key={t.id} href={`/app/tickets/${t.id}`} className="list-row">
                <span className="muted" style={{ fontWeight: 600 }}>
                  #{t.id}
                </span>
                <span className="t-title" style={{ flex: 1 }}>
                  {t.title}
                </span>
                <StatusBadge status={t.status} />
                <span className="muted">{t.updated}</span>
              </Link>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div className="card" style={{ padding: "16px 18px" }}>
            <div className="task-head">
              <div className="sec-title" style={{ margin: 0 }}>
                近 7 天活跃趋势
              </div>
              <span className="muted">共 49 次活动</span>
            </div>
            <div className="trend">
              {TREND.map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="trend-labels">
              {DAYS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>
          </div>

          <div className="card" style={{ padding: "16px 18px" }}>
            <div className="task-head">
              <div className="sec-title" style={{ margin: 0 }}>
                最新动态
              </div>
              <Link href="/app/audit" className="link-like" style={{ fontSize: 12 }}>
                审计日志 →
              </Link>
            </div>
            {stats.logs.length ? (
              stats.logs.map((l) => (
                <div key={l.id} className="act">
                  <span className="dot" />
                  <div style={{ flex: 1 }}>
                    {l.who} {l.action} <span className="muted">{l.target}</span>
                    <div className="muted" style={{ fontSize: 11 }}>
                      {l.time}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="muted">暂无动态</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
