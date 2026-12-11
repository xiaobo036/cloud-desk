"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { App, Dropdown, Input, Modal } from "antd";
import { apiGet, apiSend } from "@/lib/app-data";
import { Avatar, Priority, StatusBadge, Who } from "@/components/ui/TicketBits";

type Task = {
  id: number;
  text: string;
  done: boolean;
  due: string | null;
  assignee: { id: string; name: string } | null;
};

type Comment = {
  id: number;
  text: string;
  internal: boolean;
  time: string;
  author: { id: string; name: string; email: string };
};

type Ticket = {
  id: number;
  title: string;
  description: string;
  status: string;
  priority: string;
  source: string;
  project: string | null;
  tags: string[];
  dueDate: string | null;
  createdAt: string;
  updated: string;
  assignee: { id: string; name: string } | null;
  reporter: { id: string; name: string } | null;
  tasks: Task[];
  comments: Comment[];
  watchers: { id: string; name: string; email: string }[];
  related: { id: number; title: string }[];
};

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { message } = App.useApp();
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [comment, setComment] = useState("");
  const [internal, setInternal] = useState(false);
  const [taskModal, setTaskModal] = useState(false);
  const [taskText, setTaskText] = useState("");

  const load = useCallback(async () => {
    const r = await apiGet<Ticket>(`/api/tickets/${id}`);
    if (r.ok) startTransition(() => setTicket(r.data));
    else message.error(r.message);
  }, [id, message]);

  useEffect(() => {
    load();
  }, [load]);

  if (!ticket) return <div className="content muted">加载中…</div>;

  const patch = async (data: Record<string, unknown>) => {
    const r = await apiSend(`/api/tickets/${id}`, "PATCH", data);
    if (r.ok) load();
    else message.error(r.message);
  };

  const toggleTask = async (task: Task) => {
    const r = await apiSend(`/api/tickets/${id}/tasks/${task.id}`, "PATCH", { done: !task.done });
    if (r.ok) load();
    else message.error(r.message);
  };

  const addTask = async () => {
    if (!taskText.trim()) return;
    const r = await apiSend(`/api/tickets/${id}/tasks`, "POST", { text: taskText });
    if (r.ok) {
      setTaskModal(false);
      setTaskText("");
      load();
    } else message.error(r.message);
  };

  const sendComment = async () => {
    if (!comment.trim()) return;
    const r = await apiSend(`/api/tickets/${id}/comments`, "POST", { text: comment, internal });
    if (r.ok) {
      setComment("");
      load();
    } else message.error(r.message);
  };

  const doneCount = ticket.tasks.filter((t) => t.done).length;
  const statusMenu = {
    items: ["OPEN", "PROGRESS", "REVIEW", "DONE", "CLOSED"].map((v) => ({
      key: v,
      label: <StatusBadge status={v} />,
    })),
    onClick: ({ key }: { key: string }) => patch({ status: key }),
  };
  const prioMenu = {
    items: [
      ["URGENT", "紧急"],
      ["HIGH", "高"],
      ["MED", "中"],
      ["LOW", "低"],
    ].map(([v, l]) => ({ key: v, label: l })),
    onClick: ({ key }: { key: string }) => patch({ priority: key }),
  };

  return (
    <div className="content detail">
      <div style={{ display: "flex", flexDirection: "column", gap: 16, minWidth: 0 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
            <span className="muted" style={{ fontWeight: 600 }}>
              #{ticket.id}
            </span>
            <Dropdown menu={statusMenu} trigger={["click"]}>
              <span className="link-like">
                <StatusBadge status={ticket.status} />
              </span>
            </Dropdown>
            <Dropdown menu={prioMenu} trigger={["click"]}>
              <span className="link-like">
                <Priority value={ticket.priority} />
              </span>
            </Dropdown>
          </div>
          <h1 style={{ fontSize: 22, letterSpacing: "-0.02em", lineHeight: 1.35 }}>
            {ticket.title}
          </h1>
          <div className="muted" style={{ marginTop: 8, fontSize: 12.5 }}>
            {ticket.reporter?.name ?? "系统"} 创建于 {ticket.createdAt} · {ticket.watchers.length}{" "}
            人关注 · 来自 <b style={{ color: "#475569" }}>{ticket.source}</b>
          </div>
        </div>

        <div className="card" style={{ padding: "14px 18px" }}>
          <div className="task-head">
            <b style={{ fontSize: 13 }}>执行任务</b>
            <span className="muted">
              {doneCount} / {ticket.tasks.length} 已完成
            </span>
          </div>
          <div className="task-progress" style={{ marginBottom: 10 }}>
            <i
              style={{
                width: `${ticket.tasks.length ? Math.round((doneCount / ticket.tasks.length) * 100) : 0}%`,
              }}
            />
          </div>
          {ticket.tasks.map((k) => (
            <div key={k.id} className="task-row">
              <span className={`task-check ${k.done ? "done" : ""}`} onClick={() => toggleTask(k)}>
                ✓
              </span>
              <span className={`task-text ${k.done ? "done" : ""}`}>{k.text}</span>
              <Who name={k.assignee?.name} />
              <button className="task-x" onClick={() => message.info("删除任务开发中")}>
                ✕
              </button>
            </div>
          ))}
          <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
            <button className="app-btn sm" onClick={() => setTaskModal(true)}>
              ＋ 添加任务
            </button>
            <button className="app-btn sm ghost" onClick={() => router.push("/app/tasks")}>
              查看我的任务
            </button>
          </div>
        </div>

        <div className="card" style={{ padding: "16px 18px" }}>
          <div className="sec-title">描述</div>
          <div
            style={{ fontSize: 13.5, lineHeight: 1.8, color: "#334155" }}
            dangerouslySetInnerHTML={{ __html: ticket.description }}
          />
        </div>

        <div>
          <div className="sec-title">活动与评论</div>
          <div className="timeline">
            {ticket.comments.map((c) => (
              <div key={c.id} className="tl-item">
                <Avatar name={c.author.name} />
                <div className="tl-body">
                  <div className="tl-head">
                    <b>{c.author.name}</b>
                    {c.internal ? " · 内部备注" : ""} · {c.time}
                  </div>
                  <div className={`tl-card ${c.internal ? "internal" : ""}`}>{c.text}</div>
                </div>
              </div>
            ))}
            <div className="tl-item">
              <Avatar name="我" />
              <div className="tl-body">
                <div className="tl-card" style={{ padding: 0, overflow: "hidden" }}>
                  <Input.TextArea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="写下你的回复…"
                    autoSize={{ minRows: 3 }}
                    variant="borderless"
                  />
                  <div
                    style={{
                      borderTop: "1px solid #eef0f5",
                      padding: 8,
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <button
                      className={`app-btn sm ghost ${internal ? "" : ""}`}
                      style={internal ? { background: "#fffbeb", color: "#b45309" } : undefined}
                      onClick={() => setInternal((v) => !v)}
                    >
                      {internal ? "● 内部备注" : "○ 公开回复"}
                    </button>
                    <div style={{ flex: 1 }} />
                    <button className="app-btn sm primary" onClick={sendComment}>
                      发送
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card" style={{ padding: "6px 16px 12px" }}>
          <div className="prop">
            <span className="k">状态</span>
            <span className="v">
              <StatusBadge status={ticket.status} />
            </span>
          </div>
          <div className="prop">
            <span className="k">优先级</span>
            <span className="v">
              <Priority value={ticket.priority} />
            </span>
          </div>
          <div className="prop">
            <span className="k">负责人</span>
            <span className="v">
              <Who name={ticket.assignee?.name} />
            </span>
          </div>
          <div className="prop">
            <span className="k">报告人</span>
            <Who name={ticket.reporter?.name} />
          </div>
          <div className="prop">
            <span className="k">标签</span>
            <span>
              {ticket.tags.map((t) => (
                <span key={t} className="tag" style={{ marginRight: 4 }}>
                  {t}
                </span>
              ))}
            </span>
          </div>
          <div className="prop">
            <span className="k">截止日期</span>
            <span>{ticket.dueDate ? ticket.dueDate.slice(0, 10) : "未设置"}</span>
          </div>
          <div className="prop">
            <span className="k">所属项目</span>
            <span>{ticket.project ?? "未设置"}</span>
          </div>
          <div className="prop">
            <span className="k">关注者</span>
            <span style={{ display: "flex", gap: 4 }}>
              {ticket.watchers.map((w) => (
                <Avatar key={w.id} name={w.name} />
              ))}
              {!ticket.watchers.length && <span className="muted">无</span>}
            </span>
          </div>
        </div>

        <div className="card" style={{ padding: "14px 16px" }}>
          <div className="sec-title">相关工单</div>
          {ticket.related.length ? (
            ticket.related.map((t) => (
              <div key={t.id} style={{ fontSize: 12.5, lineHeight: 2 }}>
                <span className="muted">#{t.id}</span>{" "}
                <Link href={`/app/tickets/${t.id}`} className="link-like">
                  {t.title}
                </Link>
              </div>
            ))
          ) : (
            <span className="muted">暂无相关工单</span>
          )}
        </div>
      </div>

      <Modal
        title="添加任务"
        open={taskModal}
        onCancel={() => setTaskModal(false)}
        onOk={addTask}
        okText="添加"
      >
        <Input
          placeholder="任务内容"
          value={taskText}
          onChange={(e) => setTaskText(e.target.value)}
          onPressEnter={addTask}
        />
      </Modal>
    </div>
  );
}
