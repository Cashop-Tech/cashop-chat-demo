# 键盘动画统一底部面板 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 用统一的 SharedValue 驱动键盘和 PlusPanel 的底部高度，实现微信/豆包风格的无缝面板切换动画。

**Architecture:** 移除 `useAnimatedKeyboard`，改用 `Keyboard.addListener('keyboardWillShow/Hide')` 手动监听键盘事件。引入 `bottomHeight` SharedValue 和 `activePanel` ref，所有底部面板（键盘、PlusPanel）共享一个高度值。切换时通过 `withTiming` 实现 250ms 平滑过渡，键盘↔PlusPanel 切换时保持等高零跳动。

**Tech Stack:** react-native-reanimated (SharedValue, withTiming, useAnimatedStyle), React Native Keyboard API, Expo Router tabs

---

### Task 1: 简化 chat.tsx — 移除键盘逻辑

将 `chat.tsx` 从键盘管理者简化为纯壳组件，所有键盘/面板逻辑下沉到 ChatPanel。

**Files:**
- Modify: `app/(tabs)/chat.tsx`

**Step 1: 重写 chat.tsx**

将 `app/(tabs)/chat.tsx` 完整替换为：

```tsx
import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'
import { ChatPanel } from '@/components/chat/ChatPanel'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-chat-border">
        <View className="flex-row items-center gap-x-2">
          <Ionicons name="chatbubble-ellipses" size={20} color="#000" />
          <Text className="text-base font-semibold text-gray-900">{t('chat.title')}</Text>
        </View>
        <Pressable>
          <Ionicons name="time-outline" size={22} color="#374151" />
        </Pressable>
      </View>

      {/* Chat — 键盘/面板逻辑全部在内部处理 */}
      <ChatPanel />
    </View>
  )
}
```

**Step 2: 验证**

Run: `npx tsc --noEmit`
Expected: 无报错

手动验证：打开 chat 页面，页面正常显示（此时键盘动画暂时失效，属于预期，Task 2 会修复）。

**Step 3: Commit**

```bash
git add "app/(tabs)/chat.tsx"
git commit -m "refactor: 简化 chat.tsx 为纯壳组件，移除 useAnimatedKeyboard"
```

---

### Task 2: ChatPanel — 引入统一底部面板系统

这是核心任务。在 ChatPanel 中实现 `bottomHeight` SharedValue + 键盘监听 + activePanel 状态机。

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 重写 ChatPanel.tsx**

将 `src/components/chat/ChatPanel.tsx` 完整替换为以下代码。关键变更说明：

1. 新增 `bottomHeight` SharedValue 和 `activePanel` ref
2. 用 `keyboardWillShow` / `keyboardWillHide` 替代 `keyboardDidShow`
3. PlusPanel 从条件渲染改为包在 `Animated.View` 容器中
4. `handlePlusPress` 逻辑重写：keyboard→plus 时跳过归零
5. 点击消息区域时关闭 PlusPanel

