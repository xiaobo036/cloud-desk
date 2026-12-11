"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App } from "antd";
import { apiGet, apiSend, currentWorkspaceId } from "@/lib/app-data";
import { openNewTicket } from "@/components/ticket/NewTicketModal";
import { Avatar } from "@/components/ui/TicketBits";

type Task = {
  id: number;
  text: string;
  done: boolean;
  due: string | null;
  ticketId: number;
  ticketTitle: string;
  ticketStatus: string;
  assignee: { id: string; name: string } | null;
};

type Result = { total: number; done: number; tasks: Task[] };

const TABS = [
  ["todo", "待执行"],
  ["mine", "指派给我"],
  ["done", "已完成"],
  ["all", "全部"],
];

export default function TasksPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const [data, setData] = useState<Result | null>(null);
  const [tab, setTab] = useState("todo");
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    const ws = currentWorkspaceId();
    if (!ws) return;
    const r = await apiGet<Result>(
      `/api/tasks?workspaceId=${ws}&tab=${tab}&q=${encodeURIComponent(q)}`,
    );
    if (r.ok) startTransition(() => setData(r.data));
    else message.error(r.message);
  }, [tab, q, message]);

  useEffect(() => {
    load();
  }, [load]);

  const toggle = async (task: Task) => {
    const r = await apiSend(`/api/tickets/${task.ticketId}/tasks/${task.id}`, "PATCH", {
      done: !task.done,
    });
    if (r.ok) load();
    else message.error(r.message);
  };

  return (
    <div className="content">
      <div className="card" style={{ padding: "14px 18px", marginBottom: 14 }}>
        <div className="task-head">
          <b style={{ fontSize: 13 }}>全部任务进度</b>
          <span className="muted">
            {data?.done ?? 0} / {data?.total ?? 0} 已完成
          </span>
        </div>
        <div className="task-progress">
          <i
            style={{
              width: `${data?.total ? Math.round(((data.done ?? 0) / data.total) * 100) : 0}%`,
            }}
          />
        </div>
      </div>

      <div className="chips">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`chip ${tab === key ? "on" : ""}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <input
          className="chip"
          style={{ width: 160 }}
          placeholder="搜索任务…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="chip on" onClick={openNewTicket}>
          ＋ 新建工单
        </button>
      </div>

      <div className="card" style={{ padding: "4px 18px 10px" }}>
        {data?.tasks.length ? (
          data.tasks.map((k) => (
            <div key={k.id} className="task-row">
              <span className={`task-check ${k.done ? "done" : ""}`} onClick={() => toggle(k)}>
                ✓
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  className={`task-text ${k.done ? "done" : ""}`}
                  style={{ cursor: "pointer" }}
                  onClick={() => router.push(`/app/tickets/${k.ticketId}`)}
                >
                  {k.text}
                </div>
                <div className="muted" style={{ fontSize: 11 }}>
                  #{k.ticketId} ·{" "}
                  <span
                    className="link-like"
                    onClick={() => router.push(`/app/tickets/${k.ticketId}`)}
                  >
                    {k.ticketTitle}
                  </span>
                  {k.due ? ` · 截止 ${k.due.slice(0, 10)}` : ""}
                </div>
              </div>
              <Avatar name={k.assignee?.name} />
              <button className="task-x" onClick={() => message.info("删除任务请在工单详情中操作")}>
                ✕
              </button>
            </div>
          ))
        ) : (
          <div className="empty">
            <b>这里没有任务</b>
            换个筛选条件或新建一个任务
          </div>
        )}
      </div>
    </div>
  );
}
