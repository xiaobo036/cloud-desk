"use client";

import { App, ConfigProvider } from "antd";
import zhCN from "antd/locale/zh_CN";

export default function AntdProvider({ children }: { children: React.ReactNode }) {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: "#1d4ed8",
          colorError: "#dc2626",
          borderRadius: 8,
          fontSize: 13,
          controlHeight: 38,
          fontFamily:
            '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        },
      }}
    >
      <App>{children}</App>
    </ConfigProvider>
  );
}