```tsx
import React, { useEffect, useRef, useCallback, useState } from 'react'
import { View, Pressable, Text, FlatList, Keyboard, Platform } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput } from './ChatInput'
import { ChatWelcome } from './ChatWelcome'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import { PlusPanel } from './PlusPanel'
import { VoiceOverlay } from './VoiceOverlay'
import type { ChatMessage } from '@/types/chat'

const TAB_BAR_HEIGHT = 49
const ANIM_DURATION = 250
const DEFAULT_KB_HEIGHT = 280

const WELCOME_PROMPTS: Record<string, string> = {
  find: '帮我找货',
  logistics: '查看我的物流',
  outfit: '帮我搭配',
  size: '尺码咨询',
}

type BottomPanel = 'none' | 'keyboard' | 'plus'

export function ChatPanel() {
  const {
    messages,
    isStreaming,
    streamingText,
    streamingContents,
    quickReplies,
    sendMessage,
    sendImage,
    cancelStream,
    handleQuickReply,
    confirmAction,
    cancelAction,
  } = useChatStore()
  const { t } = useTranslation()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const listRef = useRef<FlatList<ChatMessage>>(null)
  const hasTriggeredWelcome = useRef(false)

  // --- Unified bottom panel system ---
  const bottomHeight = useSharedValue(0)
  const lastKeyboardHeight = useRef(DEFAULT_KB_HEIGHT)
  const activePanel = useRef<BottomPanel>('none')
  const [showPlusPanel, setShowPlusPanel] = useState(false)
  const tabBarTotal = TAB_BAR_HEIGHT + insets.bottom

  // Voice state
  const [isRecording, setIsRecording] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)

  // Keyboard listeners
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow'
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide'

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const rawHeight = e.endCoordinates.height
      lastKeyboardHeight.current = rawHeight
      const adjusted = Math.max(0, rawHeight - tabBarTotal)
      activePanel.current = 'keyboard'
      setShowPlusPanel(false)
      bottomHeight.value = withTiming(adjusted, { duration: ANIM_DURATION })
    })

    const hideSub = Keyboard.addListener(hideEvent, () => {
      // If switching to plus panel, skip collapsing
      if (activePanel.current === 'plus') return
      activePanel.current = 'none'
      bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
    })

    return () => {
      showSub.remove()
      hideSub.remove()
    }
  }, [tabBarTotal])

  const animatedBottomStyle = useAnimatedStyle(() => ({
    height: bottomHeight.value,
  }))

  // --- Panel switching handlers ---
  const handlePlusPress = useCallback(() => {
    if (activePanel.current === 'plus') {
      // Plus → None: close panel
      activePanel.current = 'none'
      setShowPlusPanel(false)
      bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
    } else {
      // Keyboard → Plus or None → Plus
      const targetHeight = Math.max(0, lastKeyboardHeight.current - tabBarTotal)
      activePanel.current = 'plus'
      setShowPlusPanel(true)
      Keyboard.dismiss()
      // If keyboard was not open, animate to target height
      if (bottomHeight.value === 0) {
        bottomHeight.value = withTiming(targetHeight, { duration: ANIM_DURATION })
      }
      // If keyboard was open, bottomHeight stays the same (equal height swap)
    }
  }, [tabBarTotal])

  const handleDismissPanel = useCallback(() => {
    if (activePanel.current === 'plus') {
      activePanel.current = 'none'
      setShowPlusPanel(false)
      bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
    }
  }, [])

  const handleInputFocus = useCallback(() => {
    // When input gets focus while plus panel is shown,
    // just hide plus panel — keyboard will push bottomHeight via listener
    if (activePanel.current === 'plus') {
      setShowPlusPanel(false)
      // Don't set activePanel to 'none' — keyboardWillShow will set it to 'keyboard'
    }
  }, [])

  const handleImageSelected = useCallback((uri: string) => {
    sendImage(uri)
    activePanel.current = 'none'
    setShowPlusPanel(false)
    bottomHeight.value = withTiming(0, { duration: ANIM_DURATION })
  }, [sendImage])

  // Auto-trigger personalized welcome after 1.5s
  useEffect(() => {
    if (messages.length === 0 && !hasTriggeredWelcome.current) {
      hasTriggeredWelcome.current = true
      const timer = setTimeout(() => {
        const welcomeMsg: ChatMessage = {
          id: 'welcome_ai',
          role: 'assistant',
          content: [{ type: 'text', text: t('chat.welcomePersonalized') }],
          timestamp: Date.now(),
        }
        useChatStore.setState((s) => ({ messages: [...s.messages, welcomeMsg] }))
        useChatStore.setState({
          quickReplies: [
            { text: '帮我比价', style: 'primary' as const },
            { text: '看看新款', style: 'secondary' as const },
            { text: '不用了', style: 'secondary' as const },
          ],
        })
      }, 1500)
      return () => clearTimeout(timer)
    }
  }, [messages.length, t])

  const handleProductPress = useCallback((productId: string) => {
    router.push(`/product/${productId}`)
  }, [router])

  const hasMessages = messages.length > 0
  const invertedMessages = [...messages].reverse()

  return (
    <View className="flex-1 bg-white">
      {/* Message list — tap to dismiss plus panel */}
      <Pressable style={{ flex: 1 }} onPress={handleDismissPanel}>
        {!hasMessages ? (
          <ChatWelcome onQuickAction={(key) => sendMessage(WELCOME_PROMPTS[key] ?? key)} />
        ) : (
          <View style={{ flex: 1 }}>
            <FlatList
              ref={listRef}
              data={invertedMessages}
              inverted
              renderItem={({ item }) => (
                <ChatMessageItem
                  message={item}
                  onProductPress={handleProductPress}
                  onActionConfirm={confirmAction}
                  onActionCancel={cancelAction}
                />
              )}
              keyExtractor={(item) => item.id}
              keyboardDismissMode="interactive"
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <>
                  {isStreaming && (streamingText || streamingContents.length > 0) && (
                    <ChatMessageItem
                      message={{ id: 'streaming', role: 'assistant', content: [], timestamp: Date.now() }}
                      isStreaming
                      streamingText={streamingText}
                      streamingContents={streamingContents}
                      onProductPress={handleProductPress}
                      onActionConfirm={confirmAction}
                      onActionCancel={cancelAction}
                    />
                  )}
                  {isStreaming && !streamingText && streamingContents.length === 0 && (
                    <TypingIndicator />
                  )}
                  {quickReplies.length > 0 && (
                    <QuickReplies replies={quickReplies} onPress={handleQuickReply} />
                  )}
                </>
              }
            />
          </View>
        )}
      </Pressable>

      {/* Stop generating */}
      {isStreaming && (
        <View className="items-center py-1">
          <Pressable onPress={cancelStream} className="rounded-full px-4 py-1.5 border border-chat-border">
            <Text className="text-xs text-gray-500">{t('chat.stopGenerating')}</Text>
          </Pressable>
        </View>
      )}

      {/* Input bar */}
      <ChatInput
        onSend={sendMessage}
        onPlusPress={handlePlusPress}
        onCameraPress={handlePlusPress}
        onInputFocus={handleInputFocus}
        disabled={isStreaming}
        onVoiceResult={(text) => sendMessage(text)}
        onRecordingStateChange={(r, c) => { setIsRecording(r); setIsCancelling(c) }}
      />

      {/* Unified bottom panel container */}
      <Animated.View style={animatedBottomStyle} className="overflow-hidden bg-chat-ai">
        {showPlusPanel && (
          <PlusPanel onImageSelected={handleImageSelected} />
        )}
      </Animated.View>

      <VoiceOverlay isRecording={isRecording} isCancelling={isCancelling} />
    </View>
  )
}
```

