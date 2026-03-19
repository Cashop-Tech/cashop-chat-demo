# Maestro UX 自动化测试全面设计方案

> 日期: 2026-03-19
> 目标: 用 Maestro E2E 测试全面覆盖购物助手聊天页的交互体验，验证功能正确性、动画流畅度与视觉一致性
> 平台: iOS + Android
> 参考标准: Cashop Agent 交互视频（完整购物旅程）

---

## 一、参考视频交互标准

从参考视频中提取的**体验基准线**，所有测试必须对齐：

### 核心交互链路

```
用户搜索 → 商品卡片列表 → 点击 Add to Cart → 购物车卡片 → Checkout → 结算卡片(Order Summary) → 连续对话
```

### 体验标准清单

| # | 标准 | 细节 |
|---|------|------|
| 1 | 商品卡片布局 | 竖向列表，每卡片含：左侧图片、右侧名称+品牌+价格+评分+标签、底部 Add to Cart + Details 按钮 |
| 2 | 加购 → 购物车联动 | 点击 Add to Cart 后，AI 回复中自动出现购物车汇总卡片 |
| 3 | 购物车卡片 | Shopping Cart (N items) 标题、商品列表含单价、Subtotal、粉色"Proceed to Checkout →"按钮 |
| 4 | 结算卡片 | Order Summary：Subtotal/Shipping/Tax(7%)/Total 明细 + 配送时间 + 粉色"Confirm & Pay $xx"按钮 |
| 5 | 流式文字回复 | 文字逐字/逐段出现，消息列表自动滚动跟随到底部 |
| 6 | 键盘交互 | 点击输入框键盘丝滑弹起，发送后键盘收起，输入框清空回到 placeholder |
| 7 | 连续对话 | 多轮对话消息排列整齐，用户气泡右对齐深色、AI 气泡左对齐浅色 |
| 8 | Typing 动画 | AI 回复前出现三个点跳动动画，回复开始后消失 |
| 9 | 发送按钮动画 | 输入文字时发送按钮淡入，清空/发送后淡出 |
| 10 | 滚动跟随 | 新消息出现时列表自动滚动到底部，不闪烁 |

---

## 二、现状分析

### 已有测试

| 文件 | 覆盖场景 |
|------|---------|
| `01_send_message.yaml` | 发消息 → AI 回复 → 连续对话 |
| `02_history_loading.yaml` | 注入数据 → 上滑加载历史 → "没有更多" |
| `03_keyboard_interaction.yaml` | 键盘弹起/收回、Plus 面板切换、语音模式 |

### 现有测试数据不足

`chat-test-seed.ts` 仅包含 30 条纯文本消息，缺少：
- 富内容卡片消息（商品列表、购物车、结算预览等）
- 长文本消息（200+ 字，触发折叠）
- 失败状态消息（触发重试）
- 完整购物链路数据（搜索 → 加购 → 结算）

---

## 三、测试数据扩展

### 新增 seed 函数

```typescript
// chat-test-seed.ts 扩展
seedTestMessages()            // 已有：30 条纯文本对话
seedRichCardMessages()        // 新增：完整购物链路（商品卡片 → 购物车 → 结算）
seedLongTextMessages()        // 新增：含超过 200 字的长文本消息
seedFailedMessages()          // 新增：含发送失败状态的消息
seedManyMessages()            // 新增：100+ 条消息，用于滚动/搜索压力测试
```

### seedRichCardMessages() 详细数据设计

基于视频中的完整购物链路，构造以下消息序列：

