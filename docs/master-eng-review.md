# Engineering Review — ClaudeWebCoding Full Architecture Scaffold
Date: 2026-03-30
Branch: master

## Scope Changes

### 原始架构（已修改）
- 5 Tabs: Agent管理/执行树/后台任务/工作流/Teams
- 4 Stores: chatStore/terminalStore/sessionStore/hilStore

### 简化后架构（已采纳）
- 1 Tab: 执行树（核心功能）
- 1 Store: appStore（模块化内部组织）
- 其他 Tabs: placeholder/"即将推出"
- Day 3+ 再扩展

## Architecture Decisions

| 决策项 | 选择 | 理由 |
|--------|------|------|
| WebSocket | 原生 ws + 自建协议 | 轻量，类型安全，满足需求 |
| 类型共享 | TypeScript 项目引用 | 编译时检查，无运行时开销 |
| Agent SDK 桥接 | 混合模式 | 内容流实时+元数据事件分离 |
| 存储 | Prisma + SQLite | ORM 抽象，后续迁移容易 |
| 状态管理 | Zustand 单 Store | 简化初期，后期再拆分 |

## Test Coverage Plan

| 层级 | 框架 | 覆盖目标 |
|------|------|----------|
| Unit | Vitest | 协议类型, 工具函数 ≥80% |
| Component | Testing Library | 核心组件渲染 |
| E2E | Playwright | 关键用户流 |

## Deferred Items

1. CI/CD (GitHub Actions)
2. Docker 部署
3. PostgreSQL 迁移
4. IndexedDB 前端存储
5. 其余 4 个 Agent 面板 Tab
6. Store 拆分

## Risk Areas

1. **node-pty Windows 兼容** — 需 Day 1.5 前 Spike 验证
2. **消息流高频更新** — 需虚拟列表 (Day 3)
3. **WebSocket 重连** — 需自动重连逻辑 + 测试

## Completion Summary

- Architecture Review: 4 决策点，全部解决
- Code Quality: 约定定义，无阻塞
- Test Review: 策略制定，覆盖计划清晰
- Performance: 潜在问题识别，缓解策略制定

**Status:** CLEARED — Ready to implement

## Files to Create (Implementation Guide)

```
packages/
├── shared/
│   ├── src/
│   │   ├── types/
│   │   │   ├── ws.ts          # WebSocket 协议类型
│   │   │   ├── agent.ts       # Agent SDK 类型
│   │   │   └── result.ts      # Result<T,E> 类型
│   │   └── index.ts
│   └── tsconfig.json
├── web/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Layout.tsx     # 三栏布局
│   │   │   ├── ChatArea.tsx   # 中间对话区
│   │   │   ├── AgentTree.tsx  # 执行树 Tab
│   │   │   └── FileTree.tsx   # 左侧文件树
│   │   ├── stores/
│   │   │   └── appStore.ts    # Zustand store
│   │   └── lib/
│   │       └── ws.ts          # WebSocket 客户端
│   └── vite.config.ts
└── server/
    └── src/
        ├── index.ts           # Express + WS 启动
        ├── routes/
        ├── services/
        │   └── agent.ts       # Agent SDK 封装
        └── ws/
            └── handler.ts     # WebSocket 消息处理
```
