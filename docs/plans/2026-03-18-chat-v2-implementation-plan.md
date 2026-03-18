# 聊天页面交互增强 V2 实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 补齐聊天页面 15 项交互缺陷、缺失功能和视觉细节。

**Architecture:** 基于现有 Zustand + expo-sqlite + Reanimated 体系，最小改动原则。所有新组件放在 `src/components/chat/`，类型扩展在 `src/types/chat.ts`，存储扩展在 `src/services/chat-storage.ts`。

**Tech Stack:** React Native, Expo SDK 55, Zustand, expo-sqlite, react-native-reanimated, Ionicons, react-i18next

**注意：** 本项目无测试框架，使用 `npx tsc --noEmit` 做类型检查验证。

---

### Task 1: 发送按钮防重复点击 (P0-A1)

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx:421` — `disabled` prop 改为动态
- Modify: `src/components/chat/ChatInput.tsx:98-103` — 加防抖锁

**Step 1: ChatPanel 传 disabled={isStreaming}**

在 `src/components/chat/ChatPanel.tsx` 第 421 行，将 `disabled={false}` 改为 `disabled={isStreaming}`：

```tsx
<ChatInput
  ref={chatInputRef}
  onSend={sendMessage}
  onPlusPress={handlePlusPress}
  onCameraPress={handlePlusPress}
  onInputFocus={handleInputFocus}
  disabled={isStreaming}
  onVoiceResult={(text) => sendMessage(text)}
  onRecordingStateChange={(r, c) => { setIsRecording(r); setIsCancelling(c) }}
/>
```

**Step 2: ChatInput 加防抖锁**

在 `src/components/chat/ChatInput.tsx` 中，加一个 ref 防抖锁：

```tsx
const sendLock = useRef(false)

const handleSend = useCallback(() => {
  const trimmed = text.trim()
  if (!trimmed || sendLock.current) return
  sendLock.current = true
  onSend(trimmed)
  setText('')
  setTimeout(() => { sendLock.current = false }, 300)
}, [text, onSend])
```

**Step 3: disabled 时降低发送按钮透明度**

在发送按钮的 `Animated.View` 上，`pointerEvents` 条件增加 `!disabled`：

```tsx
<Animated.View style={sendBtnStyle} pointerEvents={hasText && !voiceMode && !disabled ? 'auto' : 'none'}>
```

**Step 4: 验证**

Run: `npx tsc --noEmit`
Expected: 无错误

**Step 5: Commit**

```bash
git add src/components/chat/ChatPanel.tsx src/components/chat/ChatInput.tsx
git commit -m "fix: 发送按钮防重复点击 + 流式期间禁用输入"
```

---

### Task 2: 欢迎消息快速展示 (P0-A2)

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx:244-267` — 修改欢迎逻辑

**Step 1: 加 showWelcomeTyping 状态**

在 ChatPanel 组件内加：

```tsx
const [showWelcomeTyping, setShowWelcomeTyping] = useState(false)
```

**Step 2: 修改欢迎消息 useEffect**

将现有 1500ms 延迟改为两阶段：

```tsx
useEffect(() => {
  if (!isInitialized) return
  if (messages.length === 0 && !hasTriggeredWelcome.current) {
    hasTriggeredWelcome.current = true
    setShowWelcomeTyping(true)
    const timer = setTimeout(() => {
      setShowWelcomeTyping(false)
      const welcomeMsg: ChatMessage = {
        id: 'welcome_ai',
        role: 'assistant',
        content: [{ type: 'text', text: t('chat.welcomePersonalized') }],
        timestamp: Date.now(),
      }
      useChatStore.setState((s) => ({ messages: [...s.messages, welcomeMsg] }))
      useChatStore.setState({
        quickReplies: [
          { text: t('chat.welcomeReplies.compare'), style: 'primary' as const },
          { text: t('chat.welcomeReplies.newArrivals'), style: 'secondary' as const },
          { text: t('chat.welcomeReplies.noThanks'), style: 'secondary' as const },
        ],
      })
    }, 500)
    return () => clearTimeout(timer)
  }
}, [isInitialized, messages.length, t])
```

**Step 3: 在 ListHeaderComponent 中渲染欢迎 typing**

在 `ListHeaderComponent` 的 `<>` 内，TypingIndicator 条件之后加：

```tsx
{showWelcomeTyping && <TypingIndicator />}
```

**Step 4: 验证**

Run: `npx tsc --noEmit`

**Step 5: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "fix: 欢迎消息缩短为500ms延迟并增加打字动画过渡"
```

---

### Task 3: 移除无功能历史按钮 (P0-A5)

**Files:**
- Modify: `app/chat.tsx:22-24`

**Step 1: 替换历史按钮为空白占位**

将第 22-24 行：

```tsx
<Pressable className="w-8 h-8 items-center justify-center">
  <Ionicons name="time-outline" size={22} color="#374151" />
</Pressable>
```

替换为：

```tsx
<View className="w-8 h-8" />
```

**Step 2: 清理未使用的 import**

如果 `Ionicons` 只在这里用，检查是否还有其他引用。实际 header 的 `chevron-back` 也用了 Ionicons，所以保留 import。

**Step 3: 验证**

Run: `npx tsc --noEmit`

**Step 4: Commit**

```bash
git add app/chat.tsx
git commit -m "fix: 移除聊天页无功能的历史记录按钮"
```

---

### Task 4: ChatMessage 类型增加 status 字段 (P0-B7 前置)

**Files:**
- Modify: `src/types/chat.ts:1-6`

**Step 1: 给 ChatMessage 加 status 字段**

```tsx
export type ChatMessage = {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: ChatContent[]
  timestamp: number
  status?: 'sending' | 'sent' | 'failed'
}
```

**Step 2: 验证**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/types/chat.ts
git commit -m "feat: ChatMessage 类型增加 status 字段支持发送状态"
```

