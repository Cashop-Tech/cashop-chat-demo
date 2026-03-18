# Chat Phase 1 修复实施计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 修复 AI 购物聊天页面三专家 Review 发现的 P0/P1 问题，重点关注历史加载和键盘动效

**Architecture:** 自底向上修复——先修数据层（防重复分页），再修 Store 层（selector 优化 + race condition），最后修 UI 层（renderItem 性能 + 键盘动效）

**Tech Stack:** React Native, Zustand, expo-sqlite, react-native-reanimated, react-native-keyboard-controller

---

## Task 1: 历史消息分页游标修复（P0）

**问题:** `getMessagesBefore(beforeTimestamp)` 使用 `timestamp <` 作为游标。若两条消息有相同 timestamp（同一毫秒内的 user + AI 消息），会跳过其中一条或重复加载。

**Files:**
- Modify: `src/services/chat-storage.ts:58-67` (getMessagesBefore)
- Modify: `src/services/chat-storage.ts:90-96` (hasMoreBefore)
- Modify: `src/store/chat-store.ts:78-95` (loadMoreHistory)

**Step 1: 修改 `getMessagesBefore` 使用 (timestamp, id) 复合游标**

```typescript
// chat-storage.ts — getMessagesBefore
async getMessagesBefore(beforeTimestamp: number, beforeId: string, limit: number): Promise<ChatMessage[]> {
  const db = await this.getDb()
  const rows = await db.getAllAsync<{
    id: string; role: string; content: string; timestamp: number
  }>(
    `SELECT id, role, content, timestamp FROM messages
     WHERE timestamp < ? OR (timestamp = ? AND id < ?)
     ORDER BY timestamp DESC, id DESC LIMIT ?`,
    [beforeTimestamp, beforeTimestamp, beforeId, limit],
  )
  return rows.reverse().map(this.rowToMessage)
}
```

**Step 2: 修改 `hasMoreBefore` 同步签名**

```typescript
async hasMoreBefore(beforeTimestamp: number, beforeId: string): Promise<boolean> {
  const db = await this.getDb()
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM messages
     WHERE timestamp < ? OR (timestamp = ? AND id < ?)`,
    [beforeTimestamp, beforeTimestamp, beforeId],
  )
  return (row?.count ?? 0) > 0
}
```

**Step 3: 更新 `ChatStorage` 接口签名**

```typescript
export interface ChatStorage {
  getRecentMessages(limit: number): Promise<ChatMessage[]>
  getMessagesBefore(beforeTimestamp: number, beforeId: string, limit: number): Promise<ChatMessage[]>
  // ...
  hasMoreBefore(beforeTimestamp: number, beforeId: string): Promise<boolean>
  // ... rest unchanged
}
```

**Step 4: 更新 Store `loadMoreHistory` 和 `initMessages`**

```typescript
// chat-store.ts — initMessages
initMessages: async () => {
  try {
    const messages = await chatStorage.getRecentMessages(PAGE_SIZE)
    const hasMore = messages.length === PAGE_SIZE
      ? await chatStorage.hasMoreBefore(messages[0].timestamp, messages[0].id)
      : false
    set({ messages, hasMoreHistory: hasMore, isInitialized: true })
  } catch {
    set({ isInitialized: true })
  }
},

