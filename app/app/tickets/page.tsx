"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { App } from "antd";
import { apiGet, currentWorkspaceId } from "@/lib/app-data";
import { Avatar, Priority, StatusBadge } from "@/components/ui/TicketBits";

type Ticket = {
  id: number;
  title: string;
  status: string;
  priority: string;
  source: string;
  mentions: number;
  project: string | null;
  tags: string[];
  assignee: { id: string; name: string } | null;
  reporter: { id: string; name: string } | null;
  taskCount: number;
  updated: string;
};

type Result = {
  total: number;
  page: number;
  pages: number;
  tickets: Ticket[];
};

const TABS = [
  ["all", "全部"],
  ["unresolved", "未解决"],
  ["mine", "待我处理"],
  ["done", "已完成"],
  ["closed", "已关闭"],
];

const STATUSES = [
  ["OPEN", "待处理"],
  ["PROGRESS", "进行中"],
  ["REVIEW", "待审核"],
  ["DONE", "已完成"],
  ["CLOSED", "已关闭"],
];

const PRIORITIES = [
  ["URGENT", "紧急"],
  ["HIGH", "高"],
  ["MED", "中"],
  ["LOW", "低"],
];

export default function TicketsPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const [data, setData] = useState<Result | null>(null);
  const [tab, setTab] = useState("all");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState("updated");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const ws = currentWorkspaceId();
    if (!ws) return;
    const params = new URLSearchParams({
      workspaceId: ws,
      tab,
      sort,
      page: String(page),
      size: "10",
    });
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (q) params.set("q", q);
    const r = await apiGet<Result>(`/api/tickets?${params}`);
    if (r.ok) startTransition(() => setData(r.data));
    else message.error(r.message);
  }, [tab, status, priority, sort, page, q, message]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="content">
      <div className="chips">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`chip ${tab === key ? "on" : ""}`}
            onClick={() => {
              setTab(key);
              setPage(1);
            }}
          >
            {label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <select
          className="chip"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">状态全部 ▾</option>
          {STATUSES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select
          className="chip"
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
        >
          <option value="">优先级全部 ▾</option>
          {PRIORITIES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
        <select className="chip" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="updated">最近更新 ▾</option>
          <option value="priority">优先级</option>
          <option value="id">编号</option>
          <option value="due">截止日期</option>
        </select>
        <input
          className="chip"
          style={{ width: 160 }}
          placeholder="搜索…"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        {data?.tickets.length ? (
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 36 }}>
                  <input
                    type="checkbox"
                    checked={!!data.tickets.length && data.tickets.every((t) => selected.has(t.id))}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked ? new Set(data.tickets.map((t) => t.id)) : new Set(),
                      )
                    }
                  />
                </th>
                <th style={{ width: 82 }}>编号</th>
                <th>标题</th>
                <th style={{ width: 120 }}>状态</th>
                <th style={{ width: 92 }}>优先级</th>
                <th style={{ width: 112 }}>负责人</th>
                <th style={{ width: 158 }}>标签</th>
                <th style={{ width: 96 }}>更新</th>
              </tr>
            </thead>
            <tbody>
              {data.tickets.map((t) => (
                <tr key={t.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selected.has(t.id)}
                      onChange={() => toggle(t.id)}
                    />
                  </td>
                  <td className="muted">#{t.id}</td>
                  <td>
                    <div className="t-title" onClick={() => router.push(`/app/tickets/${t.id}`)}>
                      {t.title}
                    </div>
                    <div className="t-sub">
                      来自 {t.source} · 被提及 {t.mentions} 次 · 任务 {t.taskCount}
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={t.status} />
                  </td>
                  <td>
                    <Priority value={t.priority} />
                  </td>
                  <td>
                    {t.assignee ? (
                      <span className="who">
                        <Avatar name={t.assignee.name} />
                        {t.assignee.name}
                      </span>
                    ) : (
                      <span className="muted">未指派</span>
                    )}
                  </td>
                  <td>
                    {t.tags.map((tag) => (
                      <span key={tag} className="tag" style={{ marginRight: 4 }}>
                        {tag}
                      </span>
                    ))}
                  </td>
                  <td className="muted">{t.updated}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty">
            <b>没有匹配的工单</b>
            试试调整搜索词或筛选条件
          </div>
        )}
      </div>

      <div className="pager">
        <span>
          显示 {data?.tickets.length ? (data.page - 1) * 10 + 1 : 0}–
          {Math.min((data?.page ?? 1) * 10, data?.total ?? 0)} 条，共 {data?.total ?? 0} 条
        </span>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <button
            className="app-btn sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            上一页
          </button>
          <span style={{ padding: "0 6px" }}>
            {page} / {data?.pages ?? 1}
          </span>
          <button
            className="app-btn sm"
            disabled={page >= (data?.pages ?? 1)}
            onClick={() => setPage((p) => p + 1)}
          >
            下一页
          </button>
        </div>
      </div>

      {selected.size > 0 && (
        <div className="bulk">
          <b>已选择 {selected.size} 项</b>
          <button className="app-btn sm" onClick={() => message.info("批量操作开发中")}>
            改状态
          </button>
          <button className="app-btn sm" onClick={() => message.info("批量操作开发中")}>
            指派负责人
          </button>
          <button className="app-btn sm" onClick={() => message.info("批量操作开发中")}>
            加标签
          </button>
          <button className="app-btn sm" onClick={() => message.info("批量操作开发中")}>
            删除
          </button>
          <button
            className="app-btn sm ghost"
            style={{ marginLeft: "auto" }}
            onClick={() => setSelected(new Set())}
          >
            取消选择
          </button>
        </div>
      )}

      <div style={{ marginTop: 12 }}>
        <Link href="/app/board" className="link-like" style={{ fontSize: 12 }}>
          切换到看板视图 →
        </Link>
      </div>
    </div>
  );
}
