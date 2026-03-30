# QA Checklist — ClaudeWebCoding

**Date:** 2026-03-30
**Target:** http://localhost:5173
**Version:** Post-design-review fixes

---

## Quick Smoke Test (2 minutes)

- [ ] Page loads without console errors
- [ ] Three-column layout visible (left sidebar, middle chat, right panel)
- [ ] No broken CSS (colors, fonts, spacing look correct)

---

## Session Management

### Create Session
- [ ] Click "+ New" button in left sidebar
- [ ] New session appears in list
- [ ] Session is automatically selected
- [ ] Middle panel shows empty state with "Start your first conversation"

### Switch Session
- [ ] Create 2+ sessions
- [ ] Click between them in left sidebar
- [ ] Active session is highlighted
- [ ] Chat area updates to show correct messages

### Session Persistence
- [ ] Refresh the page
- [ ] Sessions list reloads correctly
- [ ] Currently selected session is restored

---

## Chat Functionality

### Send Message
- [ ] Type message in input box
- [ ] Press Enter to send
- [ ] Message appears in chat area (user bubble, right side)
- [ ] Streaming indicator appears
- [ ] AI response streams in character by character
- [ ] Response completes and shows final text

### Empty State
- [ ] Create new session
- [ ] Verify empty state shows: emoji, "开始你的第一次对话", description text

### Input Validation
- [ ] Try sending empty message (should not send)
- [ ] Try Shift+Enter (should add newline, not send)
- [ ] Long messages wrap correctly
- [ ] Character counter updates

---

## Agent Panel (Right Sidebar)

### Tab Navigation
- [ ] Click "执行树" tab — Agent tree visible
- [ ] Click "终端" tab — Terminal appears
- [ ] Disabled tabs (Agent 管理, 后台任务, 工作流, Teams) show "(soon)" label

### Agent Tree
- [ ] Send a message that triggers tool calls
- [ ] Verify tree nodes appear in right panel
- [ ] Nodes show status (running/completed icons)

### Terminal
- [ ] Switch to Terminal tab
- [ ] Terminal renders with proper colors
- [ ] Can type commands
- [ ] Command output appears
- [ ] Resize browser — terminal adapts

---

## HIL Modal (Human-in-the-Loop)

**Note:** This requires backend support for HIL requests. Test if implemented.

- [ ] Trigger a permission request (e.g., file edit)
- [ ] Modal appears with title, description, details
- [ ] Risk level badge shows (color-coded)
- [ ] Countdown timer counts down
- [ ] "确认执行" button approves
- [ ] "拒绝" button rejects
- [ ] "拒绝" with reason input works
- [ ] Modal auto-rejects on timeout

---

## Tool Call Cards

- [ ] Send message that triggers tool use
- [ ] Tool Call card appears below AI message
- [ ] Shows tool name, status icon
- [ ] Click to expand — shows arguments
- [ ] Result appears after completion
- [ ] Duration shown

---

## WebSocket Connection

### Connection Status
- [ ] Connection indicator visible (bottom right)
- [ ] Shows green when connected

### Reconnection
- [ ] Stop backend server
- [ ] Red error banner appears at top
- [ ] Shows "Reconnecting..." status
- [ ] Restart backend
- [ ] Connection restores automatically

---

## Layout & Responsive

### Desktop (1280px+)
- [ ] Three columns visible
- [ ] Layout stable, no overflow

### Below 1280px
- [ ] Mobile warning appears
- [ ] "Desktop Only" message with 💻 emoji

### Window Resize
- [ ] Resize browser window
- [ ] Layout adapts smoothly

---

## Visual Design Check

### Colors
- [ ] Background is dark (#13111C)
- [ ] Accent color is amber (#d97757) on buttons
- [ ] AI avatar uses purple (#7c3aed)
- [ ] User avatar uses amber

### Typography
- [ ] Text is readable
- [ ] Code blocks use monospace font
- [ ] Chinese text renders correctly

### Scrollbars
- [ ] Custom styled scrollbars visible
- [ ] Scroll in message list works
- [ ] Scroll in session list works

---

## Console Errors

**Open DevTools (F12) → Console tab**

- [ ] No red errors on initial load
- [ ] No errors when sending messages
- [ ] No errors when switching sessions
- [ ] No errors when switching tabs

**Common issues to watch for:**
- WebSocket connection errors (expected if backend down)
- React hydration errors
- Missing key prop warnings
- Type errors

---

## Performance Check

- [ ] Initial load < 3 seconds
- [ ] Message send feels instant
- [ ] Streaming is smooth (not jerky)
- [ ] No UI freezing during long responses

---

## Results Summary

| Category | Status | Notes |
|----------|--------|-------|
| Session Management | ⬜ | |
| Chat | ⬜ | |
| Agent Panel | ⬜ | |
| Terminal | ⬜ | |
| HIL Modal | ⬜ | |
| Tool Calls | ⬜ | |
| WebSocket | ⬜ | |
| Layout | ⬜ | |
| Visual Design | ⬜ | |
| Console | ⬜ | |

**Overall Status:** ⬜ PASS / ⬜ FAIL / ⬜ PARTIAL

**Critical Issues Found:**
1.
2.
3.

**Recommendations:**

---

## How to Use This Checklist

1. Open http://localhost:5173 in your browser
2. Open DevTools (F12) → Console
3. Work through each section
4. Mark items as checked or note issues
5. Fill out Results Summary at the end

If you find issues, paste them here and I'll help fix them.
