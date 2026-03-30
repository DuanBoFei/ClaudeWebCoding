# CEO Review — ClaudeWebCoding Full Architecture Scaffold
Date: 2026-03-30
Branch: master
Mode: HOLD SCOPE

## Scores
| Dimension | Score | Summary |
|-----------|-------|---------|
| Problem Clarity | 8/10 | 问题陈述清晰，但“非技术用户不友好”和明确锁定的开发者目标用户略有张力。 |
| User Value | 7/10 | before/after 清楚，但没有验证目标用户是否真的渴望 Web 版而非原生桌面/IDE 插件。 |
| Scope Fit | 6/10 | 2 天内完成 6 大架构项过于激进，有为了完整而提前过度设计基础设施的风险。 |
| Hidden Assumptions | 5/10 | 三个最大假设（Agent SDK 成熟度、node-pty 跨平台兼容性、用户迁移意愿）均未验证。 |
| Success Definition | 7/10 | 检查项可测量，但只测工程完成度，缺少端到端用户价值的验证标准。 |
| Deferral Opportunities | 8/10 | 很多内容可以推迟：CI、Docker、PostgreSQL、部署脚本。核心路径其实很短。 |
| Risk Surface | 6/10 | Agent SDK 成熟度、终端桥接兼容性、2 天 DDL 导致的肤浅决策是三大风险点。 |
| Dependency Check | 5/10 | 重度依赖尚不成熟的 Agent SDK 和平台兼容性 notorious 的 node-pty（尤其 Windows）。 |
| Reversibility | 7/10 | 技术选型本身可逆，但 2 天沉没成本后发现核心功能阻塞会很难受。 |
| Opportunity Cost | 6/10 | 替代品（Claude Desktop、Cursor、继续 CLI）很强，差异化价值需要更快验证。 |

## Key Concerns

1. **Agent SDK 成熟度是最大未知数。** `@anthropic-ai/claude-agent-sdk` 是相对新的 SDK，文档和 API 覆盖度仍在演进。如果它不支持细粒度的 HIL 中断、Tool Call 注入或流控，整个项目的差异化卖点会大打折扣。这个风险在文档中被视为前提，但未被验证。

2. **"2 天架构"的时间盒可能导致虚假完成。** Scaffold-heavy 的陷阱是看起来像搭好了，但关键路径（前后端通过 WebSocket 的第一次真实聊天/终端交互）没有跑通。结果可能是第 3 天突然发现某个架构假设不成立，导致返工。

3. **node-pty 的跨平台兼容性被低估了。** 虽然文档把"浏览器里跑 vim"列为亮点，但 `node-pty` 在 Windows 下的行为与 Unix 差异很大，WebSocket 桥接还涉及编码、resize、shell 检测等问题。这些不是配置问题，是需要 PoC 验证的工程风险。

## Action List

### MUST resolve before building:
- [ ] **验证 Agent SDK 能力边界**：写一个小于 1 小时的 Spike 脚本，验证流式响应、Tool Call 事件监听、HIL（暂停并等待输入）是否都能通过 SDK 实现。
- [ ] **明确 2 天时限的性质**：是硬性截止还是指导原则？如果是硬性，建议第 1.5 天必须做一个"最小端到端验证"（哪怕 UI 很丑），确保第 3 天不是从零开始碰核心功能。
- [ ] **终端 PoC 验证**：在目标开发环境（特别是如果你用 Windows）下，验证 `node-pty` 通过 WebSocket 桥接到浏览器的可行性，确认编码和 resize 不卡壳。

### SHOULD address in this PR:
- [ ] **把成功标准加入用户价值维度**：在"架构就位"之外，加上一条"能在浏览器里看到第一条从后端 Agent SDK 发回来的流式消息"。
- [ ] **明确标记 deferrable 项**：在 Scaffold 清单中用 `(defer)` 标注 CI、Docker、部署脚本，把注意力集中在不可推迟的路由/状态/WS 协议上。
- [ ] **为 Open Questions 做决策**：至少对认证和存储问题给出"当前阶段默认方案"（如：认证跳过，存储用 SQLite），避免决策疲劳拖慢进度。

### CONSIDER for follow-up:
- [ ] 在第 3 天开始功能后，如果 Agent SDK 出现阻塞，准备一个 fallback 方案（如：直接调用 Anthropic Messages API 模拟部分能力）。
- [ ] 持续关注 Claude Agent SDK 的版本发布节奏，评估项目押注的长期合理性。
