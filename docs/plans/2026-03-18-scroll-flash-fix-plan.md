# 发送消息滚动闪烁修复 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 消除发送消息后列表滚动闪烁，通过流式消息原地更新 + 动画时序隔离实现。

**Architecture:** 将流式消息从独立 state（streamingText/streamingContents）重构为 messages 数组中的占位消息（status: 'streaming'），原地更新 content 不增减数组元素。同时将 scroll 改为瞬移，入场动画延迟一帧启动，确保同一时刻只有一个视觉变化。

**Tech Stack:** React Native, Zustand, Reanimated, FlatList (inverted)

---

### Task 1: types/chat.ts — 添加 streaming status

**Files:**
- Modify: `src/types/chat.ts:6`

**Step 1: 修改 status 类型**

```ts
// 第 6 行改为：
status?: 'sending' | 'sent' | 'failed' | 'streaming'
```

**Step 2: 验证 TypeScript 编译**

Run: `npx tsc --noEmit 2>&1 | head -20`
Expected: 无新增错误

**Step 3: Commit**

```bash
git add src/types/chat.ts
git commit -m "feat: add 'streaming' to ChatMessage status type"
```

---

### Task 2: chat-store.ts — 重构 sendMessage 流式原地更新

**Files:**
- Modify: `src/store/chat-store.ts`

**Step 1: 去掉废弃字段，添加 _streamingMsgId**

从 store type 和初始 state 中删除：
- `streamingText: string`
- `streamingContents: ChatContent[]`
- `streamingFinishing: boolean`

在文件顶部 `_msgSeq` 旁添加模块级变量：
```ts
let _streamingMsgId: string | null = null
```

**Step 2: 重构 sendMessage**

```ts
sendMessage: (text: string) => {
  if (get().isStreaming) {
    get().cancelStream()
  }

  const userMessage: ChatMessage = {
    id: nextId('user'),
    role: 'user',
    content: [{ type: 'text', text }],
    timestamp: Date.now(),
    status: 'sending',
  }

  const assistantId = nextId('assistant')
  _streamingMsgId = assistantId
  const assistantPlaceholder: ChatMessage = {
    id: assistantId,
    role: 'assistant',
    content: [],
    timestamp: Date.now(),
    status: 'streaming',
  }

  // 一次性插入用户消息 + AI 占位消息
  set(s => ({
    messages: [...s.messages, userMessage, assistantPlaceholder],
    isStreaming: true,
    quickReplies: [],
  }))

  persist(userMessage)

  let textBuffer = ''
  let flushTimer: ReturnType<typeof setTimeout> | null = null
  let userMsgMarkedSent = false

  const flushBuffer = () => {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
    if (!textBuffer) return
    const buffered = textBuffer
    textBuffer = ''
    set((s) => ({
      messages: s.messages.map(m => {
        if (m.id !== _streamingMsgId) return m
        const existingText = m.content.find(c => c.type === 'text')
        if (existingText && existingText.type === 'text') {
          return {
            ...m,
            content: m.content.map(c =>
              c.type === 'text' ? { ...c, text: c.text + buffered } : c
            ),
          }
        }
        return { ...m, content: [{ type: 'text' as const, text: buffered }, ...m.content] }
      }),
    }))
  }

  const cancel = simulateStream(text, {
    onTextDelta: (delta) => {
      if (!userMsgMarkedSent) {
        userMsgMarkedSent = true
        set((s) => ({
          messages: s.messages.map(m =>
            m.id === userMessage.id ? { ...m, status: 'sent' } : m
          ),
        }))
      }
      textBuffer += delta
      if (!flushTimer) {
        flushTimer = setTimeout(flushBuffer, 32)
      }
    },
    onContentBlock: (block) => {
      flushBuffer()
      set((s) => ({
        messages: s.messages.map(m =>
          m.id === _streamingMsgId
            ? { ...m, content: [...m.content, block] }
            : m
        ),
      }))
    },
    onQuickReplies: (replies) => {
      set({ quickReplies: replies })
    },
    onDone: (_messageId) => {
      flushBuffer()
      // 原地更新：改 status + id，不增减数组元素
      set((s) => ({
        messages: s.messages.map(m =>
          m.id === _streamingMsgId
            ? { ...m, id: _messageId, status: undefined, timestamp: Date.now() }
            : m
        ),
        isStreaming: false,
        _cancelStream: null,
      }))

      // 用最终消息持久化
      const finalMsg = get().messages.find(m => m.id === _messageId)
      if (finalMsg) persist(finalMsg)
      _streamingMsgId = null

      // Clear context after first message
      if (get().context) set({ context: null })
    },
  })

  set({ _cancelStream: () => { cancel(); flushBuffer() } })
},
```

