# Cashop 对话式购物 Demo — 设计文档

> 日期：2026-03-17
> 基于：`cashop-fe-mobile/docs/plans/2026-03-16-conversational-shopping-design.md`

## 1. 项目定位

Cashop 对话式购物的**移动端交互原型**，用 mock 流式数据模拟完整的 AI 对话购物体验，覆盖全部 14 种卡片类型和场景唤起（Bottom Sheet）交互。面向产品/设计团队演示。

## 2. 设计决策

| 决策项 | 结论 | 理由 |
|--------|------|------|
| 目标 | 交互原型 | 完整展示对话体验，方便各方对齐认知 |
| 平台 | 仅 iOS/Android | 核心场景是移动端，高风险技术点可顺带验证 |
| 卡片类型 | 全部 14 种 | 完整覆盖所有场景 |
| 对话模拟 | 关键词匹配 + 流式模拟 | 离线可用，结构与真实 SSE 对齐，替换成本低 |
| 页面范围 | AI Tab + 商品详情页 | 验证场景唤起（Bottom Sheet）核心交互 |
| 欢迎体验 | 个性化版 | 展示"第一次 WOW 时刻"，实现成本低 |
| 样式 | NativeWind 4 + Tailwind CSS | 与主项目 Cashop 保持一致 |
| 国际化 | i18next，8 语言 | zh/en 完整，ja/de/fr/it/es/tr 占位 |

## 3. 技术栈

- **Expo 55** + React Native 0.83 + React 19（新架构默认开启）
- **Expo Router 5** — 文件系统路由，Tab 布局
- **Zustand 5** — 状态管理
- **NativeWind 4** + Tailwind CSS — 样式
- **React Native Reanimated 3** — 动画
- **React Native Gesture Handler** — 手势
- **@gorhom/bottom-sheet** — 场景唤起半屏弹窗
- **@shopify/flash-list** — 消息列表虚拟化（inverted）
- **i18next + react-i18next + expo-localization** — 国际化

## 4. 页面结构

```
app/
  _layout.tsx                # 根布局
  (tabs)/
    _layout.tsx              # 5 Tab 布局
    index.tsx                # 首页（占位）
    category.tsx             # 分类（占位）
    chat.tsx                 # AI 对话主页 ★
    cart.tsx                 # 购物车（占位）
    profile.tsx              # 我的（占位）
  product/
    [id].tsx                 # 商品详情页（简化版，含"问AI"入口）
```

**Tab 布局：**
```
[ 首页 ]  [ 分类 ]  [ 💬AI ]  [ 购物车 ]  [ 我的 ]
```

## 5. 对话核心架构

### 5.1 数据流

```
用户输入文本
    ↓
ChatStore.sendMessage(text)
    ↓
添加 user message 到 messages[]
    ↓
调用 StreamSimulator（mock SSE）
    ↓
逐字回调 onTextDelta → 累积到 streamingText（RAF 批量合并）
整块回调 onContentBlock → 追加到 streamingContents[]
回调 onQuickReplies → 设置 quickReplies[]
    ↓
onDone → 合并为完整 assistant message → 追加到 messages[]
```

### 5.2 Store 结构（Zustand）

```typescript
{
  messages: ChatMessage[]
  isStreaming: boolean
  streamingText: string
  streamingContents: ChatContent[]
  quickReplies: QuickReply[]
  context: ChatContext | null

  sendMessage / cancelStream / handleQuickReply
  confirmAction / cancelAction
  setContext / clearContext
}
```

### 5.3 流式消息渲染策略

- 历史消息：FlashList inverted 虚拟化渲染
- 正在流式输出的消息：**不参与 FlashList**，固定渲染在列表底部（sticky）
- 流式结束后（onDone），消息插入 FlashList，清空 streaming 状态

### 5.4 关键词匹配 Mock 引擎

10+ 个正则规则覆盖场景：
- nike/鞋/运动鞋 → 商品推荐
- 尺码/身高/体重 → 尺码推荐卡片
- 关税/税 → 关税计算卡片
- 物流/包裹/快递 → 多段物流卡片
- 加购/买 → 操作确认卡片
- 下单/支付 → 一键下单卡片
- SK-II/护肤 → 商品 + 关税 + 免责声明组合
- 搭配/穿搭 → Markdown 富文本
- 禁运/处方药 → 禁运品警告

流式模拟：CJK 30ms/字、英文 20ms/字，卡片整块输出。

## 6. 14 种卡片类型

### 文本类
1. **text** — 流式 Markdown（加粗/斜体/列表），流式中显示闪烁光标
2. **disclaimer** — 灰色小字免责声明
3. **system_notification** — 带色标系统通知（info/warning/error）

### 商品类
4. **product_card** — 商品图 + 名称 + 原价→到手价 + 渠道 + 到货时间 + 推荐理由 + 库存标签 + 操作按钮
5. **product_list** — 横向可滚动商品卡片组