---

### Task 5: 消息发送失败重试 (P0-B7)

**Files:**
- Modify: `src/store/chat-store.ts` — sendMessage 加状态变更 + retryMessage action
- Modify: `src/components/chat/ChatMessageItem.tsx` — 渲染失败状态
- Modify: `src/components/chat/ChatPanel.tsx` — 传递 onRetry

**Step 1: chat-store 中 sendMessage 加 status 变更**

在 `sendMessage` 中，用户消息创建时加 `status: 'sending'`：

```tsx
const userMessage: ChatMessage = {
  id: nextId('user'),
  role: 'user',
  content: [{ type: 'text', text }],
  timestamp: Date.now(),
  status: 'sending',
}
```

在 `simulateStream` 的 callbacks 开头（`onTextDelta` 第一次调用前），将用户消息标记为 `sent`。最简单的方式是在 `onDone` 前加一个标记：

在 `const cancel = simulateStream(text, {` 之后的 `onTextDelta` 中，第一次 delta 到达时更新用户消息状态：

```tsx
let userMsgMarkedSent = false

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
```

如果流式回调出错，需要把用户消息标为 `failed`。在 `simulateStream` 外包一个 try-catch 是不够的（因为是异步回调）。但当前 mock 不会出错。为了演示 failed 状态，在 `onDone` 中如果没收到 `userMsgMarkedSent`，标记为 `sent`。

**Step 2: chat-store 加 retryMessage action**

在 ChatStore type 中加：

```tsx
retryMessage: (messageId: string) => void
```

实现：

```tsx
retryMessage: (messageId: string) => {
  const { messages } = get()
  const failedMsg = messages.find(m => m.id === messageId)
  if (!failedMsg || failedMsg.status !== 'failed') return

  // 提取文本
  const text = failedMsg.content.find(c => c.type === 'text')
  if (!text || text.type !== 'text') return

  // 移除失败消息
  set((s) => ({
    messages: s.messages.filter(m => m.id !== messageId),
  }))

  // 重新发送
  get().sendMessage(text.text)
},
```

**Step 3: ChatMessageItem 渲染失败状态**

在 `ChatMessageItem` 中，Props 新增 `onRetry?: (messageId: string) => void`。

在用户消息气泡后面（`isUser && message.status === 'failed'` 时），渲染红色感叹号：

```tsx
{isUser && message.status === 'failed' && (
  <Pressable
    onPress={() => onRetry?.(message.id)}
    className="ml-2 self-center"
  >
    <Ionicons name="alert-circle" size={20} color="#EF4444" />
  </Pressable>
)}
```

需要调整用户消息的 flex 布局：把气泡和感叹号包在一个 `flex-row items-center` 中。

**Step 4: ChatPanel 传递 onRetry**

在 `ChatPanel` 的 `renderItem` 中加 `onRetry`：

```tsx
const handleRetry = useCallback((messageId: string) => {
  useChatStore.getState().retryMessage(messageId)
}, [])

const renderItem = useCallback(({ item }: { item: ChatMessage }) => (
  <ChatMessageItem
    message={item}
    onProductPress={handleProductPress}
    onActionConfirm={confirmAction}
    onActionCancel={cancelAction}
    onRetry={handleRetry}
  />
), [handleProductPress, confirmAction, cancelAction, handleRetry])
```

**Step 5: 验证**

Run: `npx tsc --noEmit`

**Step 6: Commit**

```bash
git add src/store/chat-store.ts src/components/chat/ChatMessageItem.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: 消息发送状态追踪与失败重试机制"
```

---

### Task 6: 图片发送状态反馈 (P1-A3)

**Files:**
- Modify: `src/store/chat-store.ts` — sendImage 加 status 变更
- Modify: `src/components/chat/ImageBubble.tsx` — 渲染 sending 状态

**Step 1: sendImage 加 status**

在 `sendImage` 中，用户消息加 `status: 'sending'`，流式完成后标为 `sent`：

```tsx
const userMessage: ChatMessage = {
  id: nextId('user'),
  role: 'user',
  content: [{ type: 'image', uri }],
  timestamp: Date.now(),
  status: 'sending',
}
```

在 `setInterval` 回调的 `else` 分支（流式完成时），加：

```tsx
// 标记用户图片消息为 sent
set((s) => ({
  messages: s.messages.map(m =>
    m.id === userMessage.id ? { ...m, status: 'sent' } : m
  ),
}))
```

**Step 2: ImageBubble 增加 status prop**

```tsx
type Props = {
  uri: string
  status?: 'sending' | 'sent' | 'failed'
  onRetry?: () => void
}

export function ImageBubble({ uri, status, onRetry }: Props) {
  const [preview, setPreview] = useState(false)

  return (
    <>
      <Pressable onPress={() => status !== 'sending' && setPreview(true)} className="mt-1">
        <View>
          <Image
            source={{ uri }}
            className="w-[180px] h-[180px] rounded-xl bg-gray-100"
            resizeMode="cover"
          />
          {status === 'sending' && (
            <View className="absolute inset-0 bg-black/20 rounded-xl items-center justify-center">
              <ActivityIndicator size="small" color="#FFFFFF" />
            </View>
          )}
          {status === 'failed' && (
            <Pressable
              onPress={onRetry}
              className="absolute inset-0 bg-black/30 rounded-xl items-center justify-center"
            >
              <Ionicons name="alert-circle" size={28} color="#EF4444" />
            </Pressable>
          )}
        </View>
      </Pressable>
      <Modal visible={preview} transparent animationType="fade">
        <Pressable
          onPress={() => setPreview(false)}
          className="flex-1 bg-black/90 items-center justify-center"
        >
          <Image
            source={{ uri }}
            className="w-full aspect-square"
            resizeMode="contain"
          />
        </Pressable>
      </Modal>
    </>
  )
}
```

需要 import `ActivityIndicator` from `react-native` 和 `Ionicons`。

**Step 3: ChatMessageItem 传 status 给 ImageBubble**

```tsx
{message.content
  .filter((c): c is Extract<ChatContent, { type: 'image' }> => c.type === 'image')
  .map((block, i) => (
    <ImageBubble
      key={`img-${i}`}
      uri={block.uri}
      status={message.status}
      onRetry={() => onRetry?.(message.id)}
    />
  ))}
```

**Step 4: 验证**

Run: `npx tsc --noEmit`

**Step 5: Commit**

```bash
git add src/store/chat-store.ts src/components/chat/ImageBubble.tsx src/components/chat/ChatMessageItem.tsx
git commit -m "feat: 图片发送状态反馈 (sending覆盖层 + failed重试)"
```

---

### Task 7: Feedback 数据持久化 (P1-A4)

**Files:**
- Modify: `src/services/chat-storage.ts` — 新增 feedback 表 + saveFeedback
- Modify: `src/store/chat-store.ts` — 新增 submitFeedback action
- Modify: `src/components/chat/ChatPanel.tsx` — 传递 onFeedback
- Modify: `src/components/chat/ChatMessageItem.tsx` — 透传 onFeedback

**Step 1: chat-storage 加 feedback 表**

在 `getDb()` 的 `execAsync` 中追加：

```sql
CREATE TABLE IF NOT EXISTS feedback (
  messageId TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  reason TEXT,
  timestamp INTEGER NOT NULL
);
```

在 `ChatStorage` 接口新增：

```tsx
saveFeedback(messageId: string, type: 'positive' | 'negative', reason?: string): Promise<void>
```

实现：

```tsx
async saveFeedback(messageId: string, type: 'positive' | 'negative', reason?: string): Promise<void> {
  const db = await this.getDb()
  await db.runAsync(
    'INSERT OR REPLACE INTO feedback (messageId, type, reason, timestamp) VALUES (?, ?, ?, ?)',
    [messageId, type, reason ?? null, Date.now()],
  )
}
```

**Step 2: chat-store 加 submitFeedback**

ChatStore type 新增：

```tsx
submitFeedback: (messageId: string, type: 'positive' | 'negative', reason?: string) => void
```

实现：

```tsx
submitFeedback: (messageId, type, reason) => {
  chatStorage.saveFeedback(messageId, type, reason).catch(() => {})
},
```

**Step 3: ChatPanel 传递 onFeedback**

从 store 解构 `submitFeedback`。传给 renderItem：

```tsx
const renderItem = useCallback(({ item }: { item: ChatMessage }) => (
  <ChatMessageItem
    message={item}
    onProductPress={handleProductPress}
    onActionConfirm={confirmAction}
    onActionCancel={cancelAction}
    onRetry={handleRetry}
    onFeedback={submitFeedback}
  />
), [handleProductPress, confirmAction, cancelAction, handleRetry, submitFeedback])
```

**Step 4: ChatMessageItem 透传 onFeedback**

Props 新增：

```tsx
onFeedback?: (messageId: string, feedback: 'positive' | 'negative', reason?: string) => void
```

FeedbackButtons 渲染改为：

```tsx
{!isUser && !isStreaming && message.role === 'assistant' && (
  <FeedbackButtons messageId={message.id} onFeedback={onFeedback} />
)}
```

**Step 5: 验证**

Run: `npx tsc --noEmit`

**Step 6: Commit**

```bash
git add src/services/chat-storage.ts src/store/chat-store.ts src/components/chat/ChatPanel.tsx src/components/chat/ChatMessageItem.tsx
git commit -m "feat: Feedback 数据持久化到 SQLite"
```

---

### Task 8: 长按消息菜单 (P1-B6)

**Files:**
- Create: `src/components/chat/MessageActionMenu.tsx`
- Modify: `src/components/chat/ChatMessageItem.tsx` — 加 onLongPress
- Modify: `src/components/chat/ChatPanel.tsx` — 管理菜单状态
- Modify: `src/store/chat-store.ts` — 加 deleteMessage + regenerateMessage
- Modify: `src/services/chat-storage.ts` — 加 deleteMessage
- Modify: `src/i18n/locales/zh.json` — 加菜单 i18n keys

**Step 1: i18n keys**

在 `src/i18n/locales/zh.json` 的 `chat` 下加：

```json
"messageMenu": {
  "copy": "复制",
  "regenerate": "重新生成",
  "delete": "删除",
  "copied": "已复制"
}
```

同步在 `src/i18n/locales/en.json` 的 `chat` 下加：

```json
"messageMenu": {
  "copy": "Copy",
  "regenerate": "Regenerate",
  "delete": "Delete",
  "copied": "Copied"
}
```

**Step 2: chat-storage 加 deleteMessage**

接口新增：

```tsx
deleteMessage(messageId: string): Promise<void>
```

实现：

```tsx
async deleteMessage(messageId: string): Promise<void> {
  const db = await this.getDb()
  await db.runAsync('DELETE FROM messages WHERE id = ?', [messageId])
}
```

**Step 3: chat-store 加 deleteMessage + regenerateMessage**

ChatStore type 新增：

```tsx
deleteMessage: (messageId: string) => void
regenerateMessage: (messageId: string) => void
```

实现：

```tsx
deleteMessage: (messageId: string) => {
  set((s) => ({
    messages: s.messages.filter(m => m.id !== messageId),
  }))
  chatStorage.deleteMessage(messageId).catch(() => {})
},

regenerateMessage: (messageId: string) => {
  const { messages } = get()
  const msgIndex = messages.findIndex(m => m.id === messageId)
  if (msgIndex < 0) return

  // 找到该 AI 消息之前最近的用户消息
  let userText = ''
  for (let i = msgIndex - 1; i >= 0; i--) {
    const m = messages[i]
    if (m.role === 'user') {
      const textContent = m.content.find(c => c.type === 'text')
      if (textContent && textContent.type === 'text') {
        userText = textContent.text
      }
      break
    }
  }
  if (!userText) return

  // 删除该 AI 消息
  set((s) => ({
    messages: s.messages.filter(m => m.id !== messageId),
  }))
  chatStorage.deleteMessage(messageId).catch(() => {})

  // 重新发送
  get().sendMessage(userText)
},
```

**Step 4: 创建 MessageActionMenu 组件**

新建 `src/components/chat/MessageActionMenu.tsx`：

```tsx
import React from 'react'
import { View, Text, Pressable, Modal } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

type Props = {
  visible: boolean
  messageRole: 'user' | 'assistant' | 'system'
  position: { top: number; right?: number; left?: number }
  onCopy: () => void
  onRegenerate?: () => void
  onDelete: () => void
  onClose: () => void
}

export function MessageActionMenu({
  visible, messageRole, position, onCopy, onRegenerate, onDelete, onClose,
}: Props) {
  const { t } = useTranslation()

  if (!visible) return null

  const menuItems = [
    { key: 'copy', icon: 'copy-outline' as const, label: t('chat.messageMenu.copy'), onPress: onCopy },
    ...(messageRole === 'assistant' && onRegenerate
      ? [{ key: 'regenerate', icon: 'refresh-outline' as const, label: t('chat.messageMenu.regenerate'), onPress: onRegenerate }]
      : []),
    { key: 'delete', icon: 'trash-outline' as const, label: t('chat.messageMenu.delete'), onPress: onDelete, destructive: true },
  ]

  return (
    <Modal visible transparent animationType="fade">
      <Pressable onPress={onClose} style={{ flex: 1 }}>
        <View
          style={{
            position: 'absolute',
            top: position.top,
            ...(position.right !== undefined ? { right: position.right } : {}),
            ...(position.left !== undefined ? { left: position.left } : {}),
          }}
          className="bg-white rounded-xl shadow-lg border border-gray-100 py-1 min-w-[120px]"
        >
          {menuItems.map((item) => (
            <Pressable
              key={item.key}
              onPress={() => { item.onPress(); onClose() }}
              className="flex-row items-center gap-x-2 px-4 py-2.5"
            >
              <Ionicons
                name={item.icon}
                size={16}
                color={'destructive' in item ? '#EF4444' : '#374151'}
              />
              <Text
                className={`text-sm ${'destructive' in item ? 'text-red-500' : 'text-gray-700'}`}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </Pressable>
    </Modal>
  )
}
```

**Step 5: ChatPanel 管理菜单状态**

在 ChatPanel 中加状态：

```tsx
const [menuState, setMenuState] = useState<{
  visible: boolean
  messageId: string
  messageRole: 'user' | 'assistant' | 'system'
  position: { top: number; right?: number; left?: number }
} | null>(null)
```

加回调：

```tsx
const handleLongPress = useCallback((messageId: string, messageRole: 'user' | 'assistant' | 'system', position: { top: number; right?: number; left?: number }) => {
  Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
  setMenuState({ visible: true, messageId, messageRole, position })
}, [])

const handleCopy = useCallback(async () => {
  if (!menuState) return
  const msg = messages.find(m => m.id === menuState.messageId)
  if (!msg) return
  const text = msg.content
    .filter((c): c is Extract<ChatContent, { type: 'text' }> => c.type === 'text')
    .map(c => c.text)
    .join('\n')
  const { default: Clipboard } = await import('expo-clipboard')
  await Clipboard.setStringAsync(text)
}, [menuState, messages])
```

需要 lazy-import `expo-clipboard`（如果没安装则需要加依赖）。

在 ChatPanel return 中渲染菜单：

```tsx
{menuState && (
  <MessageActionMenu
    visible={menuState.visible}
    messageRole={menuState.messageRole}
    position={menuState.position}
    onCopy={handleCopy}
    onRegenerate={menuState.messageRole === 'assistant' ? () => {
      useChatStore.getState().regenerateMessage(menuState.messageId)
      setMenuState(null)
    } : undefined}
    onDelete={() => {
      useChatStore.getState().deleteMessage(menuState.messageId)
      setMenuState(null)
    }}
    onClose={() => setMenuState(null)}
  />
)}
```

传给 renderItem：

```tsx
onLongPress={handleLongPress}
```

**Step 6: ChatMessageItem 加 onLongPress**

Props 新增：

```tsx
onLongPress?: (messageId: string, role: 'user' | 'assistant' | 'system', position: { top: number; right?: number; left?: number }) => void
```

在最外层 `Animated.View` 外包一层 `Pressable`：

```tsx
const viewRef = useRef<View>(null)

const handleLongPress = useCallback(() => {
  viewRef.current?.measure((_x, _y, _w, _h, pageX, pageY) => {
    const pos = isUser
      ? { top: pageY - 8, right: 16 }
      : { top: pageY - 8, left: 16 }
    onLongPress?.(message.id, message.role, pos)
  })
}, [message.id, message.role, isUser, onLongPress])
```

在非 system 消息的 `Animated.View` 上加 `ref={viewRef}` 并包裹 `Pressable`（`onLongPress={handleLongPress}`，`delayLongPress={400}`）。

**Step 7: 验证**

Run: `npx tsc --noEmit`

**Step 8: Commit**