**Step 3: 重构 sendImage**

同样模式：一次性插入 userMessage + assistantPlaceholder，原地更新 content，结束时改 status。

```ts
sendImage: (uri: string) => {
  if (get().isStreaming) return

  const userMessage: ChatMessage = {
    id: nextId('user'),
    role: 'user',
    content: [{ type: 'image', uri }],
    timestamp: Date.now(),
    status: 'sending',
  }

  const assistantId = nextId('assistant')
  _streamingMsgId = assistantId
  const assistantPlaceholder: ChatMessage = {
    id: assistantId,
    role: 'assistant',
    content: [],
    timestamp: Date.now(),
    status: 'streaming',
  }

  set(s => ({
    messages: [...s.messages, userMessage, assistantPlaceholder],
    isStreaming: true,
    quickReplies: [],
  }))

  persist(userMessage)

  const t = i18next.t.bind(i18next)
  const responseKeys = [
    'chat.imageResponses.sneakers',
    'chat.imageResponses.skincare',
    'chat.imageResponses.general',
    'chat.imageResponses.price',
  ]
  const responseText = t(responseKeys[Math.floor(Math.random() * responseKeys.length)])

  let index = 0
  let textBuffer = ''
  let flushTimer: ReturnType<typeof setTimeout> | null = null

  const flushBuffer = () => {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null }
    if (!textBuffer) return
    const buffered = textBuffer
    textBuffer = ''
    set((s) => ({
      messages: s.messages.map(m => {
        if (m.id !== _streamingMsgId) return m
        const existingText = m.content.find(c => c.type === 'text')
        if (existingText && existingText.type === 'text') {
          return {
            ...m,
            content: m.content.map(c =>
              c.type === 'text' ? { ...c, text: c.text + buffered } : c
            ),
          }
        }
        return { ...m, content: [{ type: 'text' as const, text: buffered }, ...m.content] }
      }),
    }))
  }

  const interval = setInterval(() => {
    if (index < responseText.length) {
      textBuffer += responseText[index]
      index++
      if (!flushTimer) {
        flushTimer = setTimeout(flushBuffer, 32)
      }
    } else {
      clearInterval(interval)
      flushBuffer()

      // Mark image message as sent
      set((s) => ({
        messages: s.messages.map(m =>
          m.id === userMessage.id ? { ...m, status: 'sent' as const } : m
        ),
      }))

      const finalId = nextId('assistant_final')
      set((s) => ({
        messages: s.messages.map(m =>
          m.id === _streamingMsgId
            ? { ...m, id: finalId, status: undefined, timestamp: Date.now() }
            : m
        ),
        isStreaming: false,
        _cancelStream: null,
        quickReplies: [
          { text: t('chat.imageReplies.findSame'), style: 'primary' as const },
          { text: t('chat.imageReplies.calcPrice'), style: 'secondary' as const },
          { text: t('chat.welcomeReplies.noThanks'), style: 'secondary' as const },
        ],
      }))

      const finalMsg = get().messages.find(m => m.id === finalId)
      if (finalMsg) persist(finalMsg)
      _streamingMsgId = null
    }
  }, 30)

  set({ _cancelStream: () => { clearInterval(interval); flushBuffer() } })
},
```

**Step 4: 重构 cancelStream**

