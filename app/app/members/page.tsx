"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { App, Dropdown, Input, Modal } from "antd";
import { apiGet, apiSend, currentWorkspaceId } from "@/lib/app-data";
import { Avatar } from "@/components/ui/TicketBits";

type Member = {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  joinedAt: string | null;
  lastActive: string | null;
};

const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  AGENT: "Agent",
  MEMBER: "Member",
  VIEWER: "Viewer",
};

const ROLES = ["OWNER", "ADMIN", "AGENT", "MEMBER", "VIEWER"];

export default function MembersPage() {
  const { message } = App.useApp();
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("MEMBER");

  const load = useCallback(async () => {
    const ws = currentWorkspaceId();
    if (!ws) return;
    const r = await apiGet<{ members: Member[] }>(`/api/members?workspaceId=${ws}`);
    if (r.ok) startTransition(() => setMembers(r.data.members));
    else message.error(r.message);
  }, [message]);

  useEffect(() => {
    load();
  }, [load]);

  const changeRole = async (member: Member, newRole: string) => {
    const r = await apiSend(`/api/members/${member.id}`, "PATCH", { role: newRole });
    if (r.ok) load();
    else message.error(r.message);
  };

  const invite = async () => {
    const r = await apiSend("/api/members", "POST", {
      workspaceId: currentWorkspaceId(),
      email,
      role,
    });
    if (!r.ok) {
      message.error(r.message);
      return;
    }
    setInviteOpen(false);
    setEmail("");
    message.success("邀请已发送");
    load();
  };

  const pending = members.filter((m) => m.status === "PENDING");

  return (
    <div className="content">
      {pending.length > 0 && (
        <div className="banner">
          <div>
            你有 <b>{pending.length}</b> 个待接受的邀请。
          </div>
          <button className="app-btn sm">重新发送</button>
        </div>
      )}

      <div className="card" style={{ overflow: "hidden", marginTop: 14 }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>成员</th>
              <th style={{ width: 120 }}>角色</th>
              <th style={{ width: 130 }}>状态</th>
              <th style={{ width: 150 }}>最近活跃</th>
              <th style={{ width: 70 }}></th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>
                  <div className="who">
                    <Avatar name={m.name} />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{m.name}</div>
                      <div className="muted" style={{ fontSize: 11.5 }}>
                        {m.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <Dropdown
                    trigger={["click"]}
                    menu={{
                      items: ROLES.map((r) => ({ key: r, label: ROLE_LABEL[r] })),
                      onClick: ({ key }) => changeRole(m, key),
                    }}
                  >
                    <span className="link-like">
                      <span
                        className={`role ${m.role.toLowerCase()}`}
                        style={{
                          padding: "2px 8px",
                          borderRadius: 6,
                          fontSize: 11.5,
                          fontWeight: 600,
                        }}
                      >
                        {ROLE_LABEL[m.role] ?? m.role}
                      </span>
                    </span>
                  </Dropdown>
                </td>
                <td className="muted">{m.status === "ACTIVE" ? "已加入" : "待接受"}</td>
                <td className="muted">
                  {m.lastActive ? new Date(m.lastActive).toLocaleDateString("zh-CN") : "—"}
                </td>
                <td>
                  <Dropdown
                    menu={{
                      items: [{ key: "remove", label: "移除成员", danger: true }],
                      onClick: () => message.info("移除成员需 Owner 操作"),
                    }}
                    trigger={["click"]}
                  >
                    <button className="app-btn sm ghost">···</button>
                  </Dropdown>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card" style={{ padding: "16px 18px", marginTop: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 10 }}>角色说明</div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))",
            gap: 16,
            fontSize: 12.5,
            color: "#5b6577",
            lineHeight: 1.7,
          }}
        >
          <div>
            <b>Owner</b>
            <div style={{ marginTop: 6 }}>
              拥有全部权限，可删除工作区、转让所有权。每个工作区仅 1 人。
            </div>
          </div>
          <div>
            <b>Admin</b>
            <div style={{ marginTop: 6 }}>可管理成员、标签、项目与全部工单，不能删除工作区。</div>
          </div>
          <div>
            <b>Member</b>
            <div style={{ marginTop: 6 }}>可创建和处理工单、评论、上传附件，不能管理成员。</div>
          </div>
          <div>
            <b>Viewer</b>
            <div style={{ marginTop: 6 }}>仅可查看工单并评论，适合外部协作者。</div>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 16 }}>
        <button className="app-btn primary" onClick={() => setInviteOpen(true)}>
          ＋ 邀请成员
        </button>
      </div>

      <Modal
        title="邀请成员"
        open={inviteOpen}
        onCancel={() => setInviteOpen(false)}
        onOk={invite}
        okText="发送邀请"
      >
        <div style={{ marginTop: 16 }}>
          <label className="muted">邮箱</label>
          <Input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="teammate@company.com"
          />
          <label className="muted" style={{ display: "block", marginTop: 12 }}>
            角色
          </label>
          <select
            className="input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            style={{ width: "100%" }}
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
      </Modal>
    </div>
  );
}
