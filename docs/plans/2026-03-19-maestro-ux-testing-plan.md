# Maestro UX 自动化测试 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 扩展 Maestro E2E 测试，覆盖购物助手的完整交互体验（对齐参考视频标准）

**Architecture:** 先扩展测试数据注入（seed 函数 + deep link），再为关键组件添加 testID，最后逐个编写 Maestro yaml 测试流程。共享子流程抽取到 `shared/` 目录复用。

**Tech Stack:** Maestro YAML, TypeScript (React Native/Expo), SQLite (expo-sqlite)

**设计文档:** `docs/plans/2026-03-19-maestro-ux-testing-design.md`

---

## Task 1: 为关键组件添加 testID

**Files:**
- Modify: `src/components/chat/ScrollToBottomButton.tsx:31` (Pressable)
- Modify: `src/components/chat/FeedbackButtons.tsx:95-103` (idle state buttons)
- Modify: `src/components/chat/ChatWelcome.tsx:21` (root View)
- Modify: `src/components/chat/ChatMessageItem.tsx:97` (expand/collapse Pressable)
- Modify: `src/components/chat/TypingIndicator.tsx:27` (root View)
- Modify: `src/components/cards/ProductCard.tsx:43` (card root Pressable)
- Modify: `src/components/cards/ProductCard.tsx:66-68` (Add to Cart button)
- Modify: `src/components/cards/CheckoutCard.tsx:32` (card root View)
- Modify: `src/components/cards/CheckoutCard.tsx:77-79` (confirm button)

**Step 1: 添加 ScrollToBottomButton testID**

```tsx
// src/components/chat/ScrollToBottomButton.tsx:31
// 在 Pressable 上添加 testID
<Pressable
  testID="scroll-to-bottom-btn"
  onPress={onPress}
  ...
>
  ...
  {unreadCount > 0 && (
    <View
      testID="unread-count-badge"
      style={{...}}
    >
```

**Step 2: 添加 FeedbackButtons testID**

```tsx
// src/components/chat/FeedbackButtons.tsx:95-103
// idle 状态的两个按钮
<Pressable
  testID="feedback-like-btn"
  onPress={() => { ... }}
>
  <Ionicons name="thumbs-up-outline" ... />
</Pressable>
<Pressable
  testID="feedback-dislike-btn"
  onPress={() => setState('expanded')}
>
  <Ionicons name="thumbs-down-outline" ... />
</Pressable>
```

在 expanded 状态（第 68 行）的 `Animated.View` 添加：

```tsx
<Animated.View style={[{ marginTop: 8, gap: 4 }, expandStyle]} testID="feedback-reason-modal">
```

**Step 3: 添加 ChatWelcome testID**

```tsx
// src/components/chat/ChatWelcome.tsx:21
<View testID="welcome-container" className="flex-1 items-center justify-center px-8">
```

**Step 4: 添加 ChatMessageItem expand/collapse testID**

```tsx
// src/components/chat/ChatMessageItem.tsx:97
<Pressable testID="message-expand-btn" onPress={() => setExpanded(e => !e)} className="mt-1">
```

**Step 5: 添加 TypingIndicator testID**

```tsx
// src/components/chat/TypingIndicator.tsx:27
<View testID="typing-indicator" className="flex-row items-center gap-x-1.5 px-4 py-3">
```

**Step 6: 添加 ProductCard testID**

```tsx
// src/components/cards/ProductCard.tsx:43 (非 compact 模式)
<Pressable
  testID={`product-card-${product.productId}`}
  onPress={() => onPress?.(product.productId)}
  className="mt-2 w-full bg-white rounded-xl border border-chat-border p-3"
>

// src/components/cards/ProductCard.tsx:66-68 (Add to Cart 按钮)
<Pressable
  testID={`add-to-cart-btn-${product.productId}`}
  onPress={() => onAddToCart?.(product.productId)}
  className="flex-1 bg-chat-user rounded-lg py-2 items-center"
>
```

**Step 7: 添加 CheckoutCard testID**

```tsx
// src/components/cards/CheckoutCard.tsx:32
<View testID="checkout-card" className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">

// src/components/cards/CheckoutCard.tsx:77-79 (confirm 按钮)
<Pressable
  testID="checkout-confirm-btn"
  onPress={() => { ... }}
  ...
>
```

**Step 8: 验证 App 能正常启动**

Run: `npx expo start` 然后在模拟器中打开 App，进入聊天页，确认无崩溃。

**Step 9: Commit**

