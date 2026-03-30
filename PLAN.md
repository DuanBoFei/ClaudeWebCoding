# Plan: ClaudeWebCoding — Complete Implementation Review

**Branch:** master
**Created:** 2026-03-30
**Status:** IMPLEMENTATION REVIEW

## Problem Statement

Claude Code CLI is powerful but has limitations:
- Pure text output, Tool Calls and Sub-Agent calls are hard to visualize
- Session management relies on local files, no cross-device sync
- No Web flexibility (embedded images, rich text rendering)
- Terminal environment isn't friendly to non-technical users

Goal: Bring Claude Code capabilities to a modern Web UI while preserving core strengths (terminal integration, real-time streaming, permission confirmation).

## What Makes This Cool

1. **Full terminal integration** — Real PTY terminal (node-pty + xterm.js), run vim, top, any CLI tool in browser
2. **Sub-Agent tree visualization** — Real-time call tree when Claude invokes sub-agents, click to expand details
3. **Tool Call real-time stream** — File R/W, command execution, code search each have independent UI cards showing progress
4. **HIL permission confirmation** — Dangerous operations show elegant permission UI instead of terminal Y/n
5. **Full session management** — Create, switch, archive, search sessions

## Constraints

- Stack: React 19 + Vite + TypeScript frontend, Node.js + Express + ws backend
- Use official @anthropic-ai/claude-agent-sdk
- pnpm monorepo structure
- Target users: Developers already using Claude Code

## Premises

1. CLI users want a Web interface (not better CLI tools or VS Code plugin)
2. Building from scratch is correct (not forking OpenWebUI)
3. React + Express monorepo is the right technical choice

## Approach Selected

**Approach C: Scaffold-heavy** — Full architecture built upfront:
- Monorepo with shared types
- WebSocket protocol with type safety
- Zustand state management
- Prisma + SQLite persistence
- Three-column layout (file tree / chat / agent panel)

## Implementation Status

### Completed
- [x] Monorepo structure (pnpm workspace)
- [x] Type-safe WebSocket protocol
- [x] Express + WebSocket server
- [x] Prisma + SQLite persistence
- [x] React 19 + Vite + Tailwind CSS v3
- [x] Three-column layout (240px / flex / 320px)
- [x] Session management (create, switch, list)
- [x] Streaming messages (WebSocket real-time)
- [x] Agent execution tree visualization
- [x] Auto-reconnect, empty states
- [x] HIL permission modal with countdown timer
- [x] Tool Call detail cards (expandable)
- [x] Terminal integration (node-pty + xterm.js)
- [x] Mobile breakpoint handling (1280px min)

### Pending (Phase 2)
- [ ] Other Agent panel tabs — Agent management/background tasks/workflows/Teams
- [ ] Store splitting — Split into independent domain stores
- [ ] Message edit/delete — Right-click context menu
- [ ] File change awareness — Show modification hints
- [ ] MCP management — Model Context Protocol config
- [ ] Memory management — Long-term memory storage/retrieval

## Technical Architecture

### Frontend
```
packages/web/src/
  components/
    Layout.tsx         # Three-column shell
    ChatArea.tsx       # Messages + input
    MessageList.tsx    # Virtual scroll wrapper
    MessageBubble.tsx  # User/AI message UI
    ToolCallCard.tsx   # Expandable tool details
    FileTree.tsx       # Session list sidebar
    AgentPanel.tsx     # Right panel with tabs
    AgentTree.tsx      # Sub-agent visualization
    Terminal.tsx       # xterm.js PTY terminal
    HILModal.tsx       # Permission request modal
    ConnectionStatus.tsx # WS status indicator
  stores/
    appStore.ts        # Single Zustand store
```

### Backend
```
packages/server/src/
  services/
    agent.ts           # Claude Agent SDK wrapper
    session.ts         # Session CRUD
    pty.ts             # node-pty management
  ws/
    handler.ts         # WebSocket message routing
  index.ts             # Express + WS server
```

### Shared
```
packages/shared/src/types/
  ws.ts                # WebSocket protocol types
  session.ts           # Session/Message types
  hil.ts               # HIL request/response types
  result.ts            # Tool result types
```

## Success Criteria

- [x] Monorepo structure clear, pnpm working
- [x] Frontend routing, state management, UI framework ready
- [x] Backend Express + WebSocket server running
- [x] Frontend-backend communication verified
- [x] One-command dev start (`pnpm dev`)
- [ ] CI passes lint and build (deferred)

## Design System

**Void Console theme:**
- Background: #13111C (obsidian-900)
- Primary action: #d97757 (amber-glow)
- Brand/AI: #7c3aed (purple-glow)
- Text hierarchy: white → slate-200 → slate-300 → slate-400

**Layout:**
- Left: 240px file/session tree
- Middle: Flex chat area
- Right: 320px agent panel
- Min width: 1280px (desktop only)

## Next Steps

1. **Phase 2 features** (pending list above)
2. **Testing** — Add test coverage
3. **CI/CD** — GitHub Actions for lint/build
4. **Documentation** — API docs, deployment guide

---

## AUTONOMOUS DECISION LOG

| # | Phase | Decision | Classification | Principle | Rationale | Rejected |
|---|-------|----------|----------------|-----------|-----------|----------|