### 操作类
6. **action_confirm** — 加购确认：商品名 + SKU + 价格 + 确认/取消
7. **checkout_card** — 一键下单：商品 + 地址 + 费用明细 + 倒计时 + 确认支付

### 物流订单类
8. **order_card** — 订单概要：订单号 + 状态 + 商品列表 + 总价
9. **logistics_card** — 多段物流 timeline：采购→发货→运输→清关→配送

### 跨境专属类
10. **duty_calculator** — 关税计算：品类 + 税率 + 预估税额
11. **size_recommendation** — 尺码推荐 + 对照表 + AI 理由
12. **shipping_compare** — 物流方案对比（时效/价格/特点）
13. **restricted_item_warning** — 禁运品红色警告

### 交互类
14. **quick_replies** — primary/secondary/destructive 按钮组
15. **feedback_request** — 👍👎 反馈 + 展开原因选项

## 7. 页面交互设计

### 7.1 AI Tab 主页

首次进入：
- 欢迎语 + 4 个快捷入口（找货/查物流/搭配/尺码）
- 示例提示："帮我找一双 AJ1 黑红 43 码"
- 1 秒后自动触发个性化推荐：「我注意到你最近在看 Nike 运动鞋，要我帮你比个价吗？」

对话中：
- 用户消息：黑底白字气泡，靠右
- AI 消息：灰底黑字气泡，靠左
- 卡片嵌在 AI 气泡下方（独立渲染，不在气泡内）
- 流式输出时显示"停止生成"按钮
- 快捷回复在消息列表和输入栏之间

### 7.2 商品详情页

简化版商品详情 + 底部"问AI"按钮。

点击"问AI"→ Bottom Sheet（40%/85% 两个 snap point）→ 自动带入商品上下文 → 快捷按钮（问尺码/比价/凑单）。

## 8. 动画

| 动画 | 方案 |
|------|------|
| 消息入场 | fade-in + slide-up, 250ms, 交错 50ms |
| 流式光标 | opacity 闪烁, 1s 周期 |
| 打字指示器 | 三点交错缩放呼吸动画 |
| 加购成功 | 缩放脉冲 + toast |
| Bottom Sheet | @gorhom 自带动画 |
| 快捷回复 | 横向滑入 |

## 9. 配色

| 元素 | 色值 |
|------|------|
| 用户气泡 | `#000000` 文字白 |
| AI 气泡 | `#F5F5F5` 文字黑 |
| Primary 按钮 | `#000000` |
| 背景 | `#FFFFFF` |
| 卡片边框 | `#E5E5E5` |
| 成功 | `#22C55E` |
| 警告 | `#F59E0B` |
| 错误 | `#EF4444` |
| 物流当前步骤 | `#3B82F6` |

## 10. 文件结构

```
cashop-chat-demo/
├── app/                           # Expo Router 页面
│   ├── _layout.tsx
│   ├── (tabs)/
│   │   ├── _layout.tsx
│   │   ├── index.tsx
│   │   ├── category.tsx
│   │   ├── chat.tsx               ★
│   │   ├── cart.tsx
│   │   └── profile.tsx
│   └── product/
│       └── [id].tsx
├── src/
│   ├── types/
│   │   └── chat.ts
│   ├── store/
│   │   └── chat-store.ts
│   ├── mock/
│   │   ├── data.ts
│   │   └── stream-simulator.ts
│   ├── components/
│   │   ├── chat/
│   │   │   ├── ChatPanel.tsx
│   │   │   ├── ChatMessageItem.tsx
│   │   │   ├── ChatInput.tsx
│   │   │   ├── ChatWelcome.tsx
│   │   │   ├── ChatBottomSheet.tsx
│   │   │   ├── StreamingText.tsx
│   │   │   ├── TypingIndicator.tsx
│   │   │   ├── QuickReplies.tsx
│   │   │   └── FeedbackButtons.tsx
│   │   └── cards/
│   │       ├── ProductCard.tsx
│   │       ├── ProductList.tsx
│   │       ├── ActionConfirmCard.tsx
│   │       ├── CheckoutCard.tsx
│   │       ├── OrderCard.tsx
│   │       ├── LogisticsCard.tsx
│   │       ├── DutyCalculatorCard.tsx
│   │       ├── SizeRecommendCard.tsx
│   │       ├── ShippingCompareCard.tsx
│   │       ├── PriceBreakdownCard.tsx
│   │       ├── RestrictedItemCard.tsx
│   │       ├── DisclaimerCard.tsx
│   │       ├── SystemNotificationCard.tsx
│   │       └── ContentRenderer.tsx
│   ├── i18n/
│   │   ├── index.ts
│   │   └── locales/
│   │       ├── zh.json
│   │       ├── en.json
│   │       ├── ja.json
│   │       ├── de.json
│   │       ├── fr.json
│   │       ├── it.json
│   │       ├── es.json
│   │       └── tr.json
│   └── utils/
│       └── format.ts
├── tailwind.config.js
├── global.css
├── nativewind-env.d.ts
├── app.json
├── package.json
└── tsconfig.json
```
