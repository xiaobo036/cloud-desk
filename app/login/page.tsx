"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { App, Button, Checkbox, Form, Input, Modal } from "antd";
import { GithubOutlined } from "@ant-design/icons";
import AuthLayout from "@/components/auth/AuthLayout";
import { postAuth, setAccessToken, setFlash, type AuthData } from "@/lib/auth-client";

type LoginValues = {
  email: string;
  password: string;
  remember: boolean;
};

export default function LoginPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const onFinish = async (values: LoginValues) => {
    setSubmitting(true);
    const result = await postAuth<AuthData>("login", {
      email: values.email,
      password: values.password,
      remember: values.remember,
    });
    setSubmitting(false);

    if (!result.ok) {
      message.error(result.message);
      return;
    }

    setAccessToken(result.data.accessToken);
    setFlash({
      title: "登录成功",
      text: `欢迎回来，${result.data.user.name}。你当前有 ${result.data.workspaces.length} 个工作区。`,
      kind: "ok",
      ico: "✓",
    });
    router.push("/workspaces");
  };

  return (
    <AuthLayout>
      <h2>登录</h2>
      <p className="sub">使用你的工作邮箱继续</p>

      <Form<LoginValues>
        layout="vertical"
        initialValues={{ remember: true }}
        onFinish={onFinish}
        requiredMark={false}
      >
        <Form.Item
          label="邮箱"
          name="email"
          rules={[
            { required: true, message: "请输入邮箱" },
            { type: "email", message: "请输入有效的邮箱地址" },
          ]}
        >
          <Input placeholder="you@company.com" autoComplete="email" />
        </Form.Item>

        <Form.Item
          label="密码"
          name="password"
          rules={[
            { required: true, message: "请输入密码" },
            { min: 6, message: "密码至少 6 位" },
          ]}
        >
          <Input.Password placeholder="至少 6 位" autoComplete="current-password" />
        </Form.Item>

        <div className="auth-row">
          <Form.Item name="remember" valuePropName="checked" noStyle>
            <Checkbox>记住我</Checkbox>
          </Form.Item>
          <button type="button" className="auth-link" onClick={() => setForgotOpen(true)}>
            忘记密码？
          </button>
        </div>

        <Button type="primary" htmlType="submit" block loading={submitting} className="btn-block">
          登录
        </Button>
      </Form>

      <div className="auth-divider">
        <span>或</span>
      </div>
      <Button
        block
        icon={<GithubOutlined />}
        className="btn-secondary"
        onClick={() => message.info("GitHub 授权登录待接入")}
      >
        使用 GitHub 继续
      </Button>

      <p className="auth-hint">
        还没有工作区？
        <Link href="/register" className="auth-link">
          免费创建一个
        </Link>
      </p>

      <Modal
        title="重置密码"
        open={forgotOpen}
        okText="发送重置链接"
        cancelText="取消"
        onCancel={() => setForgotOpen(false)}
        onOk={async () => {
          if (!forgotEmail.includes("@")) {
            message.error("请输入有效的邮箱地址");
            return;
          }
          const result = await postAuth("forgot-password", {
            email: forgotEmail,
          });
          if (!result.ok) {
            message.error(result.message);
            return false;
          }
          setForgotOpen(false);
          message.success("如果邮箱存在，重置链接已发送");
        }}
      >
        <p className="mb-2 text-[12.5px] font-semibold text-[#374151]">邮箱</p>
        <Input
          placeholder="you@company.com"
          value={forgotEmail}
          onChange={(e) => setForgotEmail(e.target.value)}
        />
        <p className="mt-3 text-[12.5px] text-[#8892a4]">我们将发送一封包含重置链接的邮件。</p>
      </Modal>
    </AuthLayout>
  );
}