// chat-store.ts — loadMoreHistory
loadMoreHistory: async () => {
  const { isLoadingHistory, hasMoreHistory, messages } = get()
  if (isLoadingHistory || !hasMoreHistory || messages.length === 0) return

  set({ isLoadingHistory: true })

  try {
    const oldest = messages[0]
    const olderMessages = await chatStorage.getMessagesBefore(
      oldest.timestamp, oldest.id, PAGE_SIZE
    )

    set(s => ({
      messages: [...olderMessages, ...s.messages],
      hasMoreHistory: olderMessages.length === PAGE_SIZE,
    }))
  } finally {
    set({ isLoadingHistory: false })
  }
},
```

**Step 5: 验证**

运行应用，发送几条消息后重新打开聊天页，验证历史消息正确加载且无遗漏。

**Step 6: Commit**

```bash
git add src/services/chat-storage.ts src/store/chat-store.ts
git commit -m "fix: 历史消息分页使用 (timestamp, id) 复合游标防止重复/遗漏"
```

---

## Task 2: Store sendMessage race condition 修复（P1）

**问题:** `sendMessage` 中 `set({ messages: [...get().messages, userMessage] })` 使用 `get()` 读取 messages 而非函数式 `set(s => ...)`，在快速连发消息时可能丢失消息。

**Files:**
- Modify: `src/store/chat-store.ts:97-194` (sendMessage)
- Modify: `src/store/chat-store.ts:196-282` (sendImage)

**Step 1: `sendMessage` 使用函数式 set**

将 `set({ messages: [...get().messages, userMessage], ... })` 改为：

```typescript
set(s => ({
  messages: [...s.messages, userMessage],
  isStreaming: true,
  streamingText: '',
  streamingContents: [],
  quickReplies: [],
}))
```

**Step 2: `sendImage` 同样修复**

```typescript
set(s => ({
  messages: [...s.messages, userMessage],
  isStreaming: true,
  streamingText: '',
  streamingContents: [],
  quickReplies: [],
}))
```

**Step 3: `onDone` 回调同样修复**

`sendMessage` 中 `onDone` 回调里的 `set((s) => ({ messages: [...s.messages, assistantMessage] }))` 已经正确使用函数式，不需要改。但检查 `cancelStream` 中的同一模式也是正确的。

**Step 4: 验证**

快速连续发送 3 条消息，确认所有消息都出现在列表中。

**Step 5: Commit**

```bash
git add src/store/chat-store.ts
git commit -m "fix: sendMessage/sendImage 使用函数式 set 防止快速连发消息丢失"
```

---

## Task 3: Zustand selector 优化（P1）

**问题:** `ChatPanel` 中 `const { messages, isStreaming, streamingText, ... } = useChatStore()` 不使用 selector，导致 store 中任何字段变更（包括 ~32ms 一次的 `streamingText` 更新）都触发整个 ChatPanel 重渲染。

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx:94-116` (store 消费方式)

**Step 1: 将 store 消费拆分为多个 selector**

```typescript
// 消息列表 — 仅在 messages 数组引用变化时重渲染
const messages = useChatStore(s => s.messages)
const isInitialized = useChatStore(s => s.isInitialized)
const isLoadingHistory = useChatStore(s => s.isLoadingHistory)
const hasMoreHistory = useChatStore(s => s.hasMoreHistory)

// 流式状态 — 高频更新，仅影响 ListHeaderComponent
const isStreaming = useChatStore(s => s.isStreaming)
const streamingText = useChatStore(s => s.streamingText)
const streamingContents = useChatStore(s => s.streamingContents)
const streamingFinishing = useChatStore(s => s.streamingFinishing)

// 交互状态
const quickReplies = useChatStore(s => s.quickReplies)
const context = useChatStore(s => s.context)

// Actions — 稳定引用，不触发重渲染
const initMessages = useChatStore(s => s.initMessages)
const loadMoreHistory = useChatStore(s => s.loadMoreHistory)
const sendMessage = useChatStore(s => s.sendMessage)
const sendImage = useChatStore(s => s.sendImage)
const cancelStream = useChatStore(s => s.cancelStream)
const handleQuickReply = useChatStore(s => s.handleQuickReply)
const confirmAction = useChatStore(s => s.confirmAction)
const cancelAction = useChatStore(s => s.cancelAction)
const retryMessage = useChatStore(s => s.retryMessage)
const submitFeedback = useChatStore(s => s.submitFeedback)
const clearContext = useChatStore(s => s.clearContext)
```

**Step 2: 验证**

添加 `console.log('ChatPanel render')` 临时日志，发送一条消息，流式期间观察 ChatPanel 渲染次数应明显减少（从每 32ms 一次降到仅在 messages/quickReplies 变更时渲染）。

> 注意：streamingText 仍会触发渲染，但这是 ListHeaderComponent 需要的。后续 Task 4 会将 ListHeader 提取为独立组件进一步隔离。

