# 聊天页面交互增强 V2 设计文档

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**目标：** 补齐聊天页面的交互缺陷、缺失功能、视觉细节和产品特色功能，将聊天体验提升到可用级别。

**架构原则：** 最小改动、复用现有组件体系、YAGNI、不引入新依赖。

---

## P0 — 必须修复

### A1. 发送按钮防重复点击

**问题：** 快速连按发送按钮，同一句话会发出两次，第二次还会取消第一次的流式回复。

**方案：**
- `ChatPanel` 将 `disabled={isStreaming}` 传给 `ChatInput`（当前写死 `false`）
- `ChatInput` 内部加 `useRef<boolean>` 防抖锁，`handleSend` 中设锁、200ms 后解锁
- `disabled` 或锁定时发送按钮 `opacity: 0.5` + `pointerEvents: 'none'`

**改动文件：**
- `src/components/chat/ChatPanel.tsx` — `disabled={isStreaming}` 传入
- `src/components/chat/ChatInput.tsx` — 加防抖锁逻辑

---

### A2. 欢迎消息快速展示

**问题：** 打开聊天页等 1.5s 空白才出现欢迎语，体感慢。

**方案：**
- 延迟从 1.5s 缩短到 500ms
- 等待期间显示 `TypingIndicator`（三个点跳动）
- 加 `showWelcomeTyping` 状态控制：初始化完成 + 无历史 → 立即显示 typing → 500ms 后替换为欢迎消息

**改动文件：**
- `src/components/chat/ChatPanel.tsx` — 修改欢迎逻辑，加 typing 过渡状态

---

### A5. 移除无功能历史按钮

**问题：** 右上角历史图标点了没反应，用户困惑。

**方案：** 直接移除按钮，等有多会话需求再加。

**改动文件：**
- `app/chat.tsx` — 删除 header 右侧历史图标

---

### B7. 消息发送失败重试

**问题：** 发消息出错时没有任何提示，消息消失。

**方案：**
- `ChatMessage` 类型增加可选字段 `status?: 'sending' | 'sent' | 'failed'`
- 用户发送时 `status: 'sending'`，流式开始后改 `sent`，出错改 `failed`
- `ChatMessageItem` 渲染 `failed` 状态：气泡右侧显示红色感叹号图标
- 点击感叹号调用 `retryMessage(messageId)` 重新发送
- `chat-store` 新增 `retryMessage` action：找到该消息重新走 `sendMessage` 流程

**改动文件：**
- `src/types/chat.ts` — ChatMessage 加 `status` 字段
- `src/store/chat-store.ts` — sendMessage 加状态变更 + retryMessage action
- `src/components/chat/ChatMessageItem.tsx` — 渲染失败状态 + 重试按钮
- `src/components/chat/ChatPanel.tsx` — 传递 onRetry 回调

---

## P1 — 重要体验提升

### A3. 图片发送状态反馈

**问题：** 选图后直接出现在聊天里，没有 loading，没有失败提示。

**方案：**
- 复用 B7 的 `status` 字段，图片消息也走 `sending → sent → failed` 状态
- `ImageBubble` 组件在 `sending` 状态时覆盖一层半透明遮罩 + 小圆形 ActivityIndicator
- `failed` 状态同样显示红色感叹号
- mock 阶段用 `setTimeout(800ms)` 模拟上传延迟

**改动文件：**
- `src/store/chat-store.ts` — sendImage 加状态变更
- `src/components/chat/ImageBubble.tsx` — 渲染 sending/failed 状态

---

### A4. Feedback 数据持久化

**问题：** 点赞点踩按钮点了 UI 变了，但数据没存下来。

**方案：**
- `chat-storage.ts` 新增 `feedback` 表：`(messageId TEXT PK, type TEXT, reason TEXT, timestamp INTEGER)`
- `chat-store` 新增 `submitFeedback(messageId, type, reason?)` action，写入 SQLite
- `ChatPanel` 将 `submitFeedback` 传给 `ChatMessageItem` → `FeedbackButtons`

