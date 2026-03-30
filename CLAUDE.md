# ClaudeWebCoding项目指南

## 项目简介
ClaudeWebCoding 是基于web的Claude Code图形化前端，通过**Claude Agent SDK** 将 Claude Code CLI 的全部能力以友好的 Web UI 呈现，支持：实时对话流、Tool Call 可视化、HIL 权限确认、Session 管理、上下文压缩、MCP 管理、Memory 管理、终端集成、Sub-Agent 树等 。

## 技术栈

| 层 | 技术 |
|----|------|
| 前端框架 | React 19 + Vite + TypeScript |
| UI 样式 | Tailwind CSS v4（Void Console 设计系统） |
| 前端状态 | Zustand（功能域独立 Store） |
| 后端框架 | Node.js + Express + ws |
| AI 集成 | `@anthropic-ai/claude-agent-sdk` |
| 终端 | node-pty + xterm.js |
| 代码查看 | CodeMirror 6 |
| 包管理 | pnpm workspace (Monorepo) |

## 开发命令

```bash
pnpm install   # 安装依赖（首次）
pnpm dev       # 同时启动前后端开发服务器（前端 :5173，后端 :3001）
pnpm build     # 构建生产版本
pnpm lint      # ESLint 检查
pnpm format    # Prettier 格式化
```

## 项目结构

```
packages/
├── shared/          # 共享类型定义
│   ├── src/types/   # WS协议、Session、Result类型
│   └── package.json
├── server/          # 后端服务
│   ├── src/
│   │   ├── services/   # session.ts, agent.ts
│   │   ├── ws/         # WebSocket handler
│   │   └── index.ts    # Express入口
│   ├── prisma/         # 数据库schema
│   └── package.json
└── web/             # 前端应用
    ├── src/
    │   ├── components/   # Layout, ChatArea, AgentTree等
    │   └── stores/       # Zustand appStore
    ├── index.html
    └── vite.config.ts
```

## 已实现功能

- ✅ Monorepo 结构 (pnpm workspace)
- ✅ 类型安全 WebSocket 协议
- ✅ Express + WebSocket 服务端
- ✅ Prisma + SQLite 数据持久化
- ✅ React 19 + Vite + Tailwind CSS v4
- ✅ 三栏布局 (文件树 / 对话区 / Agent面板)
- ✅ 会话管理 (创建、切换、列表)
- ✅ 流式消息 (WebSocket实时推送)
- ✅ Agent 执行树可视化
- ✅ 自动重连、空态处理

## 新增实现（下一阶段）

- ✅ **HIL 权限确认弹窗** — 支持批准/拒绝/超时，风险等级可视化
- ✅ **Tool Call 详情卡片** — 展示参数、进度、结果、耗时，可展开折叠
- ✅ **虚拟列表优化** — react-window，消息数>50时自动启用
- ✅ **终端集成 (node-pty)** — 真实PTY终端，xterm.js渲染，支持输入/输出/resize

## 待实现功能

- [ ] **其他 Agent 面板 Tab** — Agent管理/后台任务/工作流/Teams
- [ ] **Store 拆分** — 拆分为独立 domain stores
- [ ] **消息编辑、删除** — 消息右键菜单
- [ ] **文件变更感知** — 显示文件修改提示
- [ ] **MCP 管理** — Model Context Protocol 配置
- [ ] **Memory 管理** — 长期记忆存储与检索