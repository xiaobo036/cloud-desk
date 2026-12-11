import type { ReactNode } from "react";

const STATUS_MAP: Record<string, { label: string; cls: string }> = {
  OPEN: { label: "待处理", cls: "b-open" },
  PROGRESS: { label: "进行中", cls: "b-progress" },
  REVIEW: { label: "待审核", cls: "b-review" },
  DONE: { label: "已完成", cls: "b-done" },
  CLOSED: { label: "已关闭", cls: "b-closed" },
};

const PRIO_MAP: Record<string, string> = {
  URGENT: "紧急",
  HIGH: "高",
  MED: "中",
  LOW: "低",
};

const AVATAR_COLORS = ["#1d4ed8", "#db2777", "#0891b2", "#ea580c", "#059669", "#7c3aed"];

export function StatusBadge({ status }: { status: string }) {
  const item = STATUS_MAP[status] ?? STATUS_MAP.OPEN;
  return <span className={`badge ${item.cls}`}>{item.label}</span>;
}

export function Priority({ value }: { value: string }) {
  return <span className={`prio p-${value}`}>{PRIO_MAP[value] ?? value}</span>;
}

export function Avatar({ name, size = "sm" }: { name?: string | null; size?: "sm" | "md" }) {
  if (!name) return <span className={`av ${size === "sm" ? "sm" : ""} none`}>?</span>;
  const color = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length];
  return (
    <span className={`av ${size === "sm" ? "sm" : ""}`} style={{ background: color }}>
      {name.slice(0, 1)}
    </span>
  );
}

export function Who({ name }: { name?: string | null }) {
  if (!name) return <span className="muted">未指派</span>;
  return (
    <span className="who">
      <Avatar name={name} />
      {name}
    </span>
  );
}

export function Icon({
  children,
  className,
  viewBox = "0 0 24 24",
}: {
  children: ReactNode;
  className?: string;
  viewBox?: string;
}) {
  return (
    <svg viewBox={viewBox} className={className}>
      {children}
    </svg>
  );
}