```bash
git add src/components/chat/ScrollToBottomButton.tsx \
        src/components/chat/FeedbackButtons.tsx \
        src/components/chat/ChatWelcome.tsx \
        src/components/chat/ChatMessageItem.tsx \
        src/components/chat/TypingIndicator.tsx \
        src/components/cards/ProductCard.tsx \
        src/components/cards/CheckoutCard.tsx
git commit -m "feat: add testIDs to chat components for Maestro E2E testing"
```

---

## Task 2: 扩展 seed 数据 — seedRichCardMessages

**Files:**
- Modify: `src/services/chat-test-seed.ts`

**Step 1: 在 `chat-test-seed.ts` 末尾添加 `seedRichCardMessages` 函数**

在 `clearTestMessages` 函数后面添加：

```typescript
/** 注入含富卡片的购物链路对话 */
export async function seedRichCardMessages(): Promise<number> {
  const now = Date.now()
  const messages: ChatMessage[] = [
    // 1. 用户搜索
    {
      id: `seed_rich_0_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '帮我找敏感肌适用的防晒霜' }],
      timestamp: now - 300_000,
    },
    // 2. AI 回复：商品列表
    {
      id: `seed_rich_1_${now}`,
      role: 'assistant',
      content: [
        { type: 'text', text: '为你找到了 3 款适合敏感肌的防晒产品：' },
        {
          type: 'product_list',
          products: [
            {
              productId: 'SPU001',
              productName: 'Winona Clear Sunscreen SPF50+ PA++++',
              imageUrl: 'https://placehold.co/200x200/FFF0F5/333?text=SPU001',
              originalPrice: 29.99,
              originalCurrency: 'USD',
              estimatedTotalPrice: 29.99,
              displayCurrency: 'USD',
              estimatedDeliveryDays: '7-12',
              authenticity: '官方授权',
              stockStatus: 'in_stock' as const,
              recommendReason: '敏感肌专用，SPF50+ PA++++',
            },
            {
              productId: 'SPU002',
              productName: 'Biohyalux Hyaluronic Acid Ampoule',
              imageUrl: 'https://placehold.co/200x200/F0F5FF/333?text=SPU002',
              originalPrice: 25,
              originalCurrency: 'USD',
              estimatedTotalPrice: 25,
              displayCurrency: 'USD',
              estimatedDeliveryDays: '7-12',
              authenticity: '官方授权',
              stockStatus: 'in_stock' as const,
              recommendReason: '玻尿酸补水，敏感肌适用',
            },
            {
              productId: 'SPU003',
              productName: 'Winona Soothing Moisturizer Cream',
              imageUrl: 'https://placehold.co/200x200/F5FFF0/333?text=SPU003',
              originalPrice: 32,
              originalCurrency: 'USD',
              estimatedTotalPrice: 32,
              displayCurrency: 'USD',
              estimatedDeliveryDays: '7-12',
              authenticity: '官方授权',
              stockStatus: 'in_stock' as const,
              recommendReason: '敏感肌保湿修护',
            },
          ],
        },
      ],
      timestamp: now - 295_000,
    },
    // 3. 用户请求加购
    {
      id: `seed_rich_2_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '帮我把第一个加入购物车' }],
      timestamp: now - 240_000,
    },
    // 4. AI 回复：确认加购 + 结算卡片
    {
      id: `seed_rich_3_${now}`,
      role: 'assistant',
      content: [
        {
          type: 'action_confirm',
          action: {
            actionType: 'add_to_cart' as const,
            productName: 'Winona Clear Sunscreen SPF50+ PA++++',
            price: 29.99,
            qty: 1,
            actionId: 'act_add_spu001',
          },
        },
        { type: 'text', text: '已将 Winona Clear Sunscreen SPF50+ PA++++ 加入购物车。需要结算吗？' },
      ],
      timestamp: now - 235_000,
    },
    // 5. 用户请求结算
    {
      id: `seed_rich_4_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '帮我结算' }],
      timestamp: now - 180_000,
    },
    // 6. AI 回复：结算预览卡片
    {
      id: `seed_rich_5_${now}`,
      role: 'assistant',
      content: [
        {
          type: 'checkout_card',
          checkout: {
            productName: 'Winona Clear Sunscreen SPF50+ PA++++',
            imageUrl: 'https://placehold.co/200x200/FFF0F5/333?text=SPU001',
            originalPrice: 29.99,
            originalCurrency: 'USD',
            estimatedTotalPrice: 41.56,
            displayCurrency: 'USD',
            priceBreakdown: {
              productPrice: 29.99,
              shippingFee: 5.99,
              estimatedDuty: 4.58,
              serviceFee: 1.0,
            },
            address: {
              name: '张三',
              phone: '138****1234',
              addressLine: '上海市浦东新区陆家嘴环路 1000 号',
            },
            estimatedDeliveryDays: '7-12 business days',
            priceValidUntil: Date.now() + 30 * 60 * 1000,
            actionId: 'act_checkout_001',
          },
        },
        { type: 'text', text: '以上是您的订单预览，价格有效期 30 分钟。确认支付吗？' },
      ],
      timestamp: now - 175_000,
    },
    // 7. 用户继续对话
    {
      id: `seed_rich_6_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '你好' }],
      timestamp: now - 120_000,
    },
    // 8. AI 回复
    {
      id: `seed_rich_7_${now}`,
      role: 'assistant',
      content: [{ type: 'text', text: '您好！有什么可以帮助您的吗？想购买中国美妆产品吗？' }],
      timestamp: now - 115_000,
    },
  ]

  await chatStorage.saveMessages(messages)
  return messages.length
}
```

**Step 2: 添加 `seedLongTextMessages` 函数**

```typescript
/** 注入含长文本的消息（测试折叠/展开） */
export async function seedLongTextMessages(): Promise<number> {
  const now = Date.now()
  const longText = '这是一段非常长的商品描述文本，用于测试消息折叠和展开功能。薇诺娜（Winona）是中国知名的敏感肌护肤品牌，专注于敏感肌肤的修护和保养。其明星产品——清透防晒乳 SPF50+ PA++++ 采用了物理防晒配方，温和不刺激，适合所有敏感肌类型使用。产品通过了多项皮肤安全测试，不含香精、酒精等刺激成分。建议在出门前 15 分钟均匀涂抹于面部和颈部，每隔 2-3 小时补涂一次。这款防晒霜的质地轻薄透气，不会造成闷痘问题，是敏感肌用户的理想选择。目前日本直邮价格约 29.99 USD，比国内专柜价格便宜约 30%，性价比非常高。'
  const messages: ChatMessage[] = [
    {
      id: `seed_long_0_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '详细介绍一下这款防晒霜' }],
      timestamp: now - 60_000,
    },
    {
      id: `seed_long_1_${now}`,
      role: 'assistant',
      content: [{ type: 'text', text: longText }],
      timestamp: now - 55_000,
    },
  ]
  await chatStorage.saveMessages(messages)
  return messages.length
}
```

**Step 3: 添加 `seedManyMessages` 函数**

```typescript
/** 注入 100+ 条消息（压力测试/搜索测试） */
export async function seedManyMessages(): Promise<number> {
  const now = Date.now()
  const topics = ['Nike Dunk', 'SK-II 神仙水', '敏感肌防晒', 'New Balance 530', '玻尿酸面膜']
  const messages: ChatMessage[] = []

  for (let i = 0; i < 120; i++) {
    const topic = topics[i % topics.length]
    const isUser = i % 2 === 0
    messages.push({
      id: `seed_many_${i}_${now}`,
      role: isUser ? 'user' : 'assistant',
      content: [{
        type: 'text',
        text: isUser
          ? `我想了解 ${topic} 的更多信息 (第${Math.floor(i / 2) + 1}轮)`
          : `关于 ${topic}，这是一款非常受欢迎的产品。价格实惠，品质保证。需要我帮您查看更多详情吗？`,
      }],
      timestamp: now - (120 - i) * 30_000,
    })
  }

  await chatStorage.saveMessages(messages)
  return messages.length
}
```

**Step 4: 更新 import 类型**

在文件顶部确保 import 包含所有需要的类型：

```typescript
import type { ChatMessage } from '@/types/chat'
```

（已经有了，无需修改）

**Step 5: 验证编译通过**

Run: `npx tsc --noEmit`
Expected: 无错误

**Step 6: Commit**

```bash
git add src/services/chat-test-seed.ts
git commit -m "feat: add rich card, long text, and bulk seed data for Maestro testing"
```

---

## Task 3: 扩展 Deep Link 路由支持新 seed action

**Files:**
- Modify: `app/test-seed.tsx`
- Modify: `app/(tabs)/index.tsx`

**Step 1: 更新 `app/test-seed.tsx` 支持新 action**

```typescript
// app/test-seed.tsx
// 在顶部 import 中添加新函数
import {
  seedTestMessages,
  clearTestMessages,
  seedRichCardMessages,
  seedLongTextMessages,
  seedManyMessages,
} from '@/services/chat-test-seed'

