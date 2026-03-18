# Chat Interaction Polish Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 12 项聊天交互打磨，覆盖流式回复、消息列表、输入区、快捷回复四大模块。

**Architecture:** 纯前端 UI/动画改动，主要修改 `src/components/chat/` 下组件。新增 `expo-haptics` 依赖用于触觉反馈。所有动画使用 `react-native-reanimated`，与现有动画系统一致。

**Tech Stack:** React Native, Reanimated, expo-haptics, Zustand

**Design doc:** `docs/plans/2026-03-18-chat-interaction-polish-design.md`

---

### Task 0: 安装依赖

**Files:**
- Modify: `package.json`

**Step 1: 安装 expo-haptics**

Run: `npx expo install expo-haptics`

**Step 2: 验证安装**

Run: `grep expo-haptics package.json`
Expected: 输出包含 `"expo-haptics"` 的行

**Step 3: Commit**

```bash
git add package.json yarn.lock
git commit -m "chore: add expo-haptics dependency"
```

---

### Task 1: 停止生成按钮悬浮定位 (P0)

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 从 ListHeaderComponent 中移除停止生成按钮**

在 `ChatPanel.tsx` 的 `ListHeaderComponent` 中，删除整个 `{isStreaming && (` 停止生成按钮块（约 7 行）。

**Step 2: 在 FlatList 和 ChatInput 之间添加悬浮按钮**

在 `</View>` (FlatList 容器结束) 和 `{/* Input bar */}` 之间插入：

```tsx
{/* Floating stop-generating button */}
{isStreaming && (
  <View
    style={{
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 60, // 输入框高度 + padding
      alignItems: 'center',
      pointerEvents: 'box-none',
    }}
  >
    <Pressable
      onPress={cancelStream}
      style={{
        backgroundColor: 'rgba(255,255,255,0.92)',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: '#E5E7EB',
      }}
    >
      <Text style={{ fontSize: 12, color: '#6B7280' }}>{t('chat.stopGenerating')}</Text>
    </Pressable>
  </View>
)}
```

注意：需要将最外层 `<View className="flex-1 bg-white">` 保持为定位容器（RN 的 View 默认 `position: relative`，已满足需求）。

**Step 3: 验证**

在模拟器中触发流式回复，确认：
- 停止按钮悬浮在输入框上方
- 不遮挡消息内容
- 滚动列表时按钮保持不动
- 点击按钮能正常停止生成

**Step 4: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "fix: 停止生成按钮改为悬浮定位，不再遮挡消息"
```

---

### Task 2: 流式滚动节流 (P0)

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 添加 throttle 工具函数**

在 `ChatPanel.tsx` 文件顶部（imports 下方、组件外部）添加：

```ts
function throttle<T extends (...args: any[]) => void>(fn: T, ms: number): T {
  let last = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  return ((...args: any[]) => {
    const now = Date.now()
    if (now - last >= ms) {
      last = now
      fn(...args)
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now()
        timer = null
        fn(...args)
      }, ms - (now - last))
    }
  }) as T
}
```

**Step 2: 替换现有的流式滚动 useEffect**

将现有的两个滚动 useEffect（`messages.length` 和 `isStreaming` 那两个）合并替换为：

```tsx
// Auto-scroll to bottom when new messages arrive
const prevMsgCount = useRef(messages.length)
useEffect(() => {
  if (messages.length > prevMsgCount.current) {
    listRef.current?.scrollToOffset({ offset: 0, animated: true })
  }
  prevMsgCount.current = messages.length
}, [messages.length])

// Throttled scroll during streaming (max once per 200ms)
const throttledScroll = useRef(
  throttle(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
  }, 200)
).current

useEffect(() => {
  if (isStreaming) throttledScroll()
}, [isStreaming, streamingText, streamingContents.length])
```

**Step 3: 验证**

在模拟器中触发长流式回复，确认：
- 流式过程中列表平滑跟随，不卡顿
- JS 线程帧率保持稳定

**Step 4: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "perf: 流式回复滚动节流，每 200ms 最多触发一次"
```

---

### Task 3: 回到最新悬浮按钮 (P0)

**Files:**
- Create: `src/components/chat/ScrollToBottomButton.tsx`
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 创建 ScrollToBottomButton 组件**

```tsx
// src/components/chat/ScrollToBottomButton.tsx
import React from 'react'
import { Pressable, Text, View } from 'react-native'
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  visible: boolean
  unreadCount: number
  onPress: () => void
}

export function ScrollToBottomButton({ visible, unreadCount, onPress }: Props) {
  const animatedStyle = useAnimatedStyle(() => ({
    opacity: withSpring(visible ? 1 : 0, { damping: 20, stiffness: 300 }),
    transform: [{ scale: withSpring(visible ? 1 : 0.5, { damping: 20, stiffness: 300 }) }],
  }))

  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          right: 16,
          bottom: 68, // 输入框上方
          zIndex: 10,
        },
        animatedStyle,
      ]}
      pointerEvents={visible ? 'auto' : 'none'}
    >
      <Pressable
        onPress={onPress}
        style={{
          width: 40,
          height: 40,
          borderRadius: 20,
          backgroundColor: '#fff',
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.12,
          shadowRadius: 6,
          elevation: 4,
        }}
      >
        <Ionicons name="chevron-down" size={20} color="#374151" />
        {unreadCount > 0 && (
          <View
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              backgroundColor: '#EF4444',
              borderRadius: 10,
              minWidth: 18,
              height: 18,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 4,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 10, fontWeight: '600' }}>
              {unreadCount > 99 ? '99+' : unreadCount}
            </Text>
          </View>
        )}
      </Pressable>
    </Animated.View>
  )
}
```

**Step 2: 在 ChatPanel 中集成**

在 ChatPanel 中添加：

```tsx
// State
const [showScrollBtn, setShowScrollBtn] = useState(false)
const [unreadCount, setUnreadCount] = useState(0)
const isNearBottom = useRef(true)

// Scroll handler on FlatList
const handleScroll = useCallback((e: any) => {
  const offsetY = e.nativeEvent.contentOffset.y
  const nearBottom = offsetY < 300
  isNearBottom.current = nearBottom
  setShowScrollBtn(!nearBottom)
  if (nearBottom) setUnreadCount(0)
}, [])

// Track unread when scrolled away
// In the existing messages.length useEffect, add:
if (!isNearBottom.current) {
  setUnreadCount(c => c + 1)
}
```

在 FlatList 上添加 `onScroll={handleScroll}` 和 `scrollEventThrottle={100}`。

在 FlatList 容器 `<View style={{ flex: 1 }}>` 内、`</FlatList>` 后面添加：

```tsx
<ScrollToBottomButton
  visible={showScrollBtn}
  unreadCount={unreadCount}
  onPress={() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true })
    setShowScrollBtn(false)
    setUnreadCount(0)
  }}
/>
```

**Step 3: 验证**

- 上滑浏览历史消息 → 出现 ↓ 按钮
- 新消息到达时如果在上面 → badge 数字增加
- 点击 ↓ → 平滑滚回底部，按钮消失
- 手动滑回底部 → 按钮消失，计数清零

**Step 4: Commit**

```bash
git add src/components/chat/ScrollToBottomButton.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: 添加回到最新悬浮按钮，支持未读计数"
```

---

### Task 4: 流式完成 crossfade (P1)

**Files:**
- Modify: `src/store/chat-store.ts`
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 在 chat-store 中添加 streamingFinishing 状态**

在 `ChatStore` 类型中添加：
```ts
streamingFinishing: boolean
```

初始值 `false`。

在 `onDone` 回调中，先设置 `streamingFinishing: true`，延迟 250ms 后再执行现有的最终 `set()`：

```ts
onDone: (_messageId) => {
  flushBuffer()
  const { streamingText, streamingContents, context } = get()

  const assistantMessage: ChatMessage = {
    id: _messageId,
    role: 'assistant',
    content: [
      ...(streamingText ? [{ type: 'text' as const, text: streamingText }] : []),
      ...streamingContents,
    ],
    timestamp: Date.now(),
  }

  // Phase 1: add message to list, mark finishing
  set((s) => ({
    messages: [...s.messages, assistantMessage],
    streamingFinishing: true,
    isStreaming: false,
    _cancelStream: null,
  }))

  persist(assistantMessage)

  // Phase 2: clear streaming state after crossfade
  setTimeout(() => {
    set({
      streamingFinishing: false,
      streamingText: '',
      streamingContents: [],
    })
  }, 250)

  if (context) set({ context: null })
},
```