```bash
git add src/components/chat/MessageActionMenu.tsx src/components/chat/ChatMessageItem.tsx src/components/chat/ChatPanel.tsx src/store/chat-store.ts src/services/chat-storage.ts src/i18n/locales/zh.json src/i18n/locales/en.json
git commit -m "feat: 长按消息菜单 (复制/重新生成/删除)"
```

---

### Task 9: 网络状态提示 (P1-B8)

**Files:**
- Create: `src/components/chat/NetworkBanner.tsx`
- Modify: `src/components/chat/ChatPanel.tsx` — 渲染 banner
- Modify: `src/i18n/locales/zh.json` + `en.json` — 加 i18n keys

**Step 1: i18n keys**

zh.json chat 下加：

```json
"networkOffline": "网络连接已断开"
```

en.json chat 下加：

```json
"networkOffline": "No network connection"
```

**Step 2: 创建 NetworkBanner**

使用 React Native 内置的 `NetInfo` 可能需要额外依赖。为避免新依赖，使用一个简单的 `AppState` + `fetch` 心跳方案：

```tsx
import React, { useState, useEffect } from 'react'
import { View, Text, AppState } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

export function NetworkBanner() {
  const { t } = useTranslation()
  const [isOffline, setIsOffline] = useState(false)
  const height = useSharedValue(0)

  useEffect(() => {
    let mounted = true

    const checkNetwork = async () => {
      try {
        // 使用 HEAD 请求检查连通性，超时 5s
        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 5000)
        await fetch('https://clients3.google.com/generate_204', {
          method: 'HEAD',
          signal: controller.signal,
        })
        clearTimeout(timeout)
        if (mounted) setIsOffline(false)
      } catch {
        if (mounted) setIsOffline(true)
      }
    }

    // 检查一次
    checkNetwork()

    // AppState 变化时重新检查
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') checkNetwork()
    })

    // 定期检查 (30s)
    const interval = setInterval(checkNetwork, 30000)

    return () => {
      mounted = false
      sub.remove()
      clearInterval(interval)
    }
  }, [])

  useEffect(() => {
    height.value = withTiming(isOffline ? 36 : 0, { duration: 200 })
  }, [isOffline])

  const animStyle = useAnimatedStyle(() => ({
    height: height.value,
    overflow: 'hidden' as const,
  }))

  return (
    <Animated.View style={animStyle}>
      <View className="flex-row items-center justify-center gap-x-1 bg-red-500 py-2">
        <Ionicons name="cloud-offline-outline" size={14} color="#FFFFFF" />
        <Text className="text-xs text-white font-medium">{t('chat.networkOffline')}</Text>
      </View>
    </Animated.View>
  )
}
```

**Step 3: ChatPanel 中渲染**

在 `<View className="flex-1 bg-white">` 最开始，ChatInput 之前：

```tsx
<NetworkBanner />
```

位置：放在 header 下方、消息列表上方。

**Step 4: 验证**

Run: `npx tsc --noEmit`

**Step 5: Commit**

```bash
git add src/components/chat/NetworkBanner.tsx src/components/chat/ChatPanel.tsx src/i18n/locales/zh.json src/i18n/locales/en.json
git commit -m "feat: 断网状态横条提示"
```

---

### Task 10: 输入框上下文 placeholder (P1-B9)

**Files:**
- Modify: `src/components/chat/ChatInput.tsx` — 新增 contextHint prop
- Modify: `src/components/chat/ChatPanel.tsx` — 根据 context 计算 hint
- Modify: `src/i18n/locales/zh.json` + `en.json` — 加 i18n keys

**Step 1: i18n keys**

zh.json chat 下加：

```json
"contextHint": {
  "product": "关于 {{name}} 提问...",
  "order": "关于订单 {{orderNo}} 提问..."
}
```

en.json chat 下加：

```json
"contextHint": {
  "product": "Ask about {{name}}...",
  "order": "Ask about order {{orderNo}}..."
}
```

**Step 2: ChatInput 加 contextHint**

Props type 新增 `contextHint?: string`。

TextInput 的 placeholder 改为：

```tsx
placeholder={contextHint || t('chat.inputPlaceholder')}
```

**Step 3: ChatPanel 计算 hint**

从 store 解构 `context`。计算 hint：

```tsx
const contextHint = useMemo(() => {
  if (!context) return undefined
  if (context.source === 'product_detail') {
    const data = context.data as ProductContext
    return t('chat.contextHint.product', { name: data.productName })
  }
  if (context.source === 'order') {
    const data = context.data as OrderContext
    return t('chat.contextHint.order', { orderNo: data.orderNo })
  }
  return undefined
}, [context, t])
```

需要 import `ProductContext` 和 `OrderContext` from `@/types/chat`。

传给 ChatInput：

```tsx
<ChatInput
  ...
  contextHint={contextHint}
/>
```

**Step 4: 验证**

Run: `npx tsc --noEmit`

**Step 5: Commit**

```bash
git add src/components/chat/ChatInput.tsx src/components/chat/ChatPanel.tsx src/i18n/locales/zh.json src/i18n/locales/en.json
git commit -m "feat: 输入框根据上下文显示动态 placeholder"
```

---

### Task 11: 消息时间戳 (P1-C10)

**Files:**
- Modify: `src/components/chat/ChatMessageItem.tsx` — 新增 showTimestamp prop + 时间渲染
- Modify: `src/components/chat/ChatPanel.tsx` — renderItem 中计算是否显示时间

**Step 1: ChatMessageItem 加时间显示**

Props 新增 `showTimestamp?: boolean`。

在气泡下方（`</View>` 关闭 `max-w-[85%]` 之前）加：

```tsx
{showTimestamp && (
  <Text className={`text-[10px] text-gray-400 mt-0.5 ${isUser ? 'text-right' : 'text-left'}`}>
    {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
  </Text>
)}
```

