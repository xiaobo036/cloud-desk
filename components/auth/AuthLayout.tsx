const features = [
  "多工作区隔离，成员与数据互不干扰",
  "列表 / 看板双视图，状态流转可视化",
  "细粒度角色权限与完整审计日志",
];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-shell">
      <section className="auth-left">
        <div className="relative z-10 w-full max-w-[420px]">
          <div className="brand-mark">CD</div>
          <h1 className="mt-6 text-[30px] leading-[1.3] font-bold tracking-[-0.02em]">
            让团队的每一个问题
            <br />
            都有归属和回响
          </h1>
          <p className="mt-[14px] max-w-[400px] text-sm leading-[1.75] text-white/[.78]">
            cloud-desk
            是为中小团队打造的多租户工单协作平台。收集、分派、跟进到闭环，一个工作区全部搞定。
          </p>
          <ul className="feat-list mt-[30px] flex flex-col gap-[14px]">
            {features.map((feature) => (
              <li key={feature} className="flex items-start gap-[10px] text-[13.5px] text-white/90">
                <span className="feat-dot">✓</span>
                {feature}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="auth-right">
        <div className="auth-form">{children}</div>
      </section>
    </main>
  );
}
