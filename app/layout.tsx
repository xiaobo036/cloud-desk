import { Suspense } from "react";
import type { Metadata } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import AntdProvider from "@/components/providers/AntdProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "cloud-desk · 多租户工单系统",
  description: "收集、分派、跟进到闭环，一个工作区全部搞定。",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-CN" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<div className="min-h-screen bg-white" />}>
          <AntdRegistry>
            <AntdProvider>{children}</AntdProvider>
          </AntdRegistry>
        </Suspense>
      </body>
    </html>
  );
}