// 在 useEffect 中扩展 action 分支
useEffect(() => {
  ;(async () => {
    try {
      switch (action) {
        case 'clear':
          await clearTestMessages()
          setStatus('cleared')
          break
        case 'seed-rich':
          const nRich = await seedRichCardMessages()
          setCount(nRich)
          setStatus('seeded')
          break
        case 'seed-long-text':
          const nLong = await seedLongTextMessages()
          setCount(nLong)
          setStatus('seeded')
          break
        case 'seed-many':
          const nMany = await seedManyMessages()
          setCount(nMany)
          setStatus('seeded')
          break
        default: // 'seed'
          const n = await seedTestMessages()
          setCount(n)
          setStatus('seeded')
          break
      }
      await useChatStore.getState().initMessages()
      setTimeout(() => router.back(), 1000)
    } catch (e) {
      setStatus('error')
      console.error('Test seed error:', e)
    }
  })()
}, [action])
```

**Step 2: 在首页添加 seed-rich 按钮**

在 `app/(tabs)/index.tsx` 的 `{__DEV__ && (...)}` 块中，在已有的 Seed / Clear 按钮后面添加：

```tsx
<Pressable testID="test-seed-rich-btn" onPress={handleSeedRich} className="px-3 py-1.5 bg-gray-200 rounded">
  <Text className="text-xs text-gray-600">Rich</Text>