**Step 2: ChatPanel renderItem 计算 showTimestamp**

修改 renderItem 为带 index 的版本：

```tsx
const renderItem = useCallback(({ item, index }: { item: ChatMessage; index: number }) => {
  // invertedMessages: index 0 = newest, higher = older
  // 显示时间戳：下一条（时间上更早）角色不同，或间隔超过1分钟
  const next = invertedMessages[index + 1]
  const showTimestamp = !next
    || next.role !== item.role
    || Math.abs(item.timestamp - next.timestamp) > 60000

  return (
    <ChatMessageItem
      message={item}
      showTimestamp={showTimestamp}
      onProductPress={handleProductPress}
      onActionConfirm={confirmAction}
      onActionCancel={cancelAction}
      onRetry={handleRetry}
      onFeedback={submitFeedback}
      onLongPress={handleLongPress}
    />
  )
}, [invertedMessages, handleProductPress, confirmAction, cancelAction, handleRetry, submitFeedback, handleLongPress])
```

**Step 3: 验证**

Run: `npx tsc --noEmit`

**Step 4: Commit**

```bash
git add src/components/chat/ChatMessageItem.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: 消息时间戳显示 (同角色同分钟内合并)"
```

---

### Task 12: 日期分隔线 (P1-C11)

**Files:**
- Create: `src/components/chat/DateSeparator.tsx`
- Modify: `src/components/chat/ChatMessageItem.tsx` — 渲染分隔线
- Modify: `src/components/chat/ChatPanel.tsx` — 计算 dateSeparator

**Step 1: 创建 DateSeparator**

```tsx
import React from 'react'
import { View, Text } from 'react-native'

type Props = { label: string }

export function DateSeparator({ label }: Props) {
  return (
    <View className="items-center py-3">
      <View className="bg-gray-100 rounded-full px-3 py-1">
        <Text className="text-[11px] text-gray-400">{label}</Text>
      </View>
    </View>
  )
}
```

**Step 2: ChatPanel 中计算日期标签**

加一个工具函数（在 ChatPanel 外）：

```tsx
function getDateLabel(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const yesterday = new Date(today.getTime() - 86400000)
  const msgDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())

  if (msgDay.getTime() === today.getTime()) return '今天'
  if (msgDay.getTime() === yesterday.getTime()) return '昨天'
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.getMonth() + 1}月${date.getDate()}日`
  }
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`
}
```

在 renderItem 中计算是否显示分隔线：

```tsx
// 日期分隔线：inverted 列表中 index+1 是更早的消息
const dateSeparator = (() => {
  const nextItem = invertedMessages[index + 1]
  if (!nextItem) return getDateLabel(item.timestamp) // 最早的消息，显示日期
  const itemDay = new Date(item.timestamp).toDateString()
  const nextDay = new Date(nextItem.timestamp).toDateString()
  if (itemDay !== nextDay) return getDateLabel(item.timestamp)
  return undefined
})()
```

传给 ChatMessageItem：`dateSeparator={dateSeparator}`

**Step 3: ChatMessageItem 渲染分隔线**

Props 新增 `dateSeparator?: string`。

在组件 return 的最外层包裹中，在消息内容 **之后** 渲染（因为 inverted 列表，视觉上分隔线在消息上方）：

```tsx
return (
  <>
    <Animated.View ... >
      {/* 消息内容 */}
    </Animated.View>
    {dateSeparator && <DateSeparator label={dateSeparator} />}
  </>
)
```

**Step 4: 验证**

Run: `npx tsc --noEmit`

**Step 5: Commit**

```bash
git add src/components/chat/DateSeparator.tsx src/components/chat/ChatMessageItem.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: 日期分隔线 (今天/昨天/具体日期)"
```

---

### Task 13: 长文本展开收起 (P2-C12)

**Files:**
- Modify: `src/components/chat/ChatMessageItem.tsx` — 文本折叠逻辑
- Modify: `src/i18n/locales/zh.json` + `en.json`

**Step 1: i18n keys**

zh.json chat 下加：

```json
"expandText": "展开全文",
"collapseText": "收起"
```

en.json chat 下加：

```json
"expandText": "Show more",
"collapseText": "Show less"
```

**Step 2: 文本折叠实现**

在 ChatMessageItem 中，给 assistant 的文本气泡加折叠逻辑。

在组件内加状态：

```tsx
const [isExpanded, setIsExpanded] = useState(false)
const [isLongText, setIsLongText] = useState(false)
```

修改文本 `<Text>` 的渲染：

```tsx
{message.content
  .filter((c): c is Extract<ChatContent, { type: 'text' }> => c.type === 'text')
  .map((block, i) => (
    <React.Fragment key={i}>
      <Text
        className={`text-sm leading-6 ${isUser ? 'text-white' : 'text-gray-900'}`}
        numberOfLines={!isUser && !isExpanded ? 5 : undefined}
        onTextLayout={(e) => {
          if (!isUser && e.nativeEvent.lines.length > 5) {
            setIsLongText(true)
          }
        }}
      >
        {block.text}
      </Text>
      {!isUser && isLongText && (
        <Pressable onPress={() => setIsExpanded(!isExpanded)}>
          <Text className="text-xs text-chat-info mt-1">
            {isExpanded ? t('chat.collapseText') : t('chat.expandText')}
          </Text>
        </Pressable>
      )}
    </React.Fragment>
  ))}
```

需要 import `useTranslation` 并在组件内调用 `const { t } = useTranslation()`。

**Step 3: 验证**

Run: `npx tsc --noEmit`

**Step 4: Commit**

```bash
git add src/components/chat/ChatMessageItem.tsx src/i18n/locales/zh.json src/i18n/locales/en.json
git commit -m "feat: AI回复长文本超5行自动折叠+展开/收起"
```

---

