"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { App, Input, Modal } from "antd";
import { apiGet, apiSend, currentWorkspaceId } from "@/lib/app-data";

type Tag = { id: string; name: string; color: string };
type Project = { id: string; name: string };
type ApiKey = {
  id: string;
  name: string;
  masked: string;
  scope: string;
  active: boolean;
  created: string;
  last: string;
};
type SettingsData = {
  workspace: {
    id: string;
    name: string;
    slug: string;
    short: string | null;
    plan: string;
    ownerId: string;
  } | null;
  role: string;
  tags: Tag[];
  projects: Project[];
  tagCounts: Record<string, number>;
  keys: ApiKey[];
};

const PERMS: { group: string; label: string; values: Record<string, boolean> }[] = [
  {
    group: "工单",
    label: "创建工单",
    values: { OWNER: true, ADMIN: true, AGENT: true, MEMBER: true, VIEWER: false },
  },
  {
    group: "工单",
    label: "编辑全部工单",
    values: { OWNER: true, ADMIN: true, AGENT: true, MEMBER: false, VIEWER: false },
  },
  {
    group: "工单",
    label: "删除工单",
    values: { OWNER: true, ADMIN: true, AGENT: false, MEMBER: false, VIEWER: false },
  },
  {
    group: "协作",
    label: "评论与附件",
    values: { OWNER: true, ADMIN: true, AGENT: true, MEMBER: true, VIEWER: true },
  },
  {
    group: "协作",
    label: "管理任务",
    values: { OWNER: true, ADMIN: true, AGENT: true, MEMBER: true, VIEWER: false },
  },
  {
    group: "管理",
    label: "邀请与管理成员",
    values: { OWNER: true, ADMIN: true, AGENT: false, MEMBER: false, VIEWER: false },
  },
  {
    group: "管理",
    label: "配置标签与项目",
    values: { OWNER: true, ADMIN: true, AGENT: false, MEMBER: false, VIEWER: false },
  },
  {
    group: "管理",
    label: "管理 API Key",
    values: { OWNER: true, ADMIN: true, AGENT: false, MEMBER: false, VIEWER: false },
  },
  {
    group: "工作区",
    label: "修改工作区设置",
    values: { OWNER: true, ADMIN: false, AGENT: false, MEMBER: false, VIEWER: false },
  },
  {
    group: "工作区",
    label: "转让所有权 / 删除",
    values: { OWNER: true, ADMIN: false, AGENT: false, MEMBER: false, VIEWER: false },
  },
];

const ROLES = ["OWNER", "ADMIN", "AGENT", "MEMBER", "VIEWER"];
const ROLE_LABEL: Record<string, string> = {
  OWNER: "Owner",
  ADMIN: "Admin",
  AGENT: "Agent",
  MEMBER: "Member",
  VIEWER: "Viewer",
};

