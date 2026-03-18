# Chat Interaction Polish Design

> 聊天体验交互打磨设计文档 — 2026-03-18

## 一、流式回复体验

### 1. 停止生成按钮悬浮定位

**现状：** 按钮在 ListHeaderComponent 里随消息滚动，会被输入框遮挡。

**方案：** 将"停止生成"从列表中移出，使用 absolute 定位悬浮在输入框正上方。

```
┌─────────────────────────────┐
│         消息列表             │
│  ...                        │
│  [流式消息内容]              │
│                             │
│      ┌──────────────┐       │  ← absolute, bottom: 输入框高度 + 8
│      │  停止生成     │       │
│      └──────────────┘       │
├─────────────────────────────┤
│  📷  输入消息...    🎙  ➕  │
└─────────────────────────────┘
```

- 半透明背景 `bg-white/90` + `backdrop-blur` 效果（iOS）
- 出现/消失用 `withTiming` fade + translateY 动画（从下往上浮入）
- `pointerEvents="box-none"` 不阻挡列表滚动

### 2. 流式滚动节流

**现状：** 每次 `streamingText` 变化都调 `scrollToOffset`，高频调用。

**方案：** 用 throttle 控制滚动频率，每 200ms 最多触发一次。

```ts
const throttledScroll = useRef(
  throttle(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false })
  }, 200)
).current

useEffect(() => {
  if (isStreaming) throttledScroll()
}, [isStreaming, streamingText, streamingContents.length])
```

### 3. 流式完成 crossfade

**现状：** 流式结束时消息从 ListHeader 跳到 data，视觉闪跳。

**方案：** 流式完成后保持 ListHeader 中的消息不变 200ms，等新 data item 的入场动画完成后再隐藏。

- 新增 `streamingFinishing` 状态，标记 200ms 过渡期
- 过渡期内 ListHeader 中的流式消息 opacity 从 1 → 0
- data 中新消息正常 fade-in，视觉上是无缝过渡

---

## 二、消息列表交互

### 4. "回到最新"悬浮按钮

**方案：** 监听 FlatList 的 `onScroll`，当 `contentOffset.y > 300` 时显示悬浮按钮。

```
视觉效果：
┌─────────────────────┐
│    历史消息...       │
│                     │
│              ┌───┐  │
│              │ ↓ │  │  ← 圆形按钮，右下角
│              │ 3 │  │  ← 可选：未读计数 badge
│              └───┘  │
├─────────────────────┤
│  输入框              │
└─────────────────────┘
```

- 按钮样式：40x40 圆形，白色背景 + shadow，↓ 箭头图标
- 出现/消失：scale + fade 动画（withSpring）
- 点击：`scrollToOffset({ offset: 0, animated: true })`
- 新消息到达时自动显示 badge 计数

### 5. 消息入场方向感

**现状：** 所有消息都是 slide-up。

**方案：** 根据消息角色区分入场方向：

| 角色 | 动画 |
|------|------|
| user | translateX: 30 → 0（从右滑入）+ fade-in |
| assistant | translateX: -30 → 0（从左滑入）+ fade-in |
| system | translateY: -8 → 0（从上淡入）+ fade-in |

修改 `ChatMessageItem.tsx` 中的 `useSharedValue` 初始值和动画方向。

### 6. 上拉加载弹性手感

**现状：** 顶部显示 ActivityIndicator，没有拉动反馈。

**方案：** 在 ListFooterComponent（inverted 后视觉顶部）加载时增加回弹效果：

- 加载开始时 footer 高度用 `withSpring` 从 0 → 50 展开
- 加载完成后 `withSpring` 收回到 0
- ActivityIndicator 加 rotation 动画增加活力感

---

## 三、输入区交互

### 7. 发送按钮微动画

**现状：** 发送按钮突然出现/消失。

**方案：** 用 `LayoutAnimation` 或 Reanimated 实现：

- 出现：scale 0 → 1 + opacity 0 → 1，withSpring（duration ~200ms）
- 消失：scale 1 → 0.8 + opacity 1 → 0，withTiming（duration ~150ms）
- 按下发送时：scale 1 → 0.85 → 1 弹跳反馈

### 8. 输入框高度缓动

**现状：** 多行输入时高度瞬变。

**方案：**

- 用 `onContentSizeChange` 获取 TextInput 内容高度
- 用 `useSharedValue` + `withTiming(height, { duration: 120 })` 平滑过渡
- 最小高度 44px，最大高度 100px（已有 max-h-[100px]）
- 列表通过 `animatedBottomStyle` 自动适配

### 9. 语音录制 Haptic Feedback

**现状：** 无触觉反馈。

**方案：** 使用 `expo-haptics`：

```ts
import * as Haptics from 'expo-haptics'

// 开始录制
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)

// 进入取消区域
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy)

// 离开取消区域（回到发送）
Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
```

- 需安装 `expo-haptics`（Expo 内置，不需要 dev build）
- lazy-load 防止在不支持的环境报错

---

## 四、快捷回复与反馈

### 10. 快捷回复点击反馈

**现状：** 点击后直接消失。

**方案：**

1. 点击时，被选中的按钮 scale 1 → 1.05 → 1 弹跳 + 背景变为 primary 色
2. 同时其他按钮 opacity → 0.3
3. 延迟 300ms 后整组 fade-out（见 #11）

### 11. 快捷回复延迟消失

**现状：** 点击后立刻 `clearQuickReplies()`。

**方案：**

- 点击后先设置 `selectedReply` 状态，触发选中视觉反馈
- 300ms 后再调用 `handleQuickReply`（发送消息 + 清空）
- 期间整组按钮 fade-out（opacity 1 → 0, duration 250ms）

### 12. Feedback 展开动画

**现状：** 负面原因列表瞬间出现。

**方案：**

- 用 Reanimated `useAnimatedStyle` 控制容器高度
- 展开：height 0 → auto（先测量内容高度）+ opacity 0 → 1
- 每个原因选项交错 fade-in（stagger 50ms），与 QuickReplies 风格一致
- 收起（选择原因后）：height → 0 + fade-out

---

## 实施优先级

| 优先级 | 编号 | 改进项 | 影响 | 复杂度 |
|--------|------|--------|------|--------|
| P0 | 1 | 停止生成悬浮定位 | 高 — 当前遮挡消息 | 低 |
| P0 | 2 | 流式滚动节流 | 高 — 性能 | 低 |
| P0 | 4 | 回到最新按钮 | 高 — 核心导航 | 中 |
| P1 | 3 | 流式完成 crossfade | 中 — 视觉连贯 | 中 |
| P1 | 5 | 消息入场方向感 | 中 — 体验质感 | 低 |
| P1 | 7 | 发送按钮动画 | 中 — 输入反馈 | 低 |
| P1 | 9 | Haptic feedback | 中 — 触觉质感 | 低 |
| P1 | 10+11 | 快捷回复点击反馈 | 中 — 操作确认感 | 中 |
| P2 | 6 | 上拉加载弹性 | 低 — 锦上添花 | 低 |
| P2 | 8 | 输入框高度缓动 | 低 — 细节打磨 | 中 |
| P2 | 12 | Feedback 展开动画 | 低 — 细节打磨 | 中 |

## 依赖

- `expo-haptics`：#9 语音 haptic feedback（需安装）
- 无其他新依赖