**改动文件：**
- `src/services/chat-storage.ts` — 新增 feedback 表 + saveFeedback 方法
- `src/store/chat-store.ts` — 新增 submitFeedback action
- `src/components/chat/ChatPanel.tsx` — 传递 onFeedback
- `src/components/chat/ChatMessageItem.tsx` — 透传 onFeedback
- `src/components/chat/FeedbackButtons.tsx` — 确认 onFeedback 调用正确

---

### B6. 长按消息菜单

**问题：** 长按消息没有任何反应，缺少复制、删除、重新生成功能。

**方案：**
- 新建 `MessageActionMenu` 组件，用 React Native 的 `Modal` + 绝对定位实现
- 长按消息 → 获取气泡位置（`onLayout` / `measure`）→ 在气泡上方或下方弹出菜单
- 菜单项：
  - **复制文本** — `Clipboard.setStringAsync(text)`，所有消息可用
  - **重新生成** — 仅 AI 消息，重新发送上一条用户消息
  - **删除** — 从列表和 DB 中删除该消息
- 触觉反馈：长按触发时 `Haptics.impactAsync(Medium)`
- 菜单外点击关闭

**改动文件：**
- 新建 `src/components/chat/MessageActionMenu.tsx`
- `src/components/chat/ChatMessageItem.tsx` — 包裹 `Pressable` 加 `onLongPress`
- `src/components/chat/ChatPanel.tsx` — 管理菜单状态 + 渲染 Menu
- `src/store/chat-store.ts` — 新增 `deleteMessage` + `regenerateMessage` action
- `src/services/chat-storage.ts` — 新增 `deleteMessage` 方法

---

### B8. 网络状态提示

**问题：** 断网时用户不知道，继续发消息无响应。

**方案：**
- 新建 `NetworkBanner` 组件
- 使用 React Native 内置 `NetInfo`（`@react-native-community/netinfo`）监听网络状态
- 断网时在聊天列表顶部（header 下方）显示红色横条："网络连接已断开"
- 恢复连接后横条自动收起（withTiming 高度动画）
- 如果项目不想加新依赖，退而使用 `fetch` 心跳检测

**改动文件：**
- 新建 `src/components/chat/NetworkBanner.tsx`
- `src/components/chat/ChatPanel.tsx` — 在列表上方渲染 NetworkBanner
- `package.json` — 可能需要加 `@react-native-community/netinfo`

---

### B9. 输入框上下文 placeholder

**问题：** 从商品页带着上下文进入聊天，输入框 placeholder 还是通用的"输入消息..."。

**方案：**
- `ChatInput` 新增可选 prop `contextHint?: string`
- 有 `contextHint` 时 placeholder 显示为该值，否则用默认
- `ChatPanel` 根据 `context` 生成 hint：
  - `product_detail` → `关于 ${context.productName} 提问...`
  - `order` → `关于订单 ${context.orderNo} 提问...`
  - 其他类型保持默认

**改动文件：**
- `src/components/chat/ChatInput.tsx` — 新增 `contextHint` prop
- `src/components/chat/ChatPanel.tsx` — 根据 context 计算 hint 并传入

---

### C10. 消息时间戳

**问题：** 看不到每条消息的发送时间。

**方案：**
- 在消息气泡下方显示小灰字时间，格式 `HH:mm`
- 优化：同一分钟内连续同角色消息，只在最后一条显示时间
- 判断逻辑在 `ChatPanel` 的 `renderItem` 中完成，传 `showTimestamp` prop

**改动文件：**
- `src/components/chat/ChatMessageItem.tsx` — 新增 `showTimestamp` prop + 时间渲染
- `src/components/chat/ChatPanel.tsx` — renderItem 中计算是否显示时间

---

### C11. 日期分隔线

**问题：** 消息多了分不清日期。

**方案：**
- 新建 `DateSeparator` 组件：居中灰色小字，样式同系统消息
- 显示规则：
  - 今天 → "今天"
  - 昨天 → "昨天"
  - 本年 → "3月15日"
  - 跨年 → "2025年12月1日"