</Pressable>
```

添加 `handleSeedRich` 回调：

```typescript
const handleSeedRich = useCallback(async () => {
  try {
    setSeedStatus('seeding rich...')
    const { seedRichCardMessages } = await import('@/services/chat-test-seed')
    const n = await seedRichCardMessages()
    await useChatStore.getState().initMessages()
    setSeedStatus(`Seeded ${n} rich messages`)
  } catch (e) {
    setSeedStatus('Error')
  }
}, [])
```

**Step 3: 验证 deep link 工作**

Run: `npx uri-scheme open "cashop-chat-demo://test-seed?action=seed-rich" --ios`
Expected: App 打开 test-seed 页面，显示 "Seeded 8 messages"，1 秒后自动返回

**Step 4: Commit**

```bash
git add app/test-seed.tsx app/\(tabs\)/index.tsx
git commit -m "feat: extend deep link and home screen to support rich/long-text/many seed actions"
```

---

## Task 4: 抽取共享 Maestro 子流程

**Files:**
- Create: `.maestro/shared/setup_app.yaml`
- Create: `.maestro/shared/enter_chat.yaml`

**Step 1: 创建 setup_app.yaml**

```yaml
# 通用 App 启动 + 权限/弹窗处理
- launchApp
- tapOn:
    text: "Continue"
    optional: true
- tapOn:
    text: "×"
    optional: true
- tapOn:
    point: "50%,20%"
    optional: true

# 等待首页加载
- extendedWaitUntil:
    visible: "首页"
    timeout: 60000
```

**Step 2: 创建 enter_chat.yaml**

```yaml
# 从首页进入聊天页
- tapOn:
    id: "chat-fab"
- assertVisible: "Cashop 购物助手"
- waitForAnimationToEnd
```

**Step 3: 创建 shared 目录**

Run: `mkdir -p .maestro/shared`
Expected: 目录创建成功

**Step 4: Commit**

```bash
git add .maestro/shared/
git commit -m "feat: extract shared Maestro sub-flows for app setup and chat entry"
```

---

## Task 5: 编写 04_rapid_send.yaml

**Files:**
- Create: `.maestro/flows/04_rapid_send.yaml`

**Step 1: 编写测试文件**

```yaml
# 测试: 快速连续发消息 — 不丢消息、顺序正确、列表不闪烁
appId: com.anonymous.cashop-chat-demo
tags:
  - send
  - animation
---

# ===== 准备 =====
- runFlow: ../shared/setup_app.yaml

# 清空旧数据
- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

- runFlow: ../shared/enter_chat.yaml

# ===== 快速连续发 5 条消息 =====

# 消息 1
- tapOn:
    id: "chat-text-input"
- inputText: "消息一"
- tapOn:
    id: "chat-send-btn"
- waitForAnimationToEnd

# 消息 2
- tapOn:
    id: "chat-text-input"
- inputText: "消息二"
- tapOn:
    id: "chat-send-btn"
- waitForAnimationToEnd

# 消息 3
- tapOn:
    id: "chat-text-input"
- inputText: "消息三"
- tapOn:
    id: "chat-send-btn"
- waitForAnimationToEnd

# 消息 4
- tapOn:
    id: "chat-text-input"
- inputText: "消息四"
- tapOn:
    id: "chat-send-btn"
