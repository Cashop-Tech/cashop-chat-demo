# 发送消息后列表滚动闪烁修复设计

## 问题描述

发送消息后，列表向上滚动时会"闪一下"。闪烁发生在两个时刻：
- **时刻 A**：用户按发送后，自己的消息出现时列表跳动
- **时刻 B**：AI 回复流式结束后，最终消息替换流式气泡时闪烁

## 根因分析

闪烁是多个动画/布局更新在同一帧碰撞的复合效果：

| 原因 | 机制 | 严重程度 |
|------|------|----------|
| scrollToOffset(animated:true) + maintainVisibleContentPosition | 两者同时调整滚动位置，互相打架 | 高 |
| ChatMessageItem 入场动画 | 新消息 250ms fade+slide 和滚动动画重叠 | 高 |
| store 多次 setState | 发消息触发 5 次状态更新，连续 re-render | 中 |
| streaming header → 正式消息切换 | 删旧消息+插新消息，数组长度变化触发布局跳动 | 中 |

## 方案设计

### 核心思路：流式消息原地更新 + 动画时序隔离

从数据结构层面消除闪烁根因，不增减数组元素，同时错开 scroll 和入场动画的执行时序。

---

### Part 1：Store 重构 — 流式消息原地更新

**新的 sendMessage 流程**：

1. 插入 `userMessage`（status: 'sending'）和 `assistantPlaceholder`（status: 'streaming', content: []）**一次性 set**
2. `onTextDelta` → 32ms buffer flush，用 `messages.map()` 更新 placeholder 的 content
3. `onContentBlock` → 用 `messages.map()` 往 placeholder.content push 新 block
4. `onDone` → `messages.map()` 把 status 改为 undefined，数组长度不变

**内部变量**：`_streamingMsgId: string | null` 追踪当前流式消息 ID

**去掉的 store 字段**：
- `streamingText` — 文本直接在消息 content 里
- `streamingContents` — 同上
- `streamingFinishing` — 不再需要交叉淡入淡出

**保留的 store 字段**：
- `isStreaming` — 控制输入框禁用、停止按钮等
- `_cancelStream` — 取消流式

**cancelStream 改造**：找到 `_streamingMsgId` 的消息，content 为空则移除，否则保留并改 status 为 undefined

**sendImage 同步改造**：同样模式，插入 placeholder → 原地更新 → 改 status

---

### Part 2：ChatMessageItem 改造

**流式消息识别**：不再通过 props，改为 `message.status === 'streaming'`

**文本渲染**：
- 普通消息：`<Text>`（不变）
- 流式消息（`status === 'streaming'`）：`<StreamingText>`（带光标动画）

**入场动画延迟**（解决时刻 A）：

```tsx
useEffect(() => {
  if (!isRecent) return
  const raf = requestAnimationFrame(() => {
    opacity.value = withTiming(1, ...)
    translateX.value = withTiming(0, ...)
  })
  return () => cancelAnimationFrame(raf)
}, [])
```

用 `requestAnimationFrame` 等一帧让 scroll 瞬移完成，再启动动画。

**去掉的 props**：`isStreaming`、`streamingText`、`streamingContents`

**FeedbackButtons 条件**：`!isUser && message.status !== 'streaming' && message.role === 'assistant'`

---

### Part 3：ChatListHeader 简化

去掉所有 streaming 渲染逻辑，只保留：
- `QuickReplies` 展示
- `TypingIndicator`：`isStreaming && 占位消息 content 为空` 时显示（思考中）
- `showWelcomeTyping` 的 TypingIndicator

一旦第一个 delta 到达，TypingIndicator 消失，消息本身的 `<StreamingText>` 接管。

---

### Part 4：ChatPanel 清理

**删除**：
- `streamingText` 订阅
- `streamingContents` 订阅
- `streamingMsgRef`
- `throttledScroll` + useEffect（流式不改数组长度，不需要反复 scroll）
- `listHeader` 的 `streamingMsgRef` prop

**修改**：
- auto-scroll 的 `scrollToOffset` 改为 `animated: false`（瞬移）

---

### Part 5：types/chat.ts

`status` 类型增加 `'streaming'`：

```ts
status?: 'sending' | 'sent' | 'failed' | 'streaming'
```

## 影响范围

| 模块 | 改动程度 |
|------|---------|
| chat-store.ts | 大 — sendMessage/sendImage/cancelStream 重构 |
| ChatListHeader.tsx | 大 — 去掉 streaming 展示 |
| ChatMessageItem.tsx | 中 — 去掉 streaming props，加 status 判断 |
| ChatPanel.tsx | 中 — 清理订阅和 scroll 逻辑 |
| types/chat.ts | 小 — 加 streaming status |

不影响外部消费者（路由、持久化、其他页面），改动集中在 chat 模块内部。
