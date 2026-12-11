"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App } from "antd";
import { apiGet, apiSend, currentWorkspaceId } from "@/lib/app-data";
import { Avatar, Priority } from "@/components/ui/TicketBits";

type Ticket = {
  id: number;
  title: string;
  status: string;
  priority: string;
  tags: string[];
  assignee: { id: string; name: string } | null;
};

const COLS = [
  ["OPEN", "待处理", "#2563eb"],
  ["PROGRESS", "进行中", "#ea580c"],
  ["REVIEW", "待审核", "#0f4c81"],
  ["DONE", "已完成", "#059669"],
];

export default function BoardPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);

  const load = useCallback(async () => {
    const ws = currentWorkspaceId();
    if (!ws) return;
    const r = await apiGet<{ tickets: Ticket[] }>(`/api/tickets?workspaceId=${ws}&size=100`);
    if (r.ok) startTransition(() => setTickets(r.data.tickets));
    else message.error(r.message);
  }, [message]);

  useEffect(() => {
    load();
  }, [load]);

  const drop = async (status: string) => {
    if (dragging == null) return;
    setDragOver(null);
    const result = await apiSend(`/api/tickets/${dragging}`, "PATCH", { status });
    if (!result.ok) {
      message.error(result.message);
      return;
    }
    setTickets((list) => list.map((t) => (t.id === dragging ? { ...t, status } : t)));
    setDragging(null);
  };

  return (
    <div className="content">
      <div className="board">
        {COLS.map(([key, label, color]) => {
          const list = tickets.filter((t) => t.status === key);
          return (
            <div
              key={key}
              className={`col ${dragOver === key ? "drag-over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(key);
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={() => drop(key)}
            >
              <div className="col-head">
                <span className="dot-b" style={{ background: color }} />
                {label}
                <span className="col-count">{list.length}</span>
              </div>
              {list.map((t) => (
                <div
                  key={t.id}
                  className={`kcard ${dragging === t.id ? "dragging" : ""}`}
                  draggable
                  onDragStart={() => setDragging(t.id)}
                  onDragEnd={() => {
                    setDragging(null);
                    setDragOver(null);
                  }}
                  onClick={() => router.push(`/app/tickets/${t.id}`)}
                >
                  <div className="k-title">
                    #{t.id} {t.title}
                  </div>
                  <div className="k-foot">
                    <Priority value={t.priority} />
                    <span className="tag">{t.tags[0] ?? "未分类"}</span>
                    <span style={{ marginLeft: "auto" }}>
                      <Avatar name={t.assignee?.name} />
                    </span>
                  </div>
                </div>
              ))}
              <button className="add-card">＋ 添加工单</button>
            </div>
          );
        })}
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        提示：拖动卡片可变更状态；点击卡片查看详情。
      </p>
    </div>
  );
}