**Step 2: 验证**

Run: `npx tsc --noEmit`
Expected: 可能报错 ChatInput 缺少 `onInputFocus` prop 和 PlusPanel 的 `height` prop — 这些在 Task 3 和 Task 4 修复。

**Step 3: Commit（等 Task 3、4 完成后一起提交）**

暂不提交，等依赖修复后统一提交。

---

### Task 3: ChatInput — 添加 onInputFocus 回调

ChatInput 需要新增 `onInputFocus` prop，当 TextInput 获得焦点时通知 ChatPanel。

**Files:**
- Modify: `src/components/chat/ChatInput.tsx`

**Step 1: 修改 ChatInput**

在 `src/components/chat/ChatInput.tsx` 中做以下修改：

1. Props 类型添加 `onInputFocus`:

```tsx
type Props = {
  onSend: (text: string) => void
  onPlusPress?: () => void
  onCameraPress?: () => void
  onInputFocus?: () => void       // ← 新增
  onVoiceResult?: (text: string) => void
  onRecordingStateChange?: (recording: boolean, cancelling: boolean) => void
  disabled?: boolean
}
```

2. 解构新增 `onInputFocus`:

```tsx
export function ChatInput({
  onSend,
  onPlusPress,
  onCameraPress,
  onInputFocus,            // ← 新增
  onVoiceResult,
  onRecordingStateChange,
  disabled = false,
}: Props) {
```

3. TextInput 添加 `onFocus` 回调:

