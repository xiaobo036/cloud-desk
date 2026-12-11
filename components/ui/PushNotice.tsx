"use client";

import { useEffect, useRef } from "react";

export type PushKind = "ok" | "todo" | "info";

type PushNoticeProps = {
  title: string;
  text: string;
  kind?: PushKind;
  ico?: string;
  time?: string;
  duration?: number;
  onClose: () => void;
};

const ACCENT: Record<PushKind, string> = {
  ok: "border-l-[#059669]",
  todo: "border-l-[#b45309]",
  info: "border-l-[#1d4ed8]",
};

export default function PushNotice({
  title,
  text,
  kind = "info",
  ico = "◉",
  time = "刚刚",
  duration = 5600,
  onClose,
}: PushNoticeProps) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const left = useRef(duration);
  const startAt = useRef(0);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  const stop = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  useEffect(() => {
    startAt.current = Date.now();
    timer.current = setTimeout(() => closeRef.current(), duration);
    return stop;
  }, [duration]);

  return (
    <div
      onMouseEnter={() => {
        stop();
        left.current -= Date.now() - startAt.current;
      }}
      onMouseLeave={() => {
        startAt.current = Date.now();
        timer.current = setTimeout(() => closeRef.current(), Math.max(600, left.current));
      }}
      style={{ animation: "pushIn .22s ease" }}
      className={`pointer-events-auto w-[340px] max-w-[calc(100vw-36px)] rounded-lg border border-[#dfe3ec] border-l-[3px] ${ACCENT[kind]} bg-white px-3 py-2.5 shadow-[0_14px_38px_rgba(15,23,42,.18)]`}
    >
      <div className="flex items-center gap-[7px] text-[12.5px] font-bold text-[#1e293b]">
        <span className="grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[5px] bg-[#eff6ff] text-[10px] text-[#1d4ed8]">
          {ico}
        </span>
        <span>{title}</span>
        <span className="ml-auto text-[10.5px] font-normal text-[#a3a9b8]">{time}</span>
        <button
          type="button"
          onClick={onClose}
          className="text-[13px] text-[#a3a9b8] transition hover:text-[#64748b]"
          aria-label="关闭通知"
        >
          ✕
        </button>
      </div>
      <div className="mt-1.5 pl-[25px] text-[12.5px] leading-relaxed text-[#64748b]">{text}</div>
    </div>
  );
}
