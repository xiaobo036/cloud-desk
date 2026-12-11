import "dotenv/config";
import bcrypt from "bcrypt";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const url = new URL(process.env.DATABASE_URL!);
const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.slice(1),
});
const prisma = new PrismaClient({ adapter });

type SeedTicket = [
  number,
  string,
  string,
  string,
  string,
  string,
  string[],
  string,
  number,
  string,
  string,
  string,
];

const TICKETS: SeedTicket[] = [
  [
    1284,
    "导出报表时超时（超过 30s）",
    "PROGRESS",
    "HIGH",
    "wq",
    "zw",
    ["导出", "性能"],
    "客户成功",
    3,
    "2 小时前",
    "2026-12-08",
    "平台稳定性",
  ],
  [
    1283,
    "登录页在 Safari 上按钮错位",
    "OPEN",
    "URGENT",
    "ln",
    "ln",
    ["前端", "bug"],
    "客户成功",
    1,
    "10 分钟前",
    "2026-12-06",
    "官网前端",
  ],
  [
    1282,
    "移动端看板拖拽不流畅",
    "PROGRESS",
    "MED",
    "wq",
    "wq",
    ["前端"],
    "移动端",
    2,
    "3 小时前",
    "2026-12-10",
    "移动端",
  ],
  [
    1281,
    "支持按标签批量筛选工单",
    "REVIEW",
    "MED",
    "wq",
    "zw",
    ["功能"],
    "产品需求",
    0,
    "昨天",
    "2026-12-12",
    "工单系统",
  ],
  [
    1279,
    "成员邀请邮件进入垃圾箱",
    "OPEN",
    "HIGH",
    "",
    "ln",
    ["通知"],
    "客户成功",
    4,
    "昨天",
    "2026-12-07",
    "平台稳定性",
  ],
  [
    1276,
    "API 限流阈值需可配置",
    "DONE",
    "LOW",
    "zw",
    "wq",
    ["API"],
    "平台",
    1,
    "3 天前",
    "",
    "开放平台",
  ],
  [
    1275,
    "工作区名称支持 emoji",
    "OPEN",
    "MED",
    "zw",
    "ln",
    ["体验"],
    "产品需求",
    0,
    "3 天前",
    "2026-12-15",
    "工单系统",
  ],
  [
    1274,
    "工单详情页加载骨架屏",
    "DONE",
    "MED",
    "ln",
    "zw",
    ["体验"],
    "产品需求",
    1,
    "4 天前",
    "",
    "工单系统",
  ],
  [
    1273,
    "客服工单自动分配规则",
    "REVIEW",
    "HIGH",
    "ln",
    "zw",
    ["自动化"],
    "客户成功",
    2,
    "4 天前",
    "2026-12-09",
    "工单系统",
  ],
  [
    1272,
    "导出 CSV 中文乱码",
    "PROGRESS",
    "MED",
    "wq",
    "ln",
    ["导出", "bug"],
    "客户成功",
    1,
    "5 天前",
    "2026-12-11",
    "平台稳定性",
  ],
  [
    1271,
    "附件上传超过 10MB 报错",
    "OPEN",
    "LOW",
    "",
    "zw",
    ["附件"],
    "平台",
    0,
    "5 天前",
    "",
    "平台稳定性",
  ],
  [
    1269,
    "修复移动端输入框被键盘遮挡",
    "DONE",
    "HIGH",
    "wq",
    "ln",
    ["前端", "bug"],
    "移动端",
    2,
    "1 周前",
    "",
    "移动端",
  ],
  [
    1268,
    "工单批量导出 CSV",
    "OPEN",
    "MED",
    "",
    "zw",
    ["导出"],
    "客户成功",
    0,
    "1 周前",
    "2026-12-13",
    "平台稳定性",
  ],
  [
    1267,
    "支持 SLA 到期提醒",
    "CLOSED",
    "MED",
    "zw",
    "wq",
    ["功能"],
    "产品需求",
    1,
    "1 周前",
    "",
    "工单系统",
  ],
  [
    1266,
    "审计日志筛选条件太少",
    "CLOSED",
    "LOW",
    "ln",
    "zw",
    ["体验"],
    "平台",
    0,
    "1 周前",
    "",
    "平台稳定性",
  ],
  [
    1265,
    "邮件通知模板需支持自定义",
    "REVIEW",
    "LOW",
    "",
    "ln",
    ["通知"],
    "客户成功",
    1,
    "2 周前",
    "",
    "客户成功",
  ],
  [
    1264,
    "看板视图支持自定义分组",
    "PROGRESS",
    "LOW",
    "zw",
    "wq",
    ["体验"],
    "产品需求",
    0,
    "2 周前",
    "2026-12-20",
    "工单系统",
  ],
  [
    1263,
    "登录支持企业微信扫码",
    "OPEN",
    "MED",
    "ln",
    "zw",
    ["功能"],
    "产品需求",
    5,
    "2 周前",
    "2026-12-18",
    "官网前端",
  ],
  [
    1262,
    "标签颜色对比度不足",
    "DONE",
    "LOW",
    "wq",
    "ln",
    ["体验"],
    "产品需求",
    0,
    "2 周前",
    "",
    "工单系统",
  ],
  [
    1261,
    "关闭工单后仍收到评论邮件",
    "CLOSED",
    "LOW",
    "",
    "wq",
    ["通知"],
    "平台",
    1,
    "3 周前",
    "",
    "平台稳定性",
  ],
  [
    1260,
    "客户可查看自己提交的工单",
    "REVIEW",
    "HIGH",
    "ln",
    "zw",
    ["权限"],
    "客户成功",
    3,
    "3 周前",
    "2026-12-16",
    "客户成功",
  ],
  [
    1259,
    "修复富文本粘贴格式错乱",
    "DONE",
    "MED",
    "wq",
    "wq",
    ["前端", "bug"],
    "产品需求",
    0,
    "3 周前",
    "",
    "工单系统",
  ],
  [
    1258,
    "工作区数据导出功能",
    "OPEN",
    "LOW",
    "",
    "zw",
    ["功能"],
    "平台",
    0,
    "4 周前",
    "",
    "平台稳定性",
  ],
];

const USERS: [string, string, string][] = [
  ["zhangwei@acme.com", "张伟", "zw"],
  ["lina@acme.com", "李娜", "ln"],
  ["wangqiang@acme.com", "王强", "wq"],
  ["chenyu@acme.com", "陈宇", "cy"],
];

const FULL_DESC =
  '<p><b>现象：</b>在「报表 → 订单明细」页面选择时间范围超过 90 天时，点击导出会在 30 秒后返回 504，前端没有明确提示。</p><p style="margin-top:10px"><b>预期：</b>导出改为异步任务，先返回任务 ID，完成后通过站内通知下载。</p><p style="margin-top:10px"><b>影响范围：</b>约 20% 的企业客户，客户成功已收到 4 次反馈。</p>';

async function main() {
  const workspace = await prisma.workspace.findFirst({ where: { slug: "acme-inc" } });
  if (!workspace) throw new Error("未找到 Acme Inc. 工作区，请先注册");

  const passwordHash = await bcrypt.hash("12345678", 10);
  const userMap = new Map<string, bigint>();

  for (const [email, name, alias] of USERS) {
    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await prisma.user.create({ data: { email, name, passwordHash } });
      await prisma.workspaceMember.create({
        data: { workspaceId: workspace.id, userId: user.id, role: "MEMBER", joinedAt: new Date() },
      });
    }
    userMap.set(alias, user.id);
  }

  const ownerId = userMap.get("zw")!;
  const existing = await prisma.ticket.count({ where: { workspaceId: workspace.id } });
  if (existing > 0) {
    console.log(`工作区已有 ${existing} 个工单，跳过种子数据`);
    return;
  }

  for (const [
    num,
    title,
    status,
    priority,
    assignee,
    reporter,
    tags,
    source,
    mentions,
    ,
    due,
    project,
  ] of TICKETS) {
    await prisma.ticket.create({
      data: {
        id: num,
        workspaceId: workspace.id,
        title,
        description:
          num === 1284
            ? FULL_DESC
            : `<p>${title}</p><p style="margin-top:10px">详细描述待补充。</p>`,
        status: status as never,
        priority: priority as never,
        assigneeId: assignee ? (userMap.get(assignee) ?? null) : null,
        reporterId: userMap.get(reporter) ?? ownerId,
        source,
        mentions,
        dueDate: due ? new Date(due) : null,
        project,
        tags: JSON.stringify(tags),
      },
    });
  }

  await prisma.ticketTask.createMany({
    data: [
      {
        ticketId: 1284,
        text: "确认导出接口是同步还是队列",
        done: true,
        assigneeId: userMap.get("wq"),
      },
      { ticketId: 1284, text: "设计异步任务返回结构", done: false, assigneeId: userMap.get("wq") },
      {
        ticketId: 1284,
        text: "前端轮询任务状态并提示下载",
        done: false,
        assigneeId: userMap.get("zw"),
        due: new Date("2026-12-15"),
      },
      { ticketId: 1283, text: "复现 Safari 按钮错位", done: true, assigneeId: userMap.get("ln") },
      { ticketId: 1282, text: "优化看板拖拽流畅度", done: false, assigneeId: userMap.get("wq") },
    ],
  });

  await prisma.comment.createMany({
    data: [
      {
        ticketId: 1284,
        authorId: userMap.get("zw"),
        text: "这块后端要动，先看下现在导出接口是同步还是队列的？",
      },
      {
        ticketId: 1284,
        authorId: userMap.get("wq"),
        text: "确认是同步查询，90 天以上数据量会到百万级。我打算接 BullMQ 做成异步任务，前端轮询任务状态。预计今天下午出 PR。",
      },
      {
        ticketId: 1284,
        authorId: userMap.get("ln"),
        text: "客户那边已经催了两次，PR 出来后麻烦同步一下预计上线时间。",
        internal: true,
      },
    ],
  });

  await prisma.ticketWatcher.createMany({
    data: [
      { ticketId: 1284, userId: userMap.get("zw")! },
      { ticketId: 1284, userId: userMap.get("ln")! },
      { ticketId: 1283, userId: userMap.get("ln")! },
    ],
  });

  const tagNames = [
    "导出",
    "性能",
    "前端",
    "bug",
    "通知",
    "功能",
    "体验",
    "API",
    "权限",
    "附件",
    "自动化",
    "客户成功",
  ];
  const colors = [
    "#eff6ff",
    "#fef3c7",
    "#dbeafe",
    "#fee2e2",
    "#e0e7ff",
    "#dcfce7",
    "#f1f5f9",
    "#fae8ff",
  ];
  await prisma.tag.createMany({
    data: tagNames.map((name, i) => ({
      workspaceId: workspace.id,
      name,
      color: colors[i % colors.length],
    })),
  });

  await prisma.project.createMany({
    data: ["平台稳定性", "官网前端", "移动端", "工单系统", "开放平台", "客户成功"].map((name) => ({
      workspaceId: workspace.id,
      name,
    })),
  });

  const logSeed: [string, string, string, number][] = [
    ["创建了工单", "#1284", "zw", 12],
    ["将状态改为 进行中", "#1284", "wq", 40],
    ["指派给 王强", "#1284", "zw", 55],
    ["发表了评论", "#1284", "ln", 75],
    ["创建了工单", "#1283", "ln", 120],
    ["邀请了成员 lina@acme.com", "成员", "zw", 240],
    ["将状态改为 已完成", "#1274", "ln", 480],
    ["创建了标签 性能", "标签", "wq", 720],
  ];
  await prisma.auditLog.createMany({
    data: logSeed.map(([action, target, alias, minutesAgo]) => ({
      workspaceId: workspace.id,
      actorId: userMap.get(alias)!,
      action,
      target,
      createdAt: new Date(Date.now() - minutesAgo * 60000),
    })),
  });

  await prisma.apiKey.createMany({
    data: [
      {
        workspaceId: workspace.id,
        name: "生产环境集成",
        prefix: "cd_live_",
        keyHash: "seed-live-key-hash",
        scope: "readwrite",
        lastUsedAt: new Date(Date.now() - 3600000),
      },
      {
        workspaceId: workspace.id,
        name: "只读报表",
        prefix: "cd_live_",
        keyHash: "seed-read-key-hash",
        scope: "read",
        revokedAt: new Date(Date.now() - 86400000),
      },
    ],
  });

  console.log(`种子数据完成：${TICKETS.length} 个工单`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
