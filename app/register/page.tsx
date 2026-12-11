"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { App, Button, Checkbox, Form, Input } from "antd";
import { GithubOutlined } from "@ant-design/icons";
import AuthLayout from "@/components/auth/AuthLayout";
import { postAuth, setAccessToken, setFlash, type AuthData } from "@/lib/auth-client";

type RegisterValues = {
  email: string;
  workspace: string;
  password: string;
  confirm: string;
  agree: boolean;
};

export default function RegisterPage() {
  const { message } = App.useApp();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const onFinish = async (values: RegisterValues) => {
    if (!values.agree) {
      message.warning("请先同意服务条款与隐私政策");
      return;
    }
    setSubmitting(true);
    const result = await postAuth<AuthData>("register", {
      email: values.email,
      password: values.password,
      workspace: values.workspace,
    });
    setSubmitting(false);

    if (!result.ok) {
      message.error(result.message);
      return;
    }

    setAccessToken(result.data.accessToken);
    setFlash({
      title: "工作区创建成功",
      text: `「${values.workspace}」已就绪，开始你的第一张工单吧。`,
      kind: "ok",
      ico: "✓",
    });
    router.push("/workspaces");
  };

  return (
    <AuthLayout>
      <h2>创建工作区</h2>
      <p className="sub">免费开始，无需信用卡</p>

      <Form<RegisterValues>
        layout="vertical"
        initialValues={{ agree: true }}
        onFinish={onFinish}
        requiredMark={false}
      >
        <Form.Item
          label="工作邮箱"
          name="email"
          rules={[
            { required: true, message: "请输入工作邮箱" },
            { type: "email", message: "请输入有效的邮箱地址" },
          ]}
        >
          <Input placeholder="you@company.com" autoComplete="email" />
        </Form.Item>

        <Form.Item
          label="工作区名称"
          name="workspace"
          rules={[
            { required: true, message: "请输入工作区名称" },
            { max: 40, message: "工作区名称最多 40 个字符" },
          ]}
        >
          <Input placeholder="Acme Inc." autoComplete="organization" />
        </Form.Item>

        <Form.Item
          label="密码"
          name="password"
          rules={[
            { required: true, message: "请输入密码" },
            { min: 6, message: "密码至少 6 位" },
          ]}
        >
          <Input.Password placeholder="至少 6 位" autoComplete="new-password" />
        </Form.Item>

        <Form.Item
          label="确认密码"
          name="confirm"
          dependencies={["password"]}
          rules={[
            { required: true, message: "请再次输入密码" },
            ({ getFieldValue }) => ({
              validator: (_, value: string) =>
                !value || getFieldValue("password") === value
                  ? Promise.resolve()
                  : Promise.reject(new Error("两次输入的密码不一致")),
            }),
          ]}
        >
          <Input.Password placeholder="再次输入密码" autoComplete="new-password" />
        </Form.Item>

        <Form.Item name="agree" valuePropName="checked">
          <Checkbox className="text-[12.5px] text-[#5b6577]">
            我已阅读并同意服务条款与隐私政策
          </Checkbox>
        </Form.Item>

        <Button type="primary" htmlType="submit" block loading={submitting} className="btn-block">
          创建并进入
        </Button>
      </Form>

      <div className="auth-divider">
        <span>或</span>
      </div>
      <Button
        block
        icon={<GithubOutlined />}
        className="btn-secondary"
        onClick={() => message.info("GitHub 授权注册待接入")}
      >
        使用 GitHub 继续
      </Button>

      <p className="auth-hint">
        已有账号？
        <Link href="/login" className="auth-link">
          返回登录
        </Link>
      </p>
    </AuthLayout>
  );
}