```typescript
const richCardConversation = [
  // 1. 用户搜索
  { role: 'user', content: [{ type: 'text', text: '敏感肌に優しい日焼け止め' }] },

  // 2. AI 回复：商品卡片列表
  { role: 'assistant', content: [
    { type: 'text', text: 'Found 3 products' },
    { type: 'product_list', products: [
      { id: 'SPU001', name: 'Winona Clear Sunscreen SPF50+ PA++++', brand: 'Winona 薇诺娜',
        price: 29.99, currency: 'USD', rating: 4.8, tags: ['敏感肌', 'SPF50+'],
        image: '...', inStock: true },
      { id: 'SPU002', name: 'Biohyalux Hyaluronic Acid Ampoule', brand: 'Biohyalux 润百颜',
        price: 25, currency: 'USD', rating: 4.6, tags: ['玻尿酸', '补水'],
        image: '...', inStock: true },
      { id: 'SPU003', name: 'Winona Soothing Moisturizer Cream', brand: 'Winona 薇诺娜',
        price: 32, currency: 'USD', rating: 4.8, tags: ['敏感肌', '保湿'],
        image: '...', inStock: true },
    ]}
  ]},

  // 3. 用户点击加购（模拟）
  { role: 'user', content: [{ type: 'text', text: 'Add SPU001 to cart' }] },

  // 4. AI 回复：购物车卡片 + 确认文本
  { role: 'assistant', content: [
    { type: 'checkout_card', data: {
      items: [
        { name: '薇诺娜舒敏保湿特护霜', price: 64, quantity: 2 },
        { name: '薇诺娜清透防晒乳 SPF50+ PA++++', price: 29.99, quantity: 1 },
      ],
      subtotal: 93.99,
      buttonText: 'Proceed to Checkout →'
    }},
    { type: 'text', text: 'SPU001 薇诺娜クリアサンスクリーン SPF50+ PA++++ をカートに追加しました。\n\n他に何かご覧になりますか？それともチェックアウトに進みますか？' },
  ]},

  // 5. 用户请求结算
  { role: 'user', content: [{ type: 'text', text: 'Checkout please' }] },

  // 6. AI 回复：结算预览卡片 + 明细文本
  { role: 'assistant', content: [
    { type: 'checkout_card', data: {
      title: 'Order Summary',
      subtotal: 93.99,
      shipping: 5.99,
      tax: 6.58,
      taxRate: '7%',
      total: 106.56,
      deliveryTime: '7-12 business days · Free tracking included',
      buttonText: 'Confirm & Pay $106.56'
    }},
    { type: 'text', text: 'チェックアウトのプレビューです。\n\n**ご注文内容:**\n* 薇诺娜敏感肌用保湿クリーム x 2点 - 64.00 USD\n* 薇诺娜クリアサンスクリーン SPF50+ PA++++ x 1点 - 29.99 USD\n\n**価格明細:**\n* 商品合計: 93.99 USD\n* 送料: 5.99 USD\n* 税金: 6.58 USD\n* **合計金額: 106.56 USD**\n\n配送予定日は7～12営業日です。' },
  ]},
]
```

### Deep Link 扩展

```
cashop-chat-demo://test-seed?action=seed            // 已有
cashop-chat-demo://test-seed?action=seed-rich        // 新增：完整购物链路
cashop-chat-demo://test-seed?action=seed-long-text   // 新增：长文本数据
cashop-chat-demo://test-seed?action=seed-failed      // 新增：失败消息
cashop-chat-demo://test-seed?action=seed-many        // 新增：100+ 条消息
cashop-chat-demo://test-seed?action=clear            // 已有
```

### 新增 testID

| testID | 组件 | 用途 |
|--------|------|------|
| `scroll-to-bottom-btn` | ScrollToBottomButton.tsx | 滚动到底部按钮 |
| `unread-count-badge` | ScrollToBottomButton.tsx | 未读计数 |
| `feedback-like-btn` | FeedbackButtons.tsx | 点赞按钮 |
| `feedback-dislike-btn` | FeedbackButtons.tsx | 踩按钮 |
| `feedback-reason-modal` | FeedbackButtons.tsx | 原因弹窗 |
| `welcome-container` | ChatWelcome.tsx | 欢迎页容器 |
| `context-banner` | ContextBanner.tsx | 上下文横幅 |
| `message-expand-btn` | ChatMessageItem.tsx | 展开/折叠按钮 |
| `product-card-{id}` | ProductCard.tsx | 单个商品卡片 |
| `add-to-cart-btn-{id}` | ProductCard.tsx | 加购按钮 |
| `checkout-card` | CheckoutCard.tsx | 购物车/结算卡片 |
| `checkout-btn` | CheckoutCard.tsx | Proceed to Checkout / Confirm & Pay 按钮 |
| `order-summary-card` | CheckoutCard.tsx | 结算汇总卡片 |
| `typing-indicator` | TypingIndicator.tsx | 三点跳动动画 |

---

## 四、测试文件结构