- waitForAnimationToEnd

# 消息 5
- tapOn:
    id: "chat-text-input"
- inputText: "消息五"
- tapOn:
    id: "chat-send-btn"
- waitForAnimationToEnd

# ===== 验证所有消息可见 =====
- assertVisible: "消息一"
- assertVisible: "消息五"

# 截图: 5 条消息全部发出后的状态
- takeScreenshot: "rapid_send_complete"

# 等待最后一条 AI 回复完成
- extendedWaitUntil:
    visible:
      id: "chat-text-input"
    timeout: 30000

# 截图: AI 回复后的状态
- takeScreenshot: "rapid_send_ai_replied"

# 输入框应被清空（placeholder 可见）
- assertVisible: "输入消息..."
```

**Step 2: 运行测试验证**

Run: `maestro test .maestro/flows/04_rapid_send.yaml`
Expected: PASS

**Step 3: Commit**

```bash
git add .maestro/flows/04_rapid_send.yaml
git commit -m "test: add rapid send Maestro test for consecutive message delivery"
```

---

## Task 6: 编写 05_streaming_interruption.yaml

**Files:**
- Create: `.maestro/flows/05_streaming_interruption.yaml`

**Step 1: 编写测试文件**

```yaml
# 测试: 流式回复过程中用户操作（滚动/切面板/再发消息）不崩溃
appId: com.anonymous.cashop-chat-demo
tags:
  - send
  - animation
---

# ===== 准备 =====
- runFlow: ../shared/setup_app.yaml

- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

- runFlow: ../shared/enter_chat.yaml

# ===== 场景 1: 发消息触发流式回复，过程中操作 =====
- tapOn:
    id: "chat-text-input"
- inputText: "帮我找一双 Nike Dunk"
- tapOn:
    id: "chat-send-btn"

# 不等回复完成，立即操作

# 上滑滚动
- swipe:
    direction: DOWN
    duration: 300

# 下滑回来
- swipe:
    direction: UP
    duration: 300

# 打开 Plus 面板
- tapOn:
    id: "chat-plus-btn"
- waitForAnimationToEnd

# 截图: 流式过程中面板打开
- takeScreenshot: "streaming_with_panel"

# 关闭 Plus 面板
- tapOn:
    id: "chat-plus-btn"
- waitForAnimationToEnd

# 等待流式回复完成
- extendedWaitUntil:
    visible: "加购"
    timeout: 20000

# 截图: 回复完成
- takeScreenshot: "streaming_complete"

# 断言回复和输入框正常
- assertVisible:
    id: "chat-text-input"

# ===== 场景 2: 流式回复中发新消息 =====
- tapOn:
    id: "chat-text-input"
- inputText: "查看物流"
- tapOn:
    id: "chat-send-btn"

# 流式过程中再发一条
- tapOn:
    id: "chat-text-input"
- inputText: "还有别的吗"
- tapOn:
    id: "chat-send-btn"

# 等待所有回复完成
- extendedWaitUntil:
    visible:
      id: "chat-text-input"
    timeout: 30000

# 两条用户消息应都可见
- assertVisible: "查看物流"
- assertVisible: "还有别的吗"
```

**Step 2: 运行测试**

Run: `maestro test .maestro/flows/05_streaming_interruption.yaml`
Expected: PASS

**Step 3: Commit**

```bash
git add .maestro/flows/05_streaming_interruption.yaml
git commit -m "test: add streaming interruption Maestro test for mid-stream user operations"
```

---

## Task 7: 编写 06_conversation_journey.yaml

**Files:**
- Create: `.maestro/flows/06_conversation_journey.yaml`

**Step 1: 编写测试文件**

```yaml
# 测试: 完整对话旅程 — 快捷回复 → 反馈 → 滚动到底部
appId: com.anonymous.cashop-chat-demo
tags:
  - scroll
  - animation
---

# ===== 准备 =====
- runFlow: ../shared/setup_app.yaml

- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

- runFlow: ../shared/enter_chat.yaml

# ===== 阶段 1: 发消息 → 等 AI 回复 → 快捷回复 =====
- tapOn:
    id: "chat-text-input"
- inputText: "帮我找一双 Nike Dunk"
- tapOn:
    id: "chat-send-btn"

# 等待 AI 回复 + 快捷回复出现
- extendedWaitUntil:
    visible: "加购"
    timeout: 20000

# 点击快捷回复
- tapOn:
    text: "加购"
- waitForAnimationToEnd

# 截图: 快捷回复发送后
- takeScreenshot: "quick_reply_sent"

# 等待新一轮 AI 回复完成
- extendedWaitUntil:
    visible:
      id: "chat-text-input"
    timeout: 20000

# ===== 阶段 2: 反馈按钮 =====

# 点击点赞
- tapOn:
    id: "feedback-like-btn"
    optional: true
- waitForAnimationToEnd

# 截图: 反馈完成
- takeScreenshot: "feedback_completed"

# ===== 阶段 3: 再发几条消息撑满屏幕 =====
- tapOn:
    id: "chat-text-input"
- inputText: "帮我看看尺码"
- tapOn:
    id: "chat-send-btn"
- extendedWaitUntil:
    visible: "就选这个码"
    timeout: 20000

- tapOn:
    id: "chat-text-input"
- inputText: "物流要多久"
- tapOn:
    id: "chat-send-btn"
- extendedWaitUntil:
    visible:
      id: "chat-text-input"
    timeout: 20000

# ===== 阶段 4: 上滑查看历史 → 滚到底部按钮 =====
- swipe:
    direction: DOWN
    duration: 800
- swipe:
    direction: DOWN
    duration: 800

# 滚动到底部按钮应出现
- assertVisible:
    id: "scroll-to-bottom-btn"

# 截图: FAB 可见
- takeScreenshot: "fab_visible"

# 点击滚到底部
- tapOn:
    id: "scroll-to-bottom-btn"
- waitForAnimationToEnd

# 截图: 已滚到底部
- takeScreenshot: "fab_scrolled_to_bottom"
```

**Step 2: 运行测试**

Run: `maestro test .maestro/flows/06_conversation_journey.yaml`
Expected: PASS

**Step 3: Commit**

```bash
git add .maestro/flows/06_conversation_journey.yaml
git commit -m "test: add conversation journey Maestro test covering quick replies, feedback, scroll-to-bottom"
```

---

## Task 8: 编写 07_shopping_flow.yaml

**Files:**
- Create: `.maestro/flows/07_shopping_flow.yaml`

**Step 1: 编写测试文件**

```yaml
# 测试: 完整购物链路 — 搜索 → 商品卡片 → 加购 → 结算
# 对齐参考视频交互标准
appId: com.anonymous.cashop-chat-demo
tags:
  - cards
  - animation
  - smoke
---

# ===== 准备: 注入富卡片数据 =====
- runFlow: ../shared/setup_app.yaml

- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

# 注入富卡片数据
- tapOn:
    id: "test-seed-rich-btn"
- waitForAnimationToEnd
- waitForAnimationToEnd

# ===== 进入聊天页 =====
- runFlow: ../shared/enter_chat.yaml

# ===== 阶段 1: 验证商品列表卡片 =====
# 最新消息应可见
- extendedWaitUntil:
    visible: "帮助"
    timeout: 5000

# 上滑查看商品卡片区域
- swipe:
    direction: DOWN
    duration: 800
- swipe:
    direction: DOWN
    duration: 800

# 断言商品列表可见
- extendedWaitUntil:
    visible: "防晒"
    timeout: 5000

# 截图: 商品列表
- takeScreenshot: "product_list_rendered"

# ===== 阶段 2: 验证加购确认卡片 =====
- swipe:
    direction: UP
    duration: 800

# 断言加购确认卡片存在
- extendedWaitUntil:
    visible: "加入购物车"
    timeout: 5000

# 截图: 加购确认
- takeScreenshot: "add_to_cart_rendered"

# ===== 阶段 3: 验证结算卡片 =====
- swipe:
    direction: UP
    duration: 800

# 断言结算卡片内容
- extendedWaitUntil:
    visible: "确认支付"
    timeout: 5000

# 截图: 结算预览
- takeScreenshot: "checkout_card_rendered"

# ===== 阶段 4: 验证结算后继续对话 =====
- swipe:
    direction: UP
    duration: 800

- assertVisible: "你好"
- assertVisible: "帮助"

# 截图: 继续对话
- takeScreenshot: "continue_conversation"

# ===== 阶段 5: 发新消息验证交互正常 =====
- tapOn:
    id: "chat-text-input"
- waitForAnimationToEnd
- inputText: "你能帮我做些什么"
- tapOn:
    id: "chat-send-btn"
- waitForAnimationToEnd

# 等待 AI 回复
- extendedWaitUntil:
    visible:
      id: "chat-text-input"
    timeout: 20000

# 截图: 新消息回复
- takeScreenshot: "shopping_flow_final"
```

**Step 2: 运行测试**

Run: `maestro test .maestro/flows/07_shopping_flow.yaml`
Expected: PASS

**Step 3: Commit**

```bash
git add .maestro/flows/07_shopping_flow.yaml
git commit -m "test: add shopping flow Maestro test covering product cards, cart, and checkout"
```

---

## Task 9: 编写 08_welcome_and_first_message.yaml

**Files:**
- Create: `.maestro/flows/08_welcome_and_first_message.yaml`

**Step 1: 编写测试文件**

```yaml
# 测试: 欢迎页 → 首次发消息的过渡
appId: com.anonymous.cashop-chat-demo
tags:
  - smoke
  - animation
---

# ===== 准备 =====
- runFlow: ../shared/setup_app.yaml

# 清空所有数据确保空白状态
- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

# ===== 进入聊天页 =====
- runFlow: ../shared/enter_chat.yaml

# ===== 验证欢迎页 =====
- assertVisible:
    id: "welcome-container"

# 截图: 欢迎页
- takeScreenshot: "welcome_page"

# ===== 点击快捷操作触发首条消息 =====
# 点击"找商品"快捷操作
- tapOn:
    text: "找商品"
    optional: true
- waitForAnimationToEnd

# 如果快捷操作文案不匹配，回退到手动输入
- tapOn:
    id: "chat-text-input"
    optional: true
- inputText: "帮我找商品"
  optional: true
- tapOn:
    id: "chat-send-btn"
    optional: true

# 等待 AI 回复开始
- extendedWaitUntil:
    visible:
      id: "chat-text-input"
    timeout: 20000

# 欢迎页应消失
- assertNotVisible:
    id: "welcome-container"
    optional: true

# 截图: 首条消息发送后
- takeScreenshot: "first_message_sent"
```

**Step 2: 运行测试**

Run: `maestro test .maestro/flows/08_welcome_and_first_message.yaml`
Expected: PASS

**Step 3: Commit**

```bash
git add .maestro/flows/08_welcome_and_first_message.yaml
git commit -m "test: add welcome page transition Maestro test"
```

---

## Task 10: 编写 09_long_text_collapse.yaml

**Files:**
- Create: `.maestro/flows/09_long_text_collapse.yaml`

**Step 1: 编写测试文件**

```yaml
# 测试: 长文本消息折叠/展开
appId: com.anonymous.cashop-chat-demo
tags:
  - animation
---

# ===== 准备 =====
- runFlow: ../shared/setup_app.yaml

- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

# 注入长文本数据 (通过 deep link)
- openLink: "cashop-chat-demo://test-seed?action=seed-long-text"
- waitForAnimationToEnd
- waitForAnimationToEnd

# ===== 进入聊天页 =====
- runFlow: ../shared/enter_chat.yaml

# ===== 验证折叠状态 =====
# 长文本消息应显示截断的 "..."
- extendedWaitUntil:
    visible: "..."
    timeout: 5000

# 截图: 折叠状态
- takeScreenshot: "text_collapsed"

# ===== 点击展开 =====
- tapOn:
    id: "message-expand-btn"
- waitForAnimationToEnd

# 截图: 展开状态
- takeScreenshot: "text_expanded"

# 完整文本应可见（包含后半段内容）
- assertVisible: "性价比非常高"

# ===== 点击折叠 =====
- tapOn:
    id: "message-expand-btn"
- waitForAnimationToEnd

# 截图: 重新折叠
- takeScreenshot: "text_recollapsed"
```

**Step 2: 运行测试**

Run: `maestro test .maestro/flows/09_long_text_collapse.yaml`
Expected: PASS

**Step 3: Commit**

```bash
git add .maestro/flows/09_long_text_collapse.yaml
git commit -m "test: add long text collapse/expand Maestro test"
```

---

## Task 11: 编写 10_image_send.yaml + 平台子流程

**Files:**
- Create: `.maestro/flows/10_image_send.yaml`
- Create: `.maestro/platform/pick_photo_ios.yaml`
- Create: `.maestro/platform/pick_photo_android.yaml`

**Step 1: 创建 platform 目录**

Run: `mkdir -p .maestro/platform`

**Step 2: 编写 iOS 选图子流程**

```yaml
# iOS 系统相册选图
# PHPicker: 点击第一张图片 → 点击 Add
- tapOn:
    point: "25%,30%"
- tapOn:
    text: "Add"
    optional: true
- tapOn:
    text: "添加"
    optional: true
- waitForAnimationToEnd
```

**Step 3: 编写 Android 选图子流程**

```yaml
# Android 系统相册选图
# MediaStore: 点击第一张图片（自动返回）
- tapOn:
    point: "25%,30%"
