# 键盘动画统一底部面板 设计方案

## 问题

1. 键盘收起时 paddingBottom 跳变，动画生硬
2. 点击加号按钮键盘弹起/收起无过渡动画
3. 加号面板和键盘之间切换硬切，无衔接动画

根因：缺少统一的底部面板高度管理。键盘用 `useAnimatedKeyboard`，PlusPanel 用条件渲染，两者不协调。

## 方案

### 核心架构

引入一个 `bottomHeight` SharedValue，不管当前显示的是键盘还是 PlusPanel，都由这一个值驱动底部面板容器的高度。

### 状态模型

```ts
type BottomPanel = 'none' | 'keyboard' | 'plus'

const bottomHeight = useSharedValue(0)
const lastKeyboardHeight = useRef(280)
const activePanel = useRef<BottomPanel>('none')
```

### 切换流程

| 动作 | 触发 | bottomHeight 变化 |
|------|------|------------------|
| 点击输入框 | keyboardWillShow | withTiming(kbH - tabBar, 250ms) |
| 点击空白收起 | keyboardWillHide + activePanel=none | withTiming(0, 250ms) |
| 点击 + 按钮 | 记高度 → dismiss keyboard → show plus | 保持不变（等高） |
| plus 状态点输入框 | hide plus → focus → keyboardWillShow | 保持不变（等高） |
| plus 状态点空白 | hide plus | withTiming(0, 250ms) |

关键：点击 + 时 keyboardWillHide 会触发，但 handler 判断 activePanel === 'plus' 后跳过归零。

### 组件结构

```
chat.tsx（纯壳，不管键盘）
  └─ ChatPanel
       ├─ FlatList（消息列表）
       ├─ ChatInput（输入栏）
       └─ Animated.View（统一底部面板容器，height = bottomHeight）
            └─ PlusPanel（activePanel === 'plus' 时显示，flex: 1 填满）
```

chat.tsx 移除 useAnimatedKeyboard，变回普通 View。

### PlusPanel 高度策略

始终等于上次键盘高度（lastKeyboardHeight - tabBarTotal），切换时零跳动。

### 键盘监听

iOS 用 `keyboardWillShow` / `keyboardWillHide`（动画开始前拿到目标高度）。
Android 暂用 `keyboardDidShow` / `keyboardDidHide`，后续可用 react-native-keyboard-controller 补逐帧回调。

### 边界处理

1. 首次未弹键盘：lastKeyboardHeight 默认 280
2. 快速连续切换：withTiming 自动打断前一个动画
3. 键盘高度变化（切输入法）：每次 keyboardWillShow 更新
4. 点击消息区关闭 PlusPanel：FlatList 外包 Pressable 处理

### Tab bar 处理

```ts
const tabBarTotal = 49 + insets.bottom
const adjustedHeight = keyboardHeight - tabBarTotal
```