```
.maestro/
├── config.yaml
├── flows/
│   ├── 01_send_message.yaml              # ✅ 已有
│   ├── 02_history_loading.yaml           # ✅ 已有
│   ├── 03_keyboard_interaction.yaml      # ✅ 已有
│   ├── 04_rapid_send.yaml               # 快速连续发消息
│   ├── 05_streaming_interruption.yaml    # 流式回复中操作
│   ├── 06_conversation_journey.yaml      # 对话旅程（快捷回复+反馈+滚到底部）
│   ├── 07_shopping_flow.yaml             # 完整购物链路（搜索→卡片→加购→结算）
│   ├── 08_welcome_and_first_message.yaml # 欢迎页过渡
│   ├── 09_long_text_collapse.yaml        # 长文本折叠/展开
│   ├── 10_image_send.yaml               # 图片发送
│   └── 11_message_search.yaml           # 消息搜索
├── shared/
│   ├── setup_app.yaml                    # 通用启动 + 权限处理
│   └── enter_chat.yaml                   # 通用进入聊天页
└── platform/
    ├── pick_photo_ios.yaml               # iOS 相册选图
    └── pick_photo_android.yaml           # Android 相册选图
```

---

## 五、各测试流程详细设计

### 04_rapid_send.yaml — 快速连续发消息

**标签:** `send`, `animation`
**目标:** 验证快速连续发送不丢消息、顺序正确、列表不闪烁

**步骤:**
1. 进入聊天页（清空状态）
2. 连续发送 5 条消息，每条间隔不超过 1 秒：`"消息1"` ~ `"消息5"`
   - 每次：tapOn 输入框 → inputText → tapOn 发送按钮
   - 每次发送后 `waitForAnimationToEnd`（参考视频中发送后的平滑过渡）
3. 断言：5 条消息全部可见且顺序从上到下排列
4. 等待 AI 回复完成（最后一条的快捷回复出现）
5. 断言：所有用户消息仍然可见，没有被吞掉
6. 截图：`rapid_send_complete`, `rapid_send_ai_replied`

**动画验证（对齐视频标准）:**
- 发送按钮在输入文字时淡入，发送后淡出
- 发送后输入框清空，placeholder "Ask anything" 重新显示
- 消息列表自动滚动跟随，无闪烁

---

### 05_streaming_interruption.yaml — 流式回复中操作

**标签:** `send`, `animation`
**目标:** 验证 AI 流式回复过程中用户操作不导致崩溃或异常

**步骤:**
1. 发送 `"帮我找一双 Nike Dunk"` 触发流式回复
2. 流式过程中（不等回复完成）执行：
   - 上滑滚动消息列表
   - 下滑回到底部
   - 点击 `+` 打开 Plus 面板 → `waitForAnimationToEnd`
   - 关闭 Plus 面板 → `waitForAnimationToEnd`
3. 等待流式回复完成（快捷回复出现）
4. 断言：回复内容完整、快捷回复可见
5. 流式过程中再发一条消息 → 断言第一条回复没有被截断、第二条正常排队
6. 截图：`streaming_with_panel`, `streaming_complete`

**动画验证（对齐视频标准）:**
- 流式文字逐步出现（参考视频 frame 4-8 的渐进文字效果）
- typing 三点动画在回复开始前显示，回复开始后消失
- 滚动过程中流式文字持续渲染，不卡顿

---

### 06_conversation_journey.yaml — 对话旅程串联

**标签:** `scroll`, `animation`
**目标:** 模拟真实用户完整对话体验：快捷回复 → 反馈 → 滚动到底部

**步骤:**
1. 发送消息 → 等待 AI 回复 + 快捷回复出现
2. 点击快捷回复按钮 → `waitForAnimationToEnd` → 断言：
   - 快捷回复消失（淡出动画）
   - 消息自动发送（右侧气泡出现）
   - AI typing 动画出现 → 新回复开始
   - 截图 `quick_reply_sent`
3. 等待新回复完成 → 点击反馈点赞按钮（`feedback-like-btn`）→ 断言图标状态变化
4. 点击踩（`feedback-dislike-btn`）→ 断言弹出原因选择弹窗 → 选一个原因 → 弹窗关闭 → `waitForAnimationToEnd`
   - 截图 `feedback_completed`
5. 再发几条消息让列表超出屏幕 → 上滑查看历史
6. 断言滚动到底部按钮（`scroll-to-bottom-btn`）出现 → 截图 `fab_visible`
7. 点击按钮 → `waitForAnimationToEnd` → 列表平滑滚到最新消息 → 按钮消失
   - 截图 `fab_scrolled_to_bottom`

---

### 07_shopping_flow.yaml — 完整购物链路（核心，对齐视频）

**标签:** `cards`, `animation`, `smoke`
**前置:** 清空数据，从空白状态开始（或使用 `seed-rich` 注入预设数据）
**目标:** 完整复现视频中的购物体验链路

**方案 A — 实时交互测试（模拟真实 AI 响应）:**

```yaml
# ===== 阶段 1: 搜索商品 =====
- tapOn: { id: "chat-text-input" }
- waitForAnimationToEnd                    # 键盘弹起动画
- inputText: "敏感肌に優しい日焼け止め"
- tapOn: { id: "chat-send-btn" }
- waitForAnimationToEnd                    # 消息发送 + 键盘收起

# 等待 AI 回复：商品卡片列表出现
- extendedWaitUntil:
    visible: "Found 3 products"            # 或对应中文文案
    timeout: 20000

# 断言商品卡片渲染正确
- assertVisible: { id: "product-card-SPU001" }  # 第一个商品卡片
- assertVisible: "Add to Cart"                   # 加购按钮可见
- assertVisible: "Details"                       # 详情按钮可见
- takeScreenshot: "product_list_rendered"

# ===== 阶段 2: 加购商品 =====
- tapOn: { id: "add-to-cart-btn-SPU001" }  # 点击第一个商品的 Add to Cart
- waitForAnimationToEnd

# 等待购物车卡片出现
- extendedWaitUntil:
    visible: "Shopping Cart"
    timeout: 15000

# 断言购物车卡片内容
- assertVisible: "Subtotal"
- assertVisible: "Proceed to Checkout"
- takeScreenshot: "cart_card_rendered"

# ===== 阶段 3: 结算 =====
# 方式1: 直接点击卡片上的 Checkout 按钮
- tapOn: { id: "checkout-btn" }
- waitForAnimationToEnd

# 或 方式2: 用户输入 "Checkout please"
# - tapOn: { id: "chat-text-input" }
# - inputText: "Checkout please"
# - tapOn: { id: "chat-send-btn" }

# 等待结算卡片出现
- extendedWaitUntil:
    visible: "Order Summary"
    timeout: 15000

# 断言结算卡片内容
- assertVisible: "Subtotal"
- assertVisible: "Shipping"
- assertVisible: "Tax"
- assertVisible: "Total"
- assertVisible: "Confirm & Pay"
- takeScreenshot: "order_summary_rendered"

# ===== 阶段 4: 结算后继续对话 =====
- tapOn: { id: "chat-text-input" }
- waitForAnimationToEnd
- inputText: "你好"
- tapOn: { id: "chat-send-btn" }
- waitForAnimationToEnd

# 断言用户消息出现在右侧
- assertVisible: "你好"

# 等待 AI 回复
- extendedWaitUntil:
    visible: "帮助"
    timeout: 15000
- takeScreenshot: "continue_conversation"
```

**方案 B — 预注入数据测试（使用 seed-rich）:**

```yaml
# 注入完整购物链路数据
- tapOn: { id: "test-seed-rich-btn" }
- waitForAnimationToEnd

# 进入聊天页
- tapOn: { id: "chat-fab" }
- assertVisible: "Cashop 购物助手"

# 滚动查看各阶段卡片，逐一截图验证
# ... 商品卡片、购物车卡片、结算卡片
```

**推荐:** 两个方案都实现。方案 A 作为 `full` 测试，方案 B 作为 `smoke` 快速验证。

**动画验证（严格对齐视频标准）:**
- 商品卡片入场动画平滑（参考视频 frame 1-2）
- 点击 Add to Cart 后按钮有按压反馈
- 购物车卡片从底部滑入，粉色按钮颜色正确（参考视频 frame 9-10）
- 结算卡片布局与视频一致：左侧标签 + 右对齐金额（参考视频 frame 13-14）
- "Confirm & Pay" 按钮为粉色渐变，有按压效果（参考视频 frame 16-17）
- 输入框点击后键盘丝滑弹起，列表上推不跳动（参考视频 frame 20-21）
- 发送后列表平滑滚动到底部（参考视频 frame 24-25）

---

### 08_welcome_and_first_message.yaml — 欢迎页过渡