```tsx
<TextInput
  ref={inputRef}
  className="text-[15px] leading-5 text-gray-900 py-2.5"
  placeholder={t('chat.inputPlaceholder')}
  placeholderTextColor="#BCBCBC"
  value={text}
  onChangeText={setText}
  onFocus={onInputFocus}     // ← 新增
  multiline
  maxLength={500}
  editable={!disabled}
  submitBehavior="newline"
/>
```

4. `switchToText` 中也触发 `onInputFocus`:

```tsx
const switchToText = useCallback(() => {
  setVoiceMode(false)
  onInputFocus?.()           // ← 新增
  setTimeout(() => inputRef.current?.focus(), 100)
}, [onInputFocus])
```

**Step 2: 验证**

Run: `npx tsc --noEmit`
Expected: PlusPanel 的 `height` prop 报错（Task 4 修复），其余无报错。

---

### Task 4: PlusPanel — 移除 height prop

PlusPanel 不再接收 `height` prop，改为 `flex: 1` 填满父级 Animated.View 容器。

**Files:**
- Modify: `src/components/chat/PlusPanel.tsx`

**Step 1: 修改 PlusPanel**

在 `src/components/chat/PlusPanel.tsx` 中做以下修改：

1. 修改 Props 类型，移除 `height`:

```tsx
type Props = {
  onImageSelected: (uri: string) => void
}
```

2. 修改组件签名：

```tsx
export function PlusPanel({ onImageSelected }: Props) {
```

3. 修改根 View 样式，移除 `style={{ height }}`，改为 `flex: 1`:

```tsx
return (
  <View className="flex-1 bg-chat-ai border-t border-chat-border">
    <View className="flex-row flex-wrap px-6 pt-5 gap-x-6 gap-y-4">
      {items.map((item) => (
        // ... 不变
      ))}
    </View>
  </View>
)
```

**Step 2: 验证**

Run: `npx tsc --noEmit`
Expected: 无报错。全部类型检查通过。

**Step 3: 统一 Commit（Task 2 + 3 + 4）**

```bash
git add src/components/chat/ChatPanel.tsx src/components/chat/ChatInput.tsx src/components/chat/PlusPanel.tsx
git commit -m "feat: 统一底部面板系统，实现键盘/PlusPanel 无缝切换动画

- ChatPanel: 引入 bottomHeight SharedValue + activePanel 状态机
- 用 keyboardWillShow/Hide 监听键盘事件，withTiming 250ms 平滑动画
- 键盘↔PlusPanel 切换时保持等高零跳动
- ChatInput: 新增 onInputFocus 回调
- PlusPanel: 移除 height prop，改为 flex:1 填满容器"
```

---

### Task 5: 手动测试全部交互场景

逐一验证设计文档中定义的所有切换流程。

**测试清单：**

| # | 操作 | 预期效果 |
|---|------|----------|
| 1 | 点击输入框 | 键盘平滑弹起，输入栏平滑上移，无跳动 |
| 2 | 点击消息区域空白 | 键盘平滑收起（250ms），输入栏平滑下移 |
| 3 | 键盘弹起时点击 + | 键盘收起同时 PlusPanel 等高替换，输入栏不动 |
| 4 | PlusPanel 显示时点击输入框 | PlusPanel 消失同时键盘等高替换，输入栏不动 |
| 5 | PlusPanel 显示时点击消息区域 | PlusPanel 平滑收起（250ms） |
| 6 | PlusPanel 显示时点击 + | PlusPanel 平滑收起（250ms） |
| 7 | 无键盘状态点击 + | PlusPanel 从底部平滑弹出（250ms） |
| 8 | 快速连续点击 + 和输入框 | 动画不累积不冲突，自然打断衔接 |
| 9 | 切换输入法导致键盘高度变化 | 底部面板高度跟随变化 |
| 10 | 发送图片后 | 面板收起，回到无面板状态 |

**如果发现问题**：回到 Task 2 调整 ChatPanel 中的事件处理逻辑。

**Step 1: Commit 测试通过的最终状态（如有微调）**

```bash
git add -A
git commit -m "fix: 微调底部面板切换动画的边界情况"
```