```ts
cancelStream: () => {
  get()._cancelStream?.()

  if (_streamingMsgId) {
    const streamingMsg = get().messages.find(m => m.id === _streamingMsgId)
    if (streamingMsg && streamingMsg.content.length > 0) {
      // 有内容：保留消息，改 status
      const finalId = nextId('ai_cancelled')
      set((s) => ({
        messages: s.messages.map(m =>
          m.id === _streamingMsgId
            ? { ...m, id: finalId, status: undefined }
            : m
        ),
        isStreaming: false,
        _cancelStream: null,
      }))
      const finalMsg = get().messages.find(m => m.id === finalId)
      if (finalMsg) persist(finalMsg)
    } else {
      // 无内容：移除占位消息
      set((s) => ({
        messages: s.messages.filter(m => m.id !== _streamingMsgId),
        isStreaming: false,
        _cancelStream: null,
      }))
    }
    _streamingMsgId = null
  } else {
    set({ isStreaming: false, _cancelStream: null })
  }
},
```

**Step 5: 清理 store type 定义**

从 `ChatStore` type 中删除 `streamingText`、`streamingContents`、`streamingFinishing` 字段。

**Step 6: 验证 TypeScript 编译**

Run: `npx tsc --noEmit 2>&1 | head -30`
Expected: 会有 ChatPanel/ChatListHeader/ChatMessageItem 的引用错误（下一步修）

**Step 7: Commit**

```bash
git add src/store/chat-store.ts
git commit -m "refactor: streaming messages as in-place array updates instead of separate state"
```

---

### Task 3: ChatMessageItem — 流式渲染 + 延迟入场动画

**Files:**
- Modify: `src/components/chat/ChatMessageItem.tsx`

**Step 1: 去掉 streaming props，改用 status 判断**

从 Props type 中删除 `isStreaming`、`streamingText`、`streamingContents`。

组件内部添加：
```tsx
const isStreamingMsg = message.status === 'streaming'
```

**Step 2: 修改文本渲染逻辑**

将原来的普通文本渲染（第 102-135 行）改为根据 `isStreamingMsg` 条件选择 `<StreamingText>` 或 `<Text>`：

```tsx
{message.content.some(c => c.type === 'text') && (
  <View className={`rounded-2xl px-4 py-3 ${
    isUser ? 'bg-chat-user rounded-br-sm' : 'bg-chat-ai rounded-bl-sm'
  }`}
    style={isUser && message.status === 'failed' ? { opacity: 0.6 } : undefined}
  >
    {message.content
      .filter((c): c is Extract<ChatContent, { type: 'text' }> => c.type === 'text')
      .map((block, i) => {
        if (isStreamingMsg) {
          return <StreamingText key={i} text={block.text} isStreaming />
        }
        const needsCollapse = !isUser && block.text.length > TEXT_COLLAPSE_THRESHOLD
        const displayText = needsCollapse && !expanded
          ? block.text.slice(0, TEXT_COLLAPSE_THRESHOLD) + '...'
          : block.text
        return (
          <React.Fragment key={i}>
            <Text className={`text-sm leading-6 ${isUser ? 'text-white' : 'text-gray-900'}`}>
              {displayText}
            </Text>
            {needsCollapse && (
              <Pressable onPress={() => setExpanded(e => !e)} className="mt-1">
                <Text className="text-xs text-blue-500">
                  {expanded ? t('chat.collapseText') : t('chat.expandText')}
                </Text>
              </Pressable>
            )}
          </React.Fragment>
        )
      })}
  </View>
)}
```

**Step 3: 删除原来的 streaming 专用渲染区域**

删除第 150-179 行（isStreaming && streamingText 和 isStreaming && streamingContents 两个区域）。

**Step 4: FeedbackButtons 条件修改**

```tsx
{!isUser && !isStreamingMsg && message.role === 'assistant' && (
  <FeedbackButtons messageId={message.id} onFeedback={onFeedback} />
)}
```

**Step 5: 入场动画延迟一帧**

```tsx
useEffect(() => {
  if (!isRecent) return
  const raf = requestAnimationFrame(() => {
    opacity.value = withTiming(1, { duration: ENTER_DURATION, easing: ENTER_EASING })
    translateX.value = withTiming(0, { duration: ENTER_DURATION, easing: ENTER_EASING })
    translateY.value = withTiming(0, { duration: ENTER_DURATION, easing: ENTER_EASING })
  })
  return () => cancelAnimationFrame(raf)
}, [])
```

**Step 6: 验证 TypeScript 编译**