**Step 3: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "perf: ChatPanel 使用 Zustand selector 减少不必要的重渲染"
```

---

## Task 4: ListHeaderComponent 提取为独立组件（P1）

**问题:** `ListHeaderComponent` 内联 JSX 每次 ChatPanel 渲染都产生新引用，导致 FlatList 认为 header 变了而触发额外渲染。

**Files:**
- Create: `src/components/chat/ChatListHeader.tsx`
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 创建 `ChatListHeader` 组件**

```typescript
// src/components/chat/ChatListHeader.tsx
import React from 'react'
import { View } from 'react-native'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import type { ChatMessage } from '@/types/chat'

type Props = {
  showWelcomeTyping: boolean
  onProductPress: (productId: string) => void
  onQuickReply: (reply: any) => void
  streamingMsgRef: React.MutableRefObject<ChatMessage>
}

export const ChatListHeader = React.memo(function ChatListHeader({
  showWelcomeTyping,
  onProductPress,
  onQuickReply,
  streamingMsgRef,
}: Props) {
  const isStreaming = useChatStore(s => s.isStreaming)
  const streamingText = useChatStore(s => s.streamingText)
  const streamingContents = useChatStore(s => s.streamingContents)
  const streamingFinishing = useChatStore(s => s.streamingFinishing)
  const quickReplies = useChatStore(s => s.quickReplies)
  const confirmAction = useChatStore(s => s.confirmAction)
  const cancelAction = useChatStore(s => s.cancelAction)

  return (
    <>
      {quickReplies.length > 0 && (
        <QuickReplies replies={quickReplies} onPress={onQuickReply} />
      )}
      {(isStreaming || streamingFinishing) && (streamingText || streamingContents.length > 0) && (
        <View style={{ opacity: streamingFinishing ? 0 : 1 }}>
          <ChatMessageItem
            message={streamingMsgRef.current}
            isStreaming
            streamingText={streamingText}
            streamingContents={streamingContents}
            onProductPress={onProductPress}
            onActionConfirm={confirmAction}
            onActionCancel={cancelAction}
          />
        </View>
      )}
      {isStreaming && !streamingFinishing && !streamingText && streamingContents.length === 0 && (
        <TypingIndicator />
      )}
      {showWelcomeTyping && <TypingIndicator />}
    </>
  )
})
```

**Step 2: ChatPanel 中使用 ChatListHeader**

```tsx
// 在 ChatPanel 中用 useMemo 包装，避免每次渲染新引用
const listHeader = useMemo(() => (
  <ChatListHeader
    showWelcomeTyping={showWelcomeTyping}
    onProductPress={handleProductPress}
    onQuickReply={handleQuickReply}
    streamingMsgRef={streamingMsgRef}
  />
), [showWelcomeTyping, handleProductPress, handleQuickReply])

// FlatList 中:
ListHeaderComponent={listHeader}
```

**Step 3: 从 ChatPanel 中移除不再需要的 streaming selector**

Task 3 中添加的 `isStreaming`, `streamingText`, `streamingContents`, `streamingFinishing` selector 从 ChatPanel 中移除（它们现在只在 ChatListHeader 中使用）。

但注意 `isStreaming` 在 ChatPanel 中还有其他用途（auto-scroll、cancel button、disabled 状态），所以 `isStreaming` 保留。`streamingText` 和 `streamingContents` 用于 auto-scroll throttle，需要检查是否可以重构。

保留 `isStreaming`，移除 `streamingFinishing`。`streamingText` 和 `streamingContents` 留给 Task 后续优化。

**Step 4: 验证**

发送消息，确认流式文本、typing indicator、quick replies 正常显示。

**Step 5: Commit**

```bash
git add src/components/chat/ChatListHeader.tsx src/components/chat/ChatPanel.tsx
git commit -m "perf: 提取 ChatListHeader 组件隔离流式状态的高频渲染"
```

---

## Task 5: renderItem 优化 — 移除 `invertedMessages` 闭包依赖（P0）

**问题:** `renderItem` 的 `useCallback` 依赖 `invertedMessages`（每次 messages 变化都会产生新数组引用），导致 renderItem 每次都是新函数 → FlatList 全量重渲染所有可见 item。

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx` (renderItem + FlatList data)

**Step 1: 将 dateSeparator 和 showTimestamp 的计算移入 renderItem 内通过 data[index+1] 获取**

renderItem 接收的 `index` 可以直接用 `data` 数组引用来获取前后消息。FlatList 的 `data` prop 就是 `invertedMessages`，所以可以通过闭包访问。

但问题在于 `invertedMessages` 每次 messages 变更都是新引用。解决方案：使用 `useRef` 存最新的 invertedMessages，renderItem 读 ref 而非闭包。

```typescript
const invertedRef = useRef<ChatMessage[]>([])
const invertedMessages = useMemo(() => {
  const inv = [...messages].reverse()
  invertedRef.current = inv
  return inv
}, [messages])

const renderItem = useCallback(({ item, index }: { item: ChatMessage; index: number }) => {
  const data = invertedRef.current
  const next = data[index + 1]
  const showTimestamp = !next
    || next.role !== item.role
    || Math.abs(item.timestamp - next.timestamp) > 60000

  const dateSeparator = (() => {
    if (!next) return getDateLabel(item.timestamp)
    const itemDay = new Date(item.timestamp).toDateString()
    const nextDay = new Date(next.timestamp).toDateString()
    if (itemDay !== nextDay) return getDateLabel(item.timestamp)
    return undefined
  })()

  return (
    <>
      <ChatMessageItem
        message={item}
        showTimestamp={showTimestamp}
        onProductPress={handleProductPress}
        onActionConfirm={confirmAction}
        onActionCancel={cancelAction}
        onRetry={retryMessage}
        onFeedback={submitFeedback}
      />
      {dateSeparator && <DateSeparator label={dateSeparator} />}
    </>
  )
}, [handleProductPress, confirmAction, cancelAction, retryMessage, submitFeedback])
```

这样 `renderItem` 的依赖只有稳定的 action 函数，不再依赖 `invertedMessages`。

**Step 2: 验证**

发送多条消息，确认日期分隔线和时间戳仍然正确显示。

**Step 3: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "perf: renderItem 通过 ref 读取 invertedMessages 避免 FlatList 全量重渲染"
```

---

## Task 6: ProductCard 按钮事件绑定（P0）

**问题:** `ProductCard.tsx` 底部的"加入购物车"和"查看详情"按钮没有绑定 `onPress` 事件。

**Files:**
- Modify: `src/components/cards/ProductCard.tsx:64-71`

**Step 1: 添加 `onAddToCart` prop 并绑定按钮事件**

```typescript
type Props = {
  product: ProductCardData
  onPress?: (productId: string) => void
  onAddToCart?: (productId: string) => void
  compact?: boolean
}

export function ProductCard({ product, onPress, onAddToCart, compact = false }: Props) {
```

**Step 2: 按钮绑定事件**

```tsx
<View className="flex-row gap-x-2 mt-2">
  <Pressable
    onPress={() => onAddToCart?.(product.productId)}
    className="flex-1 bg-chat-user rounded-lg py-2 items-center"
  >
    <Text className="text-white text-xs font-medium">{t('product.addToCart')}</Text>
  </Pressable>
  <Pressable
    onPress={() => onPress?.(product.productId)}
    className="flex-1 border border-chat-border rounded-lg py-2 items-center"
  >
    <Text className="text-gray-700 text-xs font-medium">{t('product.viewDetail')}</Text>
  </Pressable>
</View>
```

**Step 3: 验证**

在聊天中触发商品卡片展示，点击两个按钮确认事件触发。

**Step 4: Commit**

```bash
git add src/components/cards/ProductCard.tsx
git commit -m "fix: ProductCard 按钮绑定 onPress/onAddToCart 事件"
```

---

## Task 7: ChatInput disabled 状态修复（P0）

**问题:** `ChatInput` 接收 `disabled` prop 但只用于控制发送按钮的 `pointerEvents`。TextInput 在 streaming 期间仍可编辑，与用户预期不符。

**Files:**
- Modify: `src/components/chat/ChatInput.tsx:235-248` (TextInput editable prop)

**Step 1: TextInput 的 editable 绑定 disabled**

```tsx
<TextInput
  ref={inputRef}
  className="text-[15px] leading-5 text-gray-900 py-2.5"
  placeholder={contextHint || t('chat.inputPlaceholder')}
  placeholderTextColor="#BCBCBC"
  value={text}
  onChangeText={setText}
  onFocus={onInputFocus}
  onContentSizeChange={handleContentSizeChange}
  multiline
  maxLength={500}
  editable={!disabled}
  submitBehavior="newline"
/>
```

**Step 2: 验证**

在 AI 流式响应期间尝试输入文字，应该不可编辑。响应完成后恢复可编辑。

**Step 3: Commit**

```bash
git add src/components/chat/ChatInput.tsx
git commit -m "fix: ChatInput 在 streaming 期间禁用文本输入"
```

---

## Task 8: ChatPanel 清理未使用的 import（P1）

**问题:** 之前删除 MessageActionMenu 和 handleLongPress 后，`runOnJS`、`runOnUI` 等 import 可能已不再使用。

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx:1-20` (import section)

**Step 1: 检查并清理未使用的 import**

当前 import 中 `runOnJS` 仍在 `useKeyboardHandler` worklet 中使用，保留。`runOnUI` 已无使用，移除。`ChatContent`, `ProductContext`, `OrderContext` 检查是否仍在使用。

移除未使用的 import：
- `runOnUI` — 不再使用
- `type SharedValue` — 检查是否被 `kbAnimHeight` 类型注解使用（是的，在 line 22 的类型声明中）→ 保留

**Step 2: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "chore: 清理 ChatPanel 未使用的 import"
```

---

## Task 9: 键盘动效优化 — Plus→Keyboard 过渡平滑度（P1）

**问题:** 当从 Plus 面板切换到键盘时，`handlePlusPress` 中设置 `setShowPlusPanel(false)` + `focusInput()` 但没有动画过渡。Plus 面板瞬间消失，键盘从底部弹起，中间可能有一帧空白闪烁。

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx` (handlePlusPress Plus→Keyboard 分支)

**Step 1: Plus→Keyboard 时保持 plusHeight 直到键盘展开**

当前逻辑在 `handlePlusPress` 的 `Plus→Keyboard` 分支是：
```typescript
setShowPlusPanel(false)
chatInputRef.current?.focusInput()
```

这会立即隐藏 PlusPanel 内容，但 `plusHeight` 仍保持 → spacer 区域变成空白 `bg-chat-ai`。实际上 `onKeyboardShown` 会将 `plusHeight` 归零。

改进：先 `focusInput()`（触发键盘弹出），在 `onKeyboardShown` 中统一清理 PlusPanel 状态。当前 `onKeyboardShown` 已经有 `setShowPlusPanel(false)` 和 `plusHeight.value = withSpring(0, PLUS_SPRING)`。

所以只需要：**不要在 handlePlusPress 中提前 setShowPlusPanel(false)**，让 `onKeyboardShown` 处理：

```typescript
if (activePanel.current === 'plus') {
  // Plus → Keyboard: 不立即隐藏面板，让 onKeyboardShown 统一清理
  chatInputRef.current?.focusInput()
}
```

**Step 2: 验证**

从 Plus 面板切换到键盘，观察是否还有空白闪烁。Plus 面板内容应该一直显示到键盘完全弹出后才被替换。

**Step 3: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "fix: Plus→Keyboard 过渡时保持面板内容直到键盘展开完成"
```

---

## 执行顺序

建议按以下顺序执行，每个 Task 独立可提交：

1. **Task 1** — 历史分页游标（数据层，无 UI 影响）
2. **Task 2** — sendMessage race condition（Store 层）
3. **Task 7** — ChatInput disabled 状态（简单快速）
4. **Task 6** — ProductCard 按钮事件（简单快速）
5. **Task 8** — 清理 import（简单快速）
6. **Task 3** — Zustand selector 优化（性能，需测试）
7. **Task 5** — renderItem 优化（性能，需测试）
8. **Task 4** — ListHeaderComponent 提取（重构，需测试）
9. **Task 9** — 键盘动效优化（交互，需手动测试）