export default function SettingsPage() {
  const { message } = App.useApp();
  const [data, setData] = useState<SettingsData | null>(null);
  const [tab, setTab] = useState("perms");
  const [tagModal, setTagModal] = useState<{ kind: "tag" | "project" } | null>(null);
  const [newName, setNewName] = useState("");
  const [keyModal, setKeyModal] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [rawKey, setRawKey] = useState<string | null>(null);
  const [wsName, setWsName] = useState("");
  const [wsShort, setWsShort] = useState("");

  const load = useCallback(async () => {
    const ws = currentWorkspaceId();
    if (!ws) return;
    const r = await apiGet<SettingsData>(`/api/settings?workspaceId=${ws}`);
    if (r.ok) {
      startTransition(() => {
        setData(r.data);
        setWsName(r.data.workspace?.name ?? "");
        setWsShort(r.data.workspace?.short ?? "");
      });
    } else message.error(r.message);
  }, [message]);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) return <div className="content muted">加载中…</div>;

  const canManage = data.role === "OWNER" || data.role === "ADMIN";

  const addItem = async () => {
    if (!newName.trim()) return;
    const r = await apiSend("/api/settings/tags", "POST", {
      workspaceId: currentWorkspaceId(),
      name: newName,
      kind: tagModal?.kind,
    });
    if (!r.ok) {
      message.error(r.message);
      return;
    }
    setTagModal(null);
    setNewName("");
    load();
  };

  const removeItem = async (id: string, kind: "tag" | "project") => {
    const r = await apiSend(
      `/api/settings/tags?workspaceId=${currentWorkspaceId()}&id=${id}&kind=${kind}`,
      "DELETE",
    );
    if (r.ok) load();
    else message.error(r.message);
  };

  const createKey = async () => {
    const r = await apiSend<{ key: string }>("/api/settings/keys", "POST", {
      workspaceId: currentWorkspaceId(),
      name: keyName || "未命名 Key",
    });
    if (!r.ok) {
      message.error(r.message);
      return;
    }
    setRawKey(r.data.key);
    setKeyName("");
    load();
  };

  const toggleKey = async (id: string) => {
    const r = await apiSend(`/api/settings/keys/${id}`, "PATCH", {});
    if (r.ok) load();
    else message.error(r.message);
  };

  const saveWorkspace = async () => {
    const r = await apiSend("/api/settings", "PATCH", {
      workspaceId: currentWorkspaceId(),
      name: wsName,
      short: wsShort,
    });
    if (r.ok) {
      message.success("已保存");
      load();
    } else message.error(r.message);
  };

  const tabs = [
    ["perms", "角色权限"],
    ["tags", "标签与项目"],
    ["keys", "API Key"],
    ["workspace", "工作区设置"],
  ];

  return (
    <div className="content">
      <div className="chips">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            className={`chip ${tab === key ? "on" : ""}`}
            onClick={() => setTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "perms" && (
        <>
          <p className="muted" style={{ marginBottom: 14, fontSize: 13 }}>
            权限按工作区维度配置。当前角色为 {ROLE_LABEL[data.role] ?? data.role}，以下为只读预览。
          </p>
          <div className="card" style={{ overflow: "hidden" }}>
            <table className="tbl matrix">
              <thead>
                <tr>
                  <th>权限项</th>
                  {ROLES.map((r) => (
                    <th key={r}>{ROLE_LABEL[r]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMS.map((perm) => (
                  <tr key={perm.label}>
                    <td>{perm.label}</td>
                    {ROLES.map((r) => (
                      <td key={r}>
                        <span className={perm.values[r] ? "yes" : "no"}>
                          {perm.values[r] ? "✓" : "—"}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "tags" && (
        <div className="two-col">
          <div className="card" style={{ padding: "16px 18px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <div className="sec-title" style={{ margin: 0 }}>
                标签
              </div>
              <button
                className="app-btn sm"
                disabled={!canManage}
                onClick={() => setTagModal({ kind: "tag" })}
              >
                ＋ 新建
              </button>
            </div>
            {data.tags.map((t) => (
              <div
                key={t.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 0",
                  borderBottom: "1px solid #f2f4f8",
                }}
              >
                <span
                  className="tag"
                  style={{ background: t.color, fontSize: 12, padding: "4px 9px" }}
                >
                  {t.name}
                </span>
                <div style={{ flex: 1 }} />
                <button
                  className="app-btn sm ghost"
                  disabled={!canManage}
                  onClick={() => removeItem(t.id, "tag")}
                >
                  删除
                </button>
              </div>
            ))}
          </div>
          <div className="card" style={{ padding: "16px 18px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <div className="sec-title" style={{ margin: 0 }}>
                项目
              </div>
              <button
                className="app-btn sm"
                disabled={!canManage}
                onClick={() => setTagModal({ kind: "project" })}
              >
                ＋ 新建
              </button>
            </div>
            {data.projects.map((p) => (
              <div
                key={p.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 0",
                  borderBottom: "1px solid #f2f4f8",
                }}
              >
                <b style={{ fontSize: 13 }}>{p.name}</b>
                <span className="muted">{data.tagCounts[p.name] ?? 0} 个工单</span>
                <div style={{ flex: 1 }} />
                <button
                  className="app-btn sm ghost"
                  disabled={!canManage}
                  onClick={() => removeItem(p.id, "project")}
                >
                  删除
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "keys" && (
        <>
          <p className="muted" style={{ marginBottom: 14, fontSize: 13 }}>
            仅 Owner / Admin 可管理。Key 用于调用 REST API，请妥善保管。
          </p>
          <div className="card" style={{ overflow: "hidden" }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>名称</th>
                  <th>Key</th>
                  <th>创建时间</th>
                  <th>最近使用</th>
                  <th>状态</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.keys.map((k) => (
                  <tr key={k.id}>
                    <td>
                      <b>{k.name}</b>
                      <div className="muted">{k.scope}</div>
                    </td>
                    <td>
                      <span className="key">{k.masked}</span>
                    </td>
                    <td className="muted">{k.created}</td>
                    <td className="muted">{k.last}</td>
                    <td>
                      <span className={`badge ${k.active ? "b-done" : "b-closed"}`}>
                        {k.active ? "启用" : "已吊销"}
                      </span>
                    </td>
                    <td>
                      <button
                        className="app-btn sm ghost"
                        disabled={!canManage}
                        onClick={() => toggleKey(k.id)}
                      >
                        {k.active ? "吊销" : "恢复"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ marginTop: 16 }}>
            <button
              className="app-btn primary"
              disabled={!canManage}
              onClick={() => setKeyModal(true)}
            >
              ＋ 创建 Key
            </button>
          </div>
        </>
      )}

      {tab === "workspace" && (
        <div className="content" style={{ maxWidth: 720, padding: 0 }}>
          <div className="card" style={{ padding: 18 }}>
            <div className="sec-title">基本信息</div>
            <div style={{ marginBottom: 12 }}>
              <label className="muted">工作区名称</label>
              <Input
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                disabled={!canManage}
              />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="muted">简称（2 个字符）</label>
              <Input
                value={wsShort}
                maxLength={2}
                onChange={(e) => setWsShort(e.target.value)}
                disabled={!canManage}
              />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label className="muted">套餐</label>
              <Input value={data.workspace?.plan ?? ""} disabled />
            </div>
            <button className="app-btn primary" disabled={!canManage} onClick={saveWorkspace}>
              保存基本设置
            </button>
          </div>

          <div className="card" style={{ padding: 18, marginTop: 14, borderColor: "#fecaca" }}>
            <div className="sec-title" style={{ color: "#b91c1c" }}>
              危险操作
            </div>
            <div className="set-row">
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>转让所有权</div>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  将 Owner 身份转给其他成员。
                </div>
              </div>
              <button className="app-btn sm" disabled>
                转让
              </button>
            </div>
            <div className="set-row">
              <div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>删除工作区</div>
                <div className="muted" style={{ fontSize: 11.5 }}>
                  将永久删除全部数据，不可恢复。
                </div>
              </div>
              <button
                className="app-btn sm"
                style={{ background: "#dc2626", color: "#fff" }}
                disabled
              >
                删除工作区
              </button>
            </div>
          </div>
        </div>
      )}

      <Modal
        title={tagModal?.kind === "project" ? "新建项目" : "新建标签"}
        open={!!tagModal}
        onCancel={() => setTagModal(null)}
        onOk={addItem}
        okText="创建"
      >
        <Input
          style={{ marginTop: 16 }}
          placeholder="名称"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
        />
      </Modal>

      <Modal
        title="创建 API Key"
        open={keyModal}
        onCancel={() => setKeyModal(false)}
        onOk={createKey}
        okText="创建"
      >
        <Input
          style={{ marginTop: 16 }}
          placeholder="Key 名称，如：生产环境集成"
          value={keyName}
          onChange={(e) => setKeyName(e.target.value)}
        />
      </Modal>

      <Modal title="API Key 已创建" open={!!rawKey} onCancel={() => setRawKey(null)} footer={null}>
        <p className="muted">请立即复制并妥善保存，此 Key 只显示一次。</p>
        <div
          className="key"
          style={{ padding: 12, background: "#f1f5f9", borderRadius: 8, wordBreak: "break-all" }}
        >
          {rawKey}
        </div>
      </Modal>
    </div>
  );
}