**Step 2: 在 ChatPanel 中使用 streamingFinishing**

从 store 解构出 `streamingFinishing`。

将 ListHeaderComponent 中的流式消息显示条件改为：

```tsx
{(isStreaming || streamingFinishing) && (streamingText || streamingContents.length > 0) && (
  <Animated.View style={{ opacity: streamingFinishing ? 0 : 1 }}>
    <ChatMessageItem ... />
  </Animated.View>
)}
```

注意：`streamingFinishing` 为 true 时隐藏 ListHeader 中的流式消息（因为同样的消息已经在 data 列表中了，靠 ChatMessageItem 自身的 fade-in 动画展示入场）。

**Step 3: 验证**

触发流式回复，观察结束时：
- 没有闪跳或重复显示
- 消息平滑地从流式区域过渡到正式列表

**Step 4: Commit**

```bash
git add src/store/chat-store.ts src/components/chat/ChatPanel.tsx
git commit -m "feat: 流式完成 crossfade，消除结束时的视觉闪跳"
```

---

### Task 5: 消息入场方向感 (P1)

**Files:**
- Modify: `src/components/chat/ChatMessageItem.tsx`

**Step 1: 根据角色设置不同的入场动画方向**

替换现有的动画初始化逻辑：

```tsx
// Entry animation: direction based on role
const isRecent = Date.now() - message.timestamp < 2000

const opacity = useSharedValue(isRecent ? 0 : 1)
const translateX = useSharedValue(
  isRecent ? (isUser ? 30 : isSystem ? 0 : -30) : 0
)
const translateY = useSharedValue(
  isRecent && isSystem ? -8 : 0
)

useEffect(() => {
  if (isRecent) {
    opacity.value = withTiming(1, { duration: ENTER_DURATION, easing: ENTER_EASING })
    translateX.value = withTiming(0, { duration: ENTER_DURATION, easing: ENTER_EASING })
    translateY.value = withTiming(0, { duration: ENTER_DURATION, easing: ENTER_EASING })
  }
}, [])

const animatedStyle = useAnimatedStyle(() => ({
  opacity: opacity.value,
  transform: [{ translateX: translateX.value }, { translateY: translateY.value }],
}))
```

注意：将 `isRecent` 的判断移到 `useSharedValue` 之前（hook 调用顺序不变），用来设置初始值。

**Step 2: 验证**

- 发送消息 → 从右侧滑入
- AI 回复 → 从左侧滑入
- 系统消息 → 从上方淡入

**Step 3: Commit**

```bash
git add src/components/chat/ChatMessageItem.tsx
git commit -m "feat: 消息入场动画根据角色区分方向（用户右滑、AI左滑、系统上淡）"
```

---

### Task 6: 发送按钮微动画 (P1)

**Files:**
- Modify: `src/components/chat/ChatInput.tsx`

**Step 1: 添加 Reanimated 导入和发送按钮动画**

在 ChatInput.tsx 顶部添加 Reanimated 导入：
```tsx
import Animated, { useSharedValue, useAnimatedStyle, withSpring, withTiming } from 'react-native-reanimated'
```

在组件内部添加：
```tsx
const sendBtnScale = useSharedValue(0)
const sendBtnOpacity = useSharedValue(0)

useEffect(() => {
  if (hasText && !voiceMode) {
    sendBtnScale.value = withSpring(1, { damping: 15, stiffness: 300 })
    sendBtnOpacity.value = withTiming(1, { duration: 150 })
  } else {
    sendBtnScale.value = withTiming(0.8, { duration: 120 })
    sendBtnOpacity.value = withTiming(0, { duration: 120 })
  }
}, [hasText, voiceMode])

const sendBtnStyle = useAnimatedStyle(() => ({
  transform: [{ scale: sendBtnScale.value }],
  opacity: sendBtnOpacity.value,
}))
```

**Step 2: 替换发送按钮为 Animated.View 包裹**

将原来的发送 `<Pressable>` 包裹在 `<Animated.View style={sendBtnStyle}>` 中。同时让发送按钮始终渲染（不使用条件渲染），但在不可见时设置 `pointerEvents="none"`：