**标签:** `smoke`, `animation`
**前置:** 调用 `clear` 确保无历史消息

**步骤:**
1. 清空数据 → 进入聊天页
2. 断言欢迎页可见（`welcome-container`）→ 截图 `welcome_page`
3. 断言推荐 prompt 按钮可见
4. 点击某个推荐 prompt → `waitForAnimationToEnd` → 断言：
   - 欢迎页消失
   - 消息自动发送（右侧气泡出现）
   - AI typing 三点动画出现
   - AI 开始回复
   - 截图 `first_message_sent`

**动画验证:**
- 欢迎页消失动画丝滑（淡出或上推）
- prompt 按钮点击有按压反馈
- 过渡到对话状态无闪烁

---

### 09_long_text_collapse.yaml — 长文本折叠/展开

**标签:** `animation`
**前置:** 调用 `seed-long-text` 注入含 200+ 字消息

**步骤:**
1. 注入数据 → 进入聊天页
2. 找到被折叠的长消息 → 断言截断显示 → 截图 `text_collapsed`
3. 点击展开按钮（`message-expand-btn`）→ `waitForAnimationToEnd`
4. 断言完整文本可见 → 截图 `text_expanded`
5. 再次点击折叠 → `waitForAnimationToEnd` → 断言回到截断状态

**动画验证:**
- 展开/折叠动画平滑（高度过渡动画）
- 列表高度正确调整，不闪烁
- 展开后列表不会跳到错误位置

---

### 10_image_send.yaml — 图片发送

**标签:** `media`, `animation`

**步骤:**
1. 进入聊天页
2. 点击 `+` 打开 Plus 面板 → `waitForAnimationToEnd`
3. 截图 `plus_panel_open`
4. 点击"相册"（`plus-panel-相册`）
5. 分平台执行选图子流程：
   - iOS: `runFlow: ../platform/pick_photo_ios.yaml`
   - Android: `runFlow: ../platform/pick_photo_android.yaml`
6. 断言：图片气泡出现 → `waitForAnimationToEnd`
7. 截图 `image_sent`

**平台差异处理:**
- iOS: 系统相册使用 PHPicker，tapOn 第一张图片 → 点击 "Add"
- Android: 系统相册使用 MediaStore，tapOn 第一张图片 → 自动返回
- 权限需在 config.yaml 中预授权

---

### 11_message_search.yaml — 消息搜索

**标签:** `search`, `animation`
**前置:** 调用 `seed` 注入 30 条消息

**步骤:**
1. 注入数据 → 进入聊天页
2. 点击顶部搜索图标
3. 断言搜索栏出现 → `waitForAnimationToEnd` → 截图 `search_open`
4. 输入关键词 `"Nike"`
5. 断言搜索结果中包含匹配消息
6. 点击某条搜索结果 → 断言列表滚动到对应消息位置
7. 关闭搜索栏 → `waitForAnimationToEnd` → 断言搜索栏消失

**动画验证:**
- 搜索栏从顶部滑入/滑出动画流畅
- 搜索结果高亮匹配文字
- 点击结果后列表滚动到目标位置，滚动平滑

---

## 六、动画验证策略

### 核心原则

所有动画衔接处**必须**加 `waitForAnimationToEnd`，确保上一个动画完成后才开始下一步操作。

### 对齐视频的关键动画检查点

| 动画 | 视频参考帧 | 验证方式 |
|------|----------|---------|
| 商品卡片渲染 | frame 1-2 | 截图对比布局 |
| Add to Cart 按压 | frame 3, 7 | `waitForAnimationToEnd` + 截图 |
| 流式文字逐步出现 | frame 4-8 | 分两次截图对比文字增长 |
| 购物车卡片入场 | frame 9-10 | 截图验证卡片完整 |
| 结算卡片渲染 | frame 13-15 | 截图验证金额明细 |
| 键盘弹起 | frame 20-21 | `waitForAnimationToEnd` + 输入框仍可见 |
| 消息发送 + 列表滚动 | frame 23-25 | 截图验证消息出现 + 列表到底 |
| Typing 三点动画 | frame 34 | `assertVisible: typing-indicator` |
| AI 回复完成 | frame 36 | 截图验证完整回复内容 |

### 截图存储