Run: `npx tsc --noEmit 2>&1 | head -20`

**Step 7: Commit**

```bash
git add src/components/chat/ChatMessageItem.tsx
git commit -m "refactor: ChatMessageItem reads streaming from message.status, delays entrance animation"
```

---

### Task 4: ChatListHeader — 简化

**Files:**
- Modify: `src/components/chat/ChatListHeader.tsx`

**Step 1: 重写组件**

```tsx
import React from 'react'
import { useChatStore } from '@/store/chat-store'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import type { QuickReply } from '@/types/chat'

type Props = {
  showWelcomeTyping: boolean
  onQuickReply: (reply: QuickReply) => void
}

export const ChatListHeader = React.memo(function ChatListHeader({
  showWelcomeTyping,
  onQuickReply,
}: Props) {
  const quickReplies = useChatStore(s => s.quickReplies)
  const showTyping = useChatStore(s => {
    if (!s.isStreaming) return false
    const msg = s.messages.find(m => m.status === 'streaming')
    return msg ? msg.content.length === 0 : false
  })

  return (
    <>
      {quickReplies.length > 0 && (
        <QuickReplies replies={quickReplies} onPress={onQuickReply} />
      )}
      {showTyping && <TypingIndicator />}
      {showWelcomeTyping && <TypingIndicator />}
    </>
  )
})
```

**Step 2: 验证 TypeScript 编译**

Run: `npx tsc --noEmit 2>&1 | head -20`

**Step 3: Commit**

```bash
git add src/components/chat/ChatListHeader.tsx
git commit -m "refactor: simplify ChatListHeader, remove streaming display logic"
```

---

### Task 5: ChatPanel — 清理订阅和 scroll 逻辑

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 删除废弃的 store 订阅和 ref**

删除以下行：
- `const streamingText = useChatStore(s => s.streamingText)` (第 101 行)
- `const streamingContents = useChatStore(s => s.streamingContents)` (第 102 行)
- `streamingMsgRef` 定义（第 125-127 行）

**Step 2: 删除 throttledScroll 及其 useEffect**

删除第 332-340 行：
```ts
// 删除 throttledScroll ref 和对应的 useEffect
const throttledScroll = useRef(...)
useEffect(() => { if (isStreaming) throttledScroll() }, [...])
```

**Step 3: 修改 auto-scroll 为 animated: false**

```ts
// 第 323 行
listRef.current?.scrollToOffset({ offset: 0, animated: false })
```

**Step 4: 简化 listHeader useMemo**

去掉 `streamingMsgRef` prop：
```tsx
const listHeader = useMemo(() => (
  <ChatListHeader
    showWelcomeTyping={showWelcomeTyping}
    onProductPress={handleProductPress}
    onQuickReply={handleQuickReply}
  />
), [showWelcomeTyping, handleProductPress, handleQuickReply])
```

注意：`onProductPress` 这个 prop 在新版 ChatListHeader 中已不需要，但先保留在 useMemo 依赖里无害，可以后续清理。实际传参去掉即可。

**Step 5: 验证 TypeScript 编译**

Run: `npx tsc --noEmit 2>&1 | head -20`
Expected: 无错误

**Step 6: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "refactor: remove streaming subscriptions, use instant scroll to eliminate flash"
```

---

### Task 6: 手动验证

**验证清单：**

1. **发送文字消息** — 用户消息出现时无闪烁，入场动画平滑
2. **AI 流式回复** — 文字逐步出现，带光标动画，结束后光标消失
3. **流式结束过渡** — 无闪烁，无内容跳动
4. **发送图片** — 同上两点
5. **取消流式（有内容）** — 已有文字保留为消息
6. **取消流式（无内容）** — 占位消息被移除
7. **快速连续发送** — 第一条流式被取消，第二条正常开始
8. **加载历史消息** — 向上滚动加载，列表位置不跳动
9. **TypingIndicator** — 发送后短暂显示思考状态，第一个 delta 到达后消失
10. **FeedbackButtons** — 流式中不显示，结束后显示

**Step: Commit 最终确认**

```bash
git add -A
git commit -m "fix: eliminate scroll flash when sending messages via in-place streaming updates"
```