- 在 FlatList 数据中插入分隔项，或在 `renderItem` 中判断前后消息日期差异
- 推荐后者（不改数据源），通过 `showDateSeparator?: string` prop 传入

**改动文件：**
- 新建 `src/components/chat/DateSeparator.tsx`
- `src/components/chat/ChatPanel.tsx` — renderItem 中计算日期分隔
- `src/components/chat/ChatMessageItem.tsx` — 渲染 DateSeparator（或独立渲染）

---

## P2 — 锦上添花

### C12. 长文本展开收起

**问题：** AI 回复很长时占满整个屏幕。

**方案：**
- 文本超过 5 行（约 120 字符 × 5）时折叠，显示"展开全文"
- 使用 `Text` 的 `numberOfLines={5}` + `onTextLayout` 检测是否被截断
- 点击"展开全文"移除行数限制，按钮变为"收起"
- 展开/收起用 `LayoutAnimation` 过渡

**改动文件：**
- `src/components/chat/ChatMessageItem.tsx` — 文本渲染加折叠逻辑

---

### C13. 图片加载骨架屏

**问题：** 图片加载过程中空白，突然跳出来。

**方案：**
- `ImageBubble` 中用 `Image.onLoadStart` / `onLoad` 控制状态
- 加载中显示灰色圆角矩形（同气泡尺寸）+ shimmer 动画
- 加载完成后 `withTiming(opacity, 0→1, 300ms)` 淡入
- shimmer 可以用 `LinearGradient` + `translateX` 动画实现，或简单用 `ActivityIndicator`

**改动文件：**
- `src/components/chat/ImageBubble.tsx` — 加 loading 状态 + 骨架占位

---

### D14. ChatBottomSheet 路由接入

**问题：** `ChatBottomSheet` 组件已实现但商品页没有入口。

**方案：**
- 商品详情页底部加悬浮"问一问"按钮（FAB 样式）
- 点击后展开 `ChatBottomSheet`，传入当前商品 context
- 底部按钮用 `Animated.View` 做入场弹性动画

**改动文件：**
- 商品详情页（需确认路由文件位置）— 加 FAB 按钮 + ChatBottomSheet 渲染
- `src/components/chat/ChatBottomSheet.tsx` — 确认 props 接口无误

---

### D15. 消息搜索

**问题：** 历史消息多了找不到之前聊过的内容。

**方案：**
- 聊天页 header 加搜索图标（替代之前移除的历史图标位置）
- 点击后顶部展开搜索输入框（动画下推列表）
- 调用 `chat-storage` 的 SQL LIKE 查询：`WHERE content LIKE '%keyword%'`
- 搜索结果高亮显示匹配文本，点击结果跳转到该消息位置
- 防抖 300ms 避免频繁查询

**改动文件：**
- 新建 `src/components/chat/ChatSearch.tsx`
- `src/services/chat-storage.ts` — 新增 `searchMessages(keyword)` 方法
- `app/chat.tsx` — header 搜索图标
- `src/components/chat/ChatPanel.tsx` — 搜索状态管理 + 结果列表

---

### D16. 上下文指示器

**问题：** 从商品页带上下文进来，用户看不出 AI 知道自己在聊哪个商品。

**方案：**
- 新建 `ContextBanner` 组件
- 在输入框上方（ChatInput 之上）显示一行小卡片：
  - 商品缩略图 + 名称 + 价格 + 关闭按钮
  - 点击跳回商品页，点关闭清除 context
- 有 `context` 时显示，无 context 时隐藏（withTiming 高度动画）

**改动文件：**
- 新建 `src/components/chat/ContextBanner.tsx`
- `src/components/chat/ChatPanel.tsx` — 在 ChatInput 上方渲染
- `src/store/chat-store.ts` — 新增 `clearContext` action

---

## 不新增的依赖（除 B8 可能需要 netinfo）

所有改动基于现有技术栈：React Native、Reanimated、expo-sqlite、Ionicons、i18next。

---

完整方案就是以上 16 项。你看这个设计文档 OK 吗？有要调整的地方吗？