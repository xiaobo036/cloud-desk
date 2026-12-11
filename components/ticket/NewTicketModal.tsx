"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App, DatePicker, Form, Input, Modal, Select } from "antd";
import dayjs from "dayjs";
import { apiGet, apiSend, currentWorkspaceId } from "@/lib/app-data";

type Member = { userId: string; name: string; email: string; role: string };

export const NEW_TICKET_EVENT = "cd:new-ticket";

export function openNewTicket() {
  window.dispatchEvent(new Event(NEW_TICKET_EVENT));
}

export default function NewTicketModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { message } = App.useApp();
  const router = useRouter();
  const [form] = Form.useForm();
  const [members, setMembers] = useState<Member[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const ws = currentWorkspaceId();
    if (!ws) return;
    apiGet<{ members: Member[] }>(`/api/members?workspaceId=${ws}`).then((r) => {
      if (r.ok) setMembers(r.data.members);
    });
  }, [open]);

  const submit = async () => {
    const values = await form.validateFields();
    setSubmitting(true);
    const result = await apiSend<{ id: number }>("/api/tickets", "POST", {
      workspaceId: currentWorkspaceId(),
      title: values.title,
      description: `<p>${values.description ?? ""}</p>`,
      priority: values.priority,
      assigneeId: values.assigneeId || null,
      dueDate: values.dueDate ? values.dueDate.toISOString() : null,
      project: values.project || null,
      tags: [],
    });
    setSubmitting(false);

    if (!result.ok) {
      message.error(result.message);
      return;
    }
    message.success("工单已创建");
    form.resetFields();
    onClose();
    router.push(`/app/tickets/${result.data.id}`);
  };

  return (
    <Modal
      title="新建工单"
      open={open}
      onCancel={onClose}
      onOk={submit}
      okText="创建工单"
      confirmLoading={submitting}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
        <Form.Item
          name="title"
          label="标题"
          rules={[{ required: true, message: "请输入工单标题" }]}
        >
          <Input placeholder="简要描述遇到的问题" />
        </Form.Item>
        <Form.Item name="description" label="描述">
          <Input.TextArea placeholder="补充现象、预期与影响范围…" autoSize={{ minRows: 3 }} />
        </Form.Item>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <Form.Item name="priority" label="优先级" initialValue="MED">
            <Select
              options={[
                { value: "URGENT", label: "紧急" },
                { value: "HIGH", label: "高" },
                { value: "MED", label: "中" },
                { value: "LOW", label: "低" },
              ]}
            />
          </Form.Item>
          <Form.Item name="assigneeId" label="负责人">
            <Select
              allowClear
              placeholder="暂不指派"
              options={members.map((m) => ({ value: m.userId, label: m.name }))}
            />
          </Form.Item>
        </div>
        <Form.Item name="dueDate" label="截止日期">
          <DatePicker
            style={{ width: "100%" }}
            disabledDate={(d) => d && d < dayjs().startOf("day")}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