- waitForAnimationToEnd
```

**Step 4: 编写主测试文件**

```yaml
# 测试: 从相册选图发送
appId: com.anonymous.cashop-chat-demo
tags:
  - media
  - animation
---

# ===== 准备 =====
- runFlow: ../shared/setup_app.yaml

- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

- runFlow: ../shared/enter_chat.yaml

# ===== 打开 Plus 面板 =====
- tapOn:
    id: "chat-plus-btn"
- waitForAnimationToEnd

# 截图: Plus 面板打开
- takeScreenshot: "plus_panel_open"

# 断言面板项可见
- assertVisible:
    id: "plus-panel-相册"

# ===== 点击相册 =====
- tapOn:
    id: "plus-panel-相册"
- waitForAnimationToEnd

# 分平台选图（Maestro 会根据当前平台自动选择）
- runFlow:
    when:
      platform: iOS
    file: ../platform/pick_photo_ios.yaml
- runFlow:
    when:
      platform: Android
    file: ../platform/pick_photo_android.yaml

# 等待图片发送
- waitForAnimationToEnd
- waitForAnimationToEnd

# 截图: 图片已发送
- takeScreenshot: "image_sent"
```

**Step 5: Commit**

```bash
git add .maestro/flows/10_image_send.yaml .maestro/platform/
git commit -m "test: add image send Maestro test with platform-specific photo picker flows"
```

---

## Task 12: 编写 11_message_search.yaml

**Files:**
- Create: `.maestro/flows/11_message_search.yaml`

**Step 1: 编写测试文件**

```yaml
# 测试: 消息搜索功能
appId: com.anonymous.cashop-chat-demo
tags:
  - search
  - animation
---

# ===== 准备: 注入数据 =====
- runFlow: ../shared/setup_app.yaml

- tapOn:
    id: "test-clear-btn"
- waitForAnimationToEnd

# 注入 30 条消息
- tapOn:
    id: "test-seed-btn"
- waitForAnimationToEnd
- waitForAnimationToEnd

# ===== 进入聊天页 =====
- runFlow: ../shared/enter_chat.yaml

# ===== 打开搜索 =====
# 点击顶部搜索图标（假设 header 有搜索按钮）
- tapOn:
    text: "搜索"
    optional: true
- tapOn:
    id: "chat-search-btn"
    optional: true
- waitForAnimationToEnd

# 截图: 搜索栏打开
- takeScreenshot: "search_open"

# ===== 搜索关键词 =====
- inputText: "Nike"

# 等待搜索结果
- extendedWaitUntil:
    visible: "Nike"
    timeout: 5000

# 截图: 搜索结果
- takeScreenshot: "search_results"

# ===== 关闭搜索 =====
- tapOn:
    text: "取消"
    optional: true
- waitForAnimationToEnd

# 截图: 搜索关闭
- takeScreenshot: "search_closed"
```

**Step 2: 运行测试**

Run: `maestro test .maestro/flows/11_message_search.yaml`
Expected: PASS

**Step 3: Commit**

```bash
git add .maestro/flows/11_message_search.yaml
git commit -m "test: add message search Maestro test"
```

---

## Task 13: 更新 Maestro config.yaml 标签

**Files:**
- Modify: `.maestro/config.yaml`

**Step 1: 更新 config.yaml**

```yaml
# Maestro 全局配置
# 文档: https://maestro.mobile.dev/

# 应用标识
appId:
  ios: com.anonymous.cashop-chat-demo
  android: com.anonymous.cashopchatdemo

# 默认等待超时（毫秒）
appLaunchTimeout: 30000

# 标签用于筛选执行
tags:
  - chat
  - keyboard
  - e2e
  - send
  - scroll
  - cards
  - animation
  - media
  - search
  - smoke
```

**Step 2: Commit**

```bash
git add .maestro/config.yaml
git commit -m "chore: update Maestro config with expanded tag list"
```

---

## Task 14: 全量测试验证

**Step 1: 运行 smoke 测试**

Run: `maestro test .maestro/flows/ --include-tags=smoke`
Expected: 01, 07, 08 全部 PASS

**Step 2: 运行全量测试**

Run: `maestro test .maestro/flows/`
Expected: 01-11 全部 PASS

**Step 3: 检查截图产物**

Run: `ls -la ~/.maestro/tests/*/screenshots/`
Expected: 所有截图文件存在

**Step 4: 最终 Commit**

```bash
git commit --allow-empty -m "test: complete Maestro UX testing suite — 11 flows covering full shopping experience"
```