### Task 14: 图片加载骨架屏 (P2-C13)

**Files:**
- Modify: `src/components/chat/ImageBubble.tsx`

**Step 1: 加 loading 状态和淡入动画**

```tsx
import React, { useState } from 'react'
import { Image, Pressable, Modal, View, ActivityIndicator } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  uri: string
  status?: 'sending' | 'sent' | 'failed'
  onRetry?: () => void
}

export function ImageBubble({ uri, status, onRetry }: Props) {
  const [preview, setPreview] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const imageOpacity = useSharedValue(0)

  const imageStyle = useAnimatedStyle(() => ({
    opacity: imageOpacity.value,
  }))

  const handleLoad = () => {
    setLoaded(true)
    imageOpacity.value = withTiming(1, { duration: 300 })
  }

  return (
    <>
      <Pressable onPress={() => status !== 'sending' && setPreview(true)} className="mt-1">
        <View className="w-[180px] h-[180px] rounded-xl bg-gray-100 overflow-hidden">
          {/* 骨架占位 */}
          {!loaded && (
            <View className="absolute inset-0 items-center justify-center">
              <ActivityIndicator size="small" color="#D1D5DB" />
            </View>
          )}
          {/* 图片淡入 */}
          <Animated.Image
            source={{ uri }}
            style={[{ width: 180, height: 180 }, imageStyle]}
            resizeMode="cover"
            onLoad={handleLoad}
          />
          {/* 发送中覆盖层 */}
          {status === 'sending' && (
            <View className="absolute inset-0 bg-black/20 items-center justify-center">
              <ActivityIndicator size="small" color="#FFFFFF" />
            </View>
          )}
          {/* 失败覆盖层 */}
          {status === 'failed' && (
            <Pressable
              onPress={onRetry}
              className="absolute inset-0 bg-black/30 items-center justify-center"
            >
              <Ionicons name="alert-circle" size={28} color="#EF4444" />
            </Pressable>
          )}
        </View>
      </Pressable>
      <Modal visible={preview} transparent animationType="fade">
        <Pressable
          onPress={() => setPreview(false)}
          className="flex-1 bg-black/90 items-center justify-center"
        >
          <Image
            source={{ uri }}
            className="w-full aspect-square"
            resizeMode="contain"
          />
        </Pressable>
      </Modal>
    </>
  )
}
```

**注意：** 这个实现覆盖了 Task 6 的 ImageBubble 改动，所以 Task 6 中只需要加 status prop 和 store 逻辑，ImageBubble 的完整实现在这里。如果 Task 6 先执行，Task 14 会重写整个文件。

**Step 2: 验证**

Run: `npx tsc --noEmit`

**Step 3: Commit**

```bash
git add src/components/chat/ImageBubble.tsx
git commit -m "feat: 图片加载骨架屏+淡入动画"
```

---

### Task 15: 消息搜索 (P2-D15)

**Files:**
- Create: `src/components/chat/ChatSearchBar.tsx`
- Modify: `src/services/chat-storage.ts` — 加 searchMessages
- Modify: `app/chat.tsx` — header 搜索图标
- Modify: `src/i18n/locales/zh.json` + `en.json`

**Step 1: i18n keys**

zh.json chat 下加：

```json
"search": "搜索消息",
"searchPlaceholder": "搜索聊天记录...",
"noResults": "没有找到相关消息"
```

en.json chat 下加：

```json
"search": "Search messages",
"searchPlaceholder": "Search chat history...",
"noResults": "No messages found"
```

**Step 2: chat-storage 加 searchMessages**

接口新增：

```tsx
searchMessages(keyword: string, limit?: number): Promise<ChatMessage[]>
```

实现：

```tsx
async searchMessages(keyword: string, limit = 20): Promise<ChatMessage[]> {
  const db = await this.getDb()
  const rows = await db.getAllAsync<{
    id: string; role: string; content: string; timestamp: number
  }>(
    'SELECT id, role, content, timestamp FROM messages WHERE content LIKE ? ORDER BY timestamp DESC LIMIT ?',
    [`%${keyword}%`, limit],
  )
  return rows.map(this.rowToMessage)
}
```

**Step 3: 创建 ChatSearchBar**

```tsx
import React, { useState, useCallback, useRef } from 'react'
import { View, TextInput, Text, Pressable, FlatList } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { chatStorage } from '@/services/chat-storage'
import type { ChatMessage } from '@/types/chat'

type Props = {
  visible: boolean
  onClose: () => void
  onResultPress: (message: ChatMessage) => void
}

export function ChatSearchBar({ visible, onClose, onResultPress }: Props) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<ChatMessage[]>([])
  const [searched, setSearched] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout>>()
  const height = useSharedValue(0)

  React.useEffect(() => {
    height.value = withTiming(visible ? 52 : 0, { duration: 200 })
    if (!visible) {
      setQuery('')
      setResults([])
      setSearched(false)
    }
  }, [visible])

  const animStyle = useAnimatedStyle(() => ({
    height: height.value,
    overflow: 'hidden' as const,
  }))

  const handleSearch = useCallback((text: string) => {
    setQuery(text)
    if (timerRef.current) clearTimeout(timerRef.current)
    if (!text.trim()) {
      setResults([])
      setSearched(false)
      return
    }
    timerRef.current = setTimeout(async () => {
      const msgs = await chatStorage.searchMessages(text.trim())
      setResults(msgs)
      setSearched(true)
    }, 300)
  }, [])

  if (!visible) return null

  return (
    <View>
      <Animated.View style={animStyle} className="bg-white border-b border-gray-100">
        <View className="flex-row items-center px-4 py-2 gap-x-2">
          <View className="flex-1 flex-row items-center bg-gray-100 rounded-lg px-3 py-1.5 gap-x-2">
            <Ionicons name="search" size={16} color="#9CA3AF" />
            <TextInput
              className="flex-1 text-sm text-gray-900"
              placeholder={t('chat.searchPlaceholder')}
              placeholderTextColor="#9CA3AF"
              value={query}
              onChangeText={handleSearch}
              autoFocus
            />
          </View>
          <Pressable onPress={onClose}>
            <Text className="text-sm text-chat-info">{t('action.cancel')}</Text>
          </Pressable>
        </View>
      </Animated.View>

      {searched && results.length === 0 && (
        <View className="items-center py-8">
          <Text className="text-sm text-gray-400">{t('chat.noResults')}</Text>
        </View>
      )}

      {results.length > 0 && (
        <FlatList
          data={results}
          keyExtractor={(item) => item.id}
          className="max-h-[300px]"
          renderItem={({ item }) => {
            const text = item.content
              .filter((c): c is { type: 'text'; text: string } => c.type === 'text')
              .map(c => c.text)
              .join(' ')
            return (
              <Pressable
                onPress={() => onResultPress(item)}
                className="px-4 py-3 border-b border-gray-50"
              >
                <Text className="text-xs text-gray-400 mb-0.5">
                  {item.role === 'user' ? '我' : 'AI'} · {new Date(item.timestamp).toLocaleDateString()}
                </Text>
                <Text className="text-sm text-gray-700" numberOfLines={2}>
                  {text}
                </Text>
              </Pressable>
            )
          }}
        />
      )}
    </View>
  )
}
```