将现有的 `{hasText && !voiceMode ? ( ... ) : ( ... )}` 三元改为始终渲染两部分，用 opacity/scale 控制显隐。

```tsx
{/* Send button (always mounted, animated) */}
<Animated.View style={sendBtnStyle} pointerEvents={hasText && !voiceMode ? 'auto' : 'none'}>
  <Pressable
    onPress={handleSend}
    className="w-8 h-8 items-center justify-center rounded-full bg-chat-user"
  >
    <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
  </Pressable>
</Animated.View>

{/* Voice + Plus buttons (hidden when send visible) */}
{(!hasText || voiceMode) && (
  <>
    <Pressable ... />  {/* Voice */}
    <Pressable ... />  {/* Plus */}
  </>
)}
```

**Step 3: 验证**

- 输入文字 → 发送按钮弹入
- 清空文字 → 发送按钮缩小淡出
- 按发送 → 正常发送

**Step 4: Commit**

```bash
git add src/components/chat/ChatInput.tsx
git commit -m "feat: 发送按钮 scale+fade 出入场动画"
```

---

### Task 7: Haptic Feedback (P1)

**Files:**
- Modify: `src/components/chat/ChatInput.tsx`

**Step 1: 添加 haptics 导入（lazy-load）**

在 ChatInput.tsx 顶部：

```tsx
let Haptics: typeof import('expo-haptics') | null = null
try {
  Haptics = require('expo-haptics')
} catch {
  // Not available
}
```

**Step 2: 在录制操作中添加触觉反馈**

在 `startRecording` 中，`setIsRecording(true)` 后添加：
```tsx
Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
```

在 `onTouchMove` 的 `setIsCancelling` 处改为：
```tsx
onTouchMove={(e) => {
  const dy = touchStartY.current - e.nativeEvent.pageY
  const wasCancelling = isCancellingRef.current
  const nowCancelling = dy > 50
  setIsCancelling(nowCancelling)
  if (nowCancelling && !wasCancelling) {
    Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)
  } else if (!nowCancelling && wasCancelling) {
    Haptics?.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  }
}}
```

注意：需要在 `isCancellingRef` 的同步更新之前读取旧值，然后更新。当前已有 `useEffect` 同步 `isCancellingRef`，但 `onTouchMove` 中需要在 `setIsCancelling` 之前用 `isCancellingRef.current` 读取旧值。

**Step 3: 验证**

- 长按语音按钮 → 感受到中等震动
- 上滑超过阈值 → 感受到重震动
- 下滑回来 → 感受到轻震动

**Step 4: Commit**

```bash
git add src/components/chat/ChatInput.tsx
git commit -m "feat: 语音录制添加 haptic 触觉反馈"
```

---

### Task 8: 快捷回复点击反馈 + 延迟消失 (P1)

**Files:**
- Modify: `src/components/chat/QuickReplies.tsx`

**Step 1: 添加选中状态和延迟逻辑**

重构 `QuickReplies` 组件，添加 `selectedIndex` 状态：

```tsx
export function QuickReplies({ replies, onPress }: Props) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null)
  const groupOpacity = useSharedValue(1)

  if (replies.length === 0) return null

  const handlePress = (reply: QuickReply, index: number) => {
    if (selectedIndex !== null) return // prevent double tap
    setSelectedIndex(index)
    groupOpacity.value = withTiming(0, { duration: 250 })
    setTimeout(() => onPress(reply), 300)
  }

  const groupStyle = useAnimatedStyle(() => ({
    opacity: groupOpacity.value,
  }))

  return (
    <Animated.View style={groupStyle}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 8 }}
      >
        {replies.map((reply, index) => (
          <AnimatedReply
            key={reply.text}
            reply={reply}
            index={index}
            onPress={() => handlePress(reply, index)}
            isSelected={selectedIndex === index}
            isDimmed={selectedIndex !== null && selectedIndex !== index}
          />
        ))}
      </ScrollView>
    </Animated.View>
  )
}
```

**Step 2: 更新 AnimatedReply 组件**

添加 `isSelected` 和 `isDimmed` props：