```
.maestro/screenshots/
├── ios/
│   ├── product_list_rendered.png
│   ├── cart_card_rendered.png
│   ├── order_summary_rendered.png
│   ├── welcome_page.png
│   └── ...
└── android/
    ├── product_list_rendered.png
    ├── cart_card_rendered.png
    └── ...
```

### 录屏

含动画的测试流程全程录屏，CI 环境保留录屏产物。重点录屏：
- `07_shopping_flow` — 完整购物链路（最重要）
- `04_rapid_send` — 快速发送的列表表现
- `06_conversation_journey` — 快捷回复 + 反馈的连贯性

### 反模式（禁止）

```yaml
# ❌ 动画未完成就操作
- tapOn: { id: "chat-plus-btn" }
- tapOn: { id: "chat-plus-btn" }

# ✅ 等动画结束
- tapOn: { id: "chat-plus-btn" }
- waitForAnimationToEnd
- tapOn: { id: "chat-plus-btn" }
- waitForAnimationToEnd
```

---

## 七、跨平台策略

### config.yaml 扩展

```yaml
ios:
  appId: com.anonymous.cashop-chat-demo
  permissions:
    photos: allow
    microphone: allow
android:
  appId: com.anonymous.cashopchatdemo
  permissions:
    photos: allow
    microphone: allow
```

### 平台差异处理

| 场景 | 差异点 | 处理方式 |
|------|--------|---------|
| 10_image_send | 系统相册选择器 UI 不同 | `runFlow` 条件分支，按平台执行不同子流程 |
| 键盘行为 | Android 键盘高度/动画时序不同 | `waitForAnimationToEnd` 兼容，timeout 适当放宽 |
| 截图对比 | 系统字体/渲染差异 | 截图按平台分目录存储，不做跨平台对比 |
| 粉色按钮渲染 | 颜色渲染可能有细微差异 | 只验证按钮可见性和文案，不做像素级颜色对比 |

### 共享子流程

```yaml
# shared/setup_app.yaml
- launchApp
- tapOn: { text: "Continue", optional: true }
- tapOn: { text: "×", optional: true }
- tapOn: { point: "50%,20%", optional: true }
- extendedWaitUntil: { visible: "首页", timeout: 60000 }

# shared/enter_chat.yaml
- tapOn: { id: "chat-fab" }
- assertVisible: "Cashop 购物助手"
```

---

## 八、CI 集成

### 分层执行

```
smoke (每次 PR):
  - 01_send_message.yaml
  - 03_keyboard_interaction.yaml
  - 07_shopping_flow.yaml (方案B: seed数据版)
  - 08_welcome_and_first_message.yaml

full (每日定时):
  - 全部 01-11
  - 07 使用方案A (实时交互版)

visual (发版前):
  - 全部流程开启录屏
  - 截图存储到 CI artifacts
  - 人工审查动画丝滑度
```

### 标签体系

| 标签 | 包含流程 | 用途 |
|------|---------|------|
| `smoke` | 01, 03, 07(B), 08 | PR 必跑 |
| `send` | 01, 04, 05 | 发送相关 |
| `scroll` | 02, 06 | 滚动相关 |
| `keyboard` | 03 | 键盘交互 |
| `cards` | 07 | 卡片渲染（核心） |
| `media` | 10 | 媒体相关 |
| `search` | 11 | 搜索功能 |
| `animation` | 04-09 | 所有含动画验证的 |

### 执行命令

```bash
# smoke 测试
maestro test .maestro/flows/ --include-tags=smoke

# 全量测试
maestro test .maestro/flows/

# 指定平台
maestro test .maestro/flows/ --platform=ios
maestro test .maestro/flows/ --platform=android
```

---

## 九、实施优先级

| 阶段 | 内容 | 依赖 |
|------|------|------|
| **P0** | 扩展 seed 数据（seedRichCardMessages）+ 新增 testID | 基础设施，所有新测试依赖 |
| **P1** | 07_shopping_flow（完整购物链路）| 核心体验，对齐视频标准 |
| **P2** | 04_rapid_send + 05_streaming_interruption | 核心交互体验 |
| **P3** | 06_conversation_journey（快捷回复+反馈+滚到底部）| 对话体验完整性 |
| **P4** | 08_welcome + 09_long_text | 内容渲染体验 |
| **P5** | 10_image_send + 11_message_search | 辅助功能 |
| **P6** | CI 集成 + 分层执行 + 录屏 | 持续改进 |