**Step 4: app/chat.tsx 加搜索图标**

将之前移除的 header 右侧占位改为搜索按钮。需要从 ChatPanel 提升搜索状态到 ChatScreen，或者直接在 chat.tsx 管理。

简单方案：在 chat.tsx 维护 `showSearch` 状态，通过 context 或 props 传给 ChatPanel。但 ChatPanel 不接受 props。

更简单：把搜索图标放在 header，点击后用一个全局状态（或通过 ChatPanel export 的 ref）。

最简方案：把 ChatSearchBar 直接渲染在 chat.tsx 的 header 下方：

```tsx
export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const router = useRouter()
  const [showSearch, setShowSearch] = useState(false)

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-chat-border">
        <Pressable onPress={() => router.back()} className="w-8 h-8 items-center justify-center">
          <Ionicons name="chevron-back" size={24} color="#374151" />
        </Pressable>
        <Text className="text-base font-semibold text-gray-900">{t('chat.title')}</Text>
        <Pressable onPress={() => setShowSearch(!showSearch)} className="w-8 h-8 items-center justify-center">
          <Ionicons name="search-outline" size={22} color="#374151" />
        </Pressable>
      </View>

      <ChatSearchBar
        visible={showSearch}
        onClose={() => setShowSearch(false)}
        onResultPress={() => setShowSearch(false)}
      />

      <ChatPanel />
    </View>
  )
}
```

需要 import `useState` 和 `ChatSearchBar`。

**Step 5: 验证**

Run: `npx tsc --noEmit`

**Step 6: Commit**

```bash
git add src/components/chat/ChatSearchBar.tsx src/services/chat-storage.ts app/chat.tsx src/i18n/locales/zh.json src/i18n/locales/en.json
git commit -m "feat: 消息搜索功能 (SQLite LIKE + 防抖)"
```

---

### Task 16: 上下文指示器 (P2-D16)

**Files:**
- Create: `src/components/chat/ContextBanner.tsx`
- Modify: `src/components/chat/ChatPanel.tsx` — 在 ChatInput 上方渲染

**Step 1: 创建 ContextBanner**

```tsx
import React from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useRouter } from 'expo-router'
import { formatPrice } from '@/utils/format'
import type { ChatContext, ProductContext } from '@/types/chat'

type Props = {
  context: ChatContext | null
  onClear: () => void
}

export function ContextBanner({ context, onClear }: Props) {
  const router = useRouter()
  const height = useSharedValue(0)

  React.useEffect(() => {
    height.value = withTiming(context?.source === 'product_detail' ? 56 : 0, { duration: 200 })
  }, [context])

  const animStyle = useAnimatedStyle(() => ({
    height: height.value,
    overflow: 'hidden' as const,
  }))

  if (!context || context.source !== 'product_detail') return null

  const product = context.data as ProductContext

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={() => router.push(`/product/${product.productId}`)}
        className="flex-row items-center mx-4 my-1 bg-gray-50 rounded-lg px-3 py-2 gap-x-2"
      >
        <Image
          source={{ uri: product.imageUrl }}
          className="w-8 h-8 rounded bg-gray-200"
        />
        <View className="flex-1">
          <Text className="text-xs text-gray-700" numberOfLines={1}>
            {product.productName}
          </Text>
          <Text className="text-xs font-medium text-gray-900">
            {formatPrice(product.price, 'CNY')}
          </Text>
        </View>
        <Pressable onPress={onClear} className="p-1">
          <Ionicons name="close-circle" size={16} color="#9CA3AF" />
        </Pressable>
      </Pressable>
    </Animated.View>
  )
}
```

**Step 2: ChatPanel 中渲染**

从 store 解构 `context` 和 `clearContext`。

在 `ChatInput` 上方加：

```tsx
<ContextBanner context={context} onClear={clearContext} />
```

**Step 3: 验证**

Run: `npx tsc --noEmit`

**Step 4: Commit**

```bash
git add src/components/chat/ContextBanner.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: 上下文指示器 (商品缩略信息条)"
```

---

## 完成检查

所有 15 个 task 完成后：

1. Run `npx tsc --noEmit` — 确保无类型错误
2. Run `npx expo start` — 验证 app 能正常启动
3. 在模拟器中逐项验证所有 15 个改进