```tsx
function AnimatedReply({
  reply, index, onPress, isSelected, isDimmed,
}: {
  reply: QuickReply; index: number; onPress: () => void;
  isSelected?: boolean; isDimmed?: boolean
}) {
  const opacity = useSharedValue(0)
  const translateX = useSharedValue(30)
  const btnScale = useSharedValue(1)
  const btnOpacity = useSharedValue(1)

  useEffect(() => {
    const delay = index * STAGGER_DELAY
    opacity.value = withDelay(delay, withTiming(1, { duration: SLIDE_DURATION, easing: EASING }))
    translateX.value = withDelay(delay, withTiming(0, { duration: SLIDE_DURATION, easing: EASING }))
  }, [])

  useEffect(() => {
    if (isSelected) {
      btnScale.value = withSpring(1.05, { damping: 10, stiffness: 400 })
    }
    if (isDimmed) {
      btnOpacity.value = withTiming(0.3, { duration: 150 })
    }
  }, [isSelected, isDimmed])

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value * btnOpacity.value,
    transform: [{ translateX: translateX.value }, { scale: btnScale.value }],
  }))

  // ... rest same as before, using style
}
```

需要添加 `withSpring` 到 imports。添加 `useState` 到 React imports。

**Step 3: 验证**

- 点击快捷回复 → 被选中的弹一下高亮，其他变暗
- 300ms 后整组淡出，消息发出

**Step 4: Commit**

```bash
git add src/components/chat/QuickReplies.tsx
git commit -m "feat: 快捷回复点击反馈（选中弹跳+整组延迟淡出）"
```

---

### Task 9: 上拉加载弹性手感 (P2)

**Files:**
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 用 Animated 替换 listFooter**

将 `listFooter` 从 `useMemo` 改为使用 Reanimated 动画：

```tsx
const footerHeight = useSharedValue(16)
const footerOpacity = useSharedValue(0)

useEffect(() => {
  if (isLoadingHistory) {
    footerHeight.value = withSpring(56, { damping: 15, stiffness: 200 })
    footerOpacity.value = withTiming(1, { duration: 200 })
  } else {
    footerHeight.value = withSpring(16, { damping: 20, stiffness: 250 })
    footerOpacity.value = withTiming(0, { duration: 150 })
  }
}, [isLoadingHistory])

const footerStyle = useAnimatedStyle(() => ({
  height: footerHeight.value,
  alignItems: 'center' as const,
  justifyContent: 'center' as const,
  overflow: 'hidden' as const,
}))

const listFooter = useMemo(() => {
  if (!hasMoreHistory && messages.length > PAGE_SIZE) {
    return (
      <View style={{ paddingVertical: 16, alignItems: 'center' }}>
        <Text style={{ fontSize: 12, color: '#999' }}>— {t('chat.noMoreHistory', '没有更多消息了')} —</Text>
      </View>
    )
  }
  return (
    <Animated.View style={footerStyle}>
      <Animated.View style={{ opacity: footerOpacity }}>
        <ActivityIndicator size="small" color="#999" />
      </Animated.View>
    </Animated.View>
  )
}, [hasMoreHistory, messages.length, t, footerStyle, footerOpacity])
```

**Step 2: 验证**

- 上拉到顶部 → 加载区域弹性展开
- 加载完成 → 弹性收缩

**Step 3: Commit**

```bash
git add src/components/chat/ChatPanel.tsx
git commit -m "feat: 上拉加载弹性展开/收缩动画"
```

---

### Task 10: 输入框高度缓动 (P2)

**Files:**
- Modify: `src/components/chat/ChatInput.tsx`

**Step 1: 添加高度动画**

在 ChatInput 组件中（已在 Task 6 添加了 Reanimated 导入）添加：

```tsx
const inputHeight = useSharedValue(44)

const handleContentSizeChange = useCallback((e: any) => {
  const h = Math.min(Math.max(e.nativeEvent.contentSize.height + 20, 44), 100)
  inputHeight.value = withTiming(h, { duration: 120 })
}, [])

const inputContainerStyle = useAnimatedStyle(() => ({
  minHeight: inputHeight.value,
  maxHeight: 100,
}))
```

**Step 2: 应用到 TextInput 容器**

将 `<View className="flex-1 justify-center min-h-[44px] max-h-[100px]">` 改为：

```tsx
<Animated.View style={[{ flex: 1, justifyContent: 'center' }, inputContainerStyle]}>
```

