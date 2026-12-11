"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { App } from "antd";
import { apiGet, currentWorkspaceId } from "@/lib/app-data";
import { Avatar } from "@/components/ui/TicketBits";

type Log = {
  id: string;
  action: string;
  target: string;
  who: string;
  email: string;
  time: string;
};

const FILTERS = ["all", "创建", "状态变更", "指派", "评论", "邀请"];

export default function AuditPage() {
  const { message } = App.useApp();
  const [logs, setLogs] = useState<Log[]>([]);
  const [type, setType] = useState("all");

  const load = useCallback(async () => {
    const ws = currentWorkspaceId();
    if (!ws) return;
    const r = await apiGet<{ logs: Log[] }>(
      `/api/audit?workspaceId=${ws}&type=${encodeURIComponent(type)}`,
    );
    if (r.ok) startTransition(() => setLogs(r.data.logs));
    else message.error(r.message);
  }, [type, message]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="content">
      <div className="chips">
        {FILTERS.map((f) => (
          <button key={f} className={`chip ${type === f ? "on" : ""}`} onClick={() => setType(f)}>
            {f === "all" ? "全部" : f}
          </button>
        ))}
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        {logs.length ? (
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: 110 }}>时间</th>
                <th style={{ width: 150 }}>操作者</th>
                <th>操作</th>
                <th style={{ width: 200 }}>对象</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="muted">{l.time}</td>
                  <td>
                    {l.email ? (
                      <span className="who">
                        <Avatar name={l.who} />
                        {l.who}
                      </span>
                    ) : (
                      <span className="muted">系统</span>
                    )}
                  </td>
                  <td>{l.action}</td>
                  <td className="muted">{l.target}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="empty">
            <b>没有匹配的记录</b>
            换一个筛选条件看看
          </div>
        )}
      </div>
    </div>
  );
}