在 TextInput 上添加 `onContentSizeChange={handleContentSizeChange}`。

**Step 3: 验证**

- 输入多行文字 → 输入框平滑变高
- 删除文字 → 平滑收缩

**Step 4: Commit**

```bash
git add src/components/chat/ChatInput.tsx
git commit -m "feat: 输入框多行高度变化缓动动画"
```

---

### Task 11: Feedback 展开动画 (P2)

**Files:**
- Modify: `src/components/chat/FeedbackButtons.tsx`

**Step 1: 添加 Reanimated 导入和展开动画**

```tsx
import Animated, {
  useSharedValue, useAnimatedStyle, withTiming, withDelay, Easing,
} from 'react-native-reanimated'
```

**Step 2: 重构 expanded 状态渲染**

将 `state === 'expanded'` 的块改为使用动画：

```tsx
// 在组件内部添加
const expandHeight = useSharedValue(0)
const expandOpacity = useSharedValue(0)
const REASON_HEIGHT = 32 // 每个原因选项的估算高度
const REASON_GAP = 4

useEffect(() => {
  if (state === 'expanded') {
    const totalHeight = NEGATIVE_REASONS.length * REASON_HEIGHT + (NEGATIVE_REASONS.length - 1) * REASON_GAP + 8
    expandHeight.value = withTiming(totalHeight, { duration: 200, easing: Easing.out(Easing.cubic) })
    expandOpacity.value = withTiming(1, { duration: 200 })
  } else if (state === 'negative') {
    expandHeight.value = withTiming(0, { duration: 150 })
    expandOpacity.value = withTiming(0, { duration: 150 })
  }
}, [state])

const expandStyle = useAnimatedStyle(() => ({
  height: expandHeight.value,
  opacity: expandOpacity.value,
  overflow: 'hidden' as const,
}))
```

将 `state === 'expanded'` 的 JSX 改为：

```tsx
if (state === 'expanded' || (state === 'negative' && expandHeight.value > 0)) {
  return (
    <View>
      <Animated.View style={[{ marginTop: 8, gap: 4 }, expandStyle]}>
        {NEGATIVE_REASONS.map((reason, index) => (
          <Animated.View
            key={reason}
            style={{
              opacity: withDelay(index * 50, withTiming(1, { duration: 150 })),
            }}
          >
            <Pressable
              onPress={() => {
                onFeedback?.(messageId, 'negative', reason)
                setState('negative')
              }}
              className="bg-gray-50 rounded-lg px-3 py-1.5"
            >
              <Text className="text-xs text-gray-600">
                {t(`chat.feedback.reasons.${reason}`)}
              </Text>
            </Pressable>
          </Animated.View>
        ))}
      </Animated.View>
      {state === 'negative' && (
        <View className="flex-row items-center gap-x-1 mt-1">
          <Ionicons name="thumbs-down" size={12} color="#9CA3AF" />
          <Text className="text-xs text-gray-400">{t('chat.feedback.notHelpful')}</Text>
        </View>
      )}
    </View>
  )
}
```

**Step 3: 验证**

- 点击 thumbs-down → 原因列表动画展开，逐项淡入
- 选择原因 → 列表动画收缩

**Step 4: Commit**

```bash
git add src/components/chat/FeedbackButtons.tsx
git commit -m "feat: Feedback 负面原因展开/收缩动画"
```

---

### Task 12: 最终验证和提交

**Step 1: 运行 TypeScript 检查**

Run: `npx tsc --noEmit`
Expected: 无错误

**Step 2: 完整交互测试**

在模拟器中逐项验证全部 12 个改进点：

- [ ] 停止生成悬浮不遮挡
- [ ] 流式滚动流畅无卡顿
- [ ] 回到最新按钮出现/消失/badge
- [ ] 流式完成无闪跳
- [ ] 用户消息右滑入、AI 消息左滑入
- [ ] 发送按钮弹入弹出
- [ ] 语音录制 haptic 反馈
- [ ] 快捷回复选中弹跳 + 延迟淡出
- [ ] 上拉加载弹性手感
- [ ] 输入框高度缓动
- [ ] Feedback 展开动画

**Step 3: 最终 Commit**

```bash
git add -A
git commit -m "feat: 聊天交互体验打磨 — 12 项动画与交互优化"
```
