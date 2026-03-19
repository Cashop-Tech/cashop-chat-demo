# 视频交互对齐 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 对齐参考视频交互效果——新消息淡入动画、Shopping Cart Card、Checkout Card 改版、Add to Cart 按钮反馈

**Architecture:** 4 个独立任务，按依赖顺序执行：先加动画基础（Task 1），再加新组件（Task 2），再改版已有组件（Task 3-4）。每个任务只改必要文件，频繁提交。

**Tech Stack:** React Native, react-native-reanimated, TypeScript, NativeWind

**设计文档:** `docs/plans/2026-03-19-video-interaction-alignment-design.md`

---

## Task 1: 新消息 opacity 淡入动画

**Files:**
- Modify: `src/components/chat/ChatMessageItem.tsx`
- Modify: `src/components/chat/ChatPanel.tsx`

**Step 1: 修改 ChatMessageItem — 添加 isNew prop 和淡入动画**

```tsx
// src/components/chat/ChatMessageItem.tsx
// 1. 添加 import
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { useEffect } from 'react'

// 2. Props 新增 isNew
type Props = {
  message: ChatMessage
  isNew?: boolean                    // ← 新增
  onProductPress?: (productId: string) => void
  onActionConfirm?: (actionId: string) => void
  onActionCancel?: (actionId: string) => void
  onRetry?: (messageId: string) => void
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative', reason?: string) => void
  onDismiss?: () => void
  showTimestamp?: boolean
}

// 3. 组件内部添加动画逻辑（在 const isStreamingMsg 行之后）
const opacity = useSharedValue(isNew ? 0 : 1)
useEffect(() => {
  if (isNew) {
    opacity.value = withTiming(1, { duration: 300 })
  }
}, [])
const fadeStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

// 4. 把最外层 <Pressable> 改为 Animated.View 包裹
// 在 isSystem return 之后，把：
//   <Pressable onPress={...}>
//   <View className={`flex-row ...`}>
//     ...
//   </View>
//   </Pressable>
// 改为：
//   <Animated.View style={fadeStyle}>
//   <Pressable onPress={...}>
//   <View className={`flex-row ...`}>
//     ...
//   </View>
//   </Pressable>
//   </Animated.View>
```

完整的 return 部分（非 system 消息）改为：

```tsx
return (
  <Animated.View style={fadeStyle}>
    <Pressable onPress={() => { Keyboard.dismiss(); onDismiss?.() }}>
    <View
      className={`flex-row ${isUser ? 'justify-end' : 'justify-start'} px-4 mb-3`}
    >
      {/* ... 内部代码不变 ... */}
    </View>
    </Pressable>
  </Animated.View>
)
```

**Step 2: 修改 ChatPanel — 添加 animatedIds 和 isNew 传递**

```tsx
// src/components/chat/ChatPanel.tsx

// 1. 在 listRef 附近添加 animatedIds ref
const animatedIds = useRef(new Set<string>())

// 2. 修改 renderItem 函数，在 return 之前添加 isNew 判定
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

  // ---- 新增：判定 isNew ----
  const isNew = !animatedIds.current.has(item.id) && !isLoadingHistory
  if (isNew) animatedIds.current.add(item.id)
  // ---- end ----

  return (
    <>
      <ChatMessageItem
        message={item}
        isNew={isNew}              // ← 新增
        showTimestamp={showTimestamp}
        onProductPress={handleProductPress}
        onActionConfirm={confirmAction}
        onActionCancel={cancelAction}
        onRetry={retryMessage}
        onFeedback={submitFeedback}
        onDismiss={handleDismissPanel}
      />
      {dateSeparator && <DateSeparator label={dateSeparator} />}
    </>
  )
}, [handleProductPress, confirmAction, cancelAction, retryMessage, submitFeedback, handleDismissPanel, isLoadingHistory])
```

**Step 3: 验证 App 正常启动**

Run: `npx expo start` → 在模拟器中打开 App → 进入聊天 → 发消息
Expected: 新消息带 300ms 淡入效果，历史消息无动画，流式回复无重复动画

**Step 4: Commit**

```bash
git add src/components/chat/ChatMessageItem.tsx src/components/chat/ChatPanel.tsx
git commit -m "feat: add opacity fade-in animation for new chat messages"
```

---

## Task 2: Shopping Cart Card 新组件

**Files:**
- Modify: `src/types/chat.ts`
- Create: `src/components/cards/ShoppingCartCard.tsx`
- Modify: `src/components/cards/ContentRenderer.tsx`

**Step 1: 在 chat.ts 添加类型定义**

在 `CheckoutCardData` 定义之前（第 74 行前），添加：

```typescript
export type ShoppingCartData = {
  items: Array<{
    productName: string
    price: number
    qty: number
  }>
  subtotal: number
  currency: string
  itemCount: number
  actionId: string
}
```

在 `ChatContent` union（第 9-26 行）中，在 `checkout_card` 行后面添加：

```typescript
  | { type: 'shopping_cart'; cart: ShoppingCartData }
```

**Step 2: 创建 ShoppingCartCard.tsx**

```tsx
import React, { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { ShoppingCartData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = {
  cart: ShoppingCartData
  onCheckout?: (actionId: string) => void
}

export function ShoppingCartCard({ cart, onCheckout }: Props) {
  const { t } = useTranslation()
  const [acted, setActed] = useState(false)

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      {/* 标题 */}
      <Text className="text-sm font-semibold text-gray-900 mb-3">
        🛒 Shopping Cart ({cart.itemCount} {cart.itemCount === 1 ? 'item' : 'items'})
      </Text>

      {/* 商品行 */}
      <View className="gap-y-2 mb-3">
        {cart.items.map((item, i) => (
          <View key={i} className="flex-row justify-between items-center">
            <Text className="text-[13px] text-gray-700 flex-1 mr-2" numberOfLines={1}>
              {item.productName}
            </Text>
            <Text className="text-[13px] text-gray-900">
              {formatPrice(item.price, cart.currency)} x{item.qty}
            </Text>
          </View>
        ))}
      </View>

      {/* 分隔线 + 小计 */}
      <View className="border-t border-chat-border pt-3 mb-3 flex-row justify-between items-center">
        <Text className="text-[15px] font-semibold text-gray-900">Subtotal</Text>
        <Text className="text-[15px] font-bold text-gray-900">
          {formatPrice(cart.subtotal, cart.currency)}
        </Text>
      </View>

      {/* CTA 按钮 */}
      {acted ? (
        <View className="rounded-lg py-3 items-center bg-gray-200">
          <Text className="text-gray-500 text-sm font-medium">Checkout requested</Text>
        </View>
      ) : (
        <Pressable
          testID="cart-checkout-btn"
          onPress={() => { setActed(true); onCheckout?.(cart.actionId) }}
          className="rounded-lg py-3 items-center"
          style={{ backgroundColor: '#E91E8C' }}
        >
          <Text className="text-white text-sm font-semibold">Proceed to Checkout →</Text>
        </Pressable>
      )}
    </View>
  )
}
```

**Step 3: 在 ContentRenderer.tsx 注册新组件**

```tsx
// 1. 添加 import（在已有的 import 列表末尾）
import { ShoppingCartCard } from './ShoppingCartCard'

// 2. 在 switch 的 checkout_card case 后面添加：
    case 'shopping_cart':
      return <ShoppingCartCard cart={content.cart} onCheckout={onActionConfirm} />
```

**Step 4: 验证编译通过**

Run: `npx tsc --noEmit`
Expected: 无错误

**Step 5: Commit**

```bash
git add src/types/chat.ts src/components/cards/ShoppingCartCard.tsx src/components/cards/ContentRenderer.tsx
git commit -m "feat: add Shopping Cart Card component aligned with reference video"
```

---

## Task 3: Checkout Card 改版（Order Summary 风格）

**Files:**
- Modify: `src/components/cards/CheckoutCard.tsx`

**Step 1: 重写 CheckoutCard 组件**

```tsx
import React, { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import type { CheckoutCardData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = {
  checkout: CheckoutCardData
  onConfirm?: (actionId: string) => void
  onCancel?: (actionId: string) => void
}

export function CheckoutCard({ checkout, onConfirm }: Props) {
  const [acted, setActed] = useState(false)

  const { priceBreakdown, displayCurrency: cur } = checkout
  const tax = priceBreakdown.estimatedDuty + priceBreakdown.serviceFee

  return (
    <View testID="checkout-card" className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      {/* 标题 */}
      <Text className="text-sm font-semibold text-gray-900 mb-3">✓ Order Summary</Text>

      {/* 价格明细 */}
      <View className="gap-y-2 mb-2">
        <View className="flex-row justify-between">
          <Text className="text-[13px] text-gray-500">Subtotal</Text>
          <Text className="text-[13px] text-gray-900">{formatPrice(priceBreakdown.productPrice, cur)}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-[13px] text-gray-500">Shipping</Text>
          <Text className="text-[13px] text-gray-900">{formatPrice(priceBreakdown.shippingFee, cur)}</Text>
        </View>
        <View className="flex-row justify-between">
          <Text className="text-[13px] text-gray-500">Tax (7%)</Text>
          <Text className="text-[13px] text-gray-900">{formatPrice(tax, cur)}</Text>
        </View>
      </View>

      {/* 分隔线 + Total */}
      <View className="border-t border-chat-border pt-2 mb-3 flex-row justify-between items-center">
        <Text className="text-base font-semibold text-gray-900">Total</Text>
        <Text className="text-base font-bold text-gray-900">{formatPrice(checkout.estimatedTotalPrice, cur)}</Text>
      </View>

      {/* 物流信息 */}
      <Text className="text-xs text-gray-400 mb-3">
        📦 {checkout.estimatedDeliveryDays} · Free tracking included
      </Text>

      {/* CTA 按钮 */}
      {acted ? (
        <View className="rounded-lg py-3 items-center bg-gray-200">
          <Text className="text-gray-500 text-sm font-medium">Payment confirmed</Text>
        </View>
      ) : (
        <Pressable
          testID="checkout-confirm-btn"
          onPress={() => { setActed(true); onConfirm?.(checkout.actionId) }}
          className="rounded-lg py-3 items-center"
          style={{ backgroundColor: '#E91E8C' }}
        >
          <Text className="text-white text-sm font-semibold">
            Confirm & Pay {formatPrice(checkout.estimatedTotalPrice, cur)}
          </Text>
        </Pressable>
      )}
    </View>
  )
}
```

**Step 2: 验证编译通过**

Run: `npx tsc --noEmit`
Expected: 无错误

**Step 3: Commit**

```bash
git add src/components/cards/CheckoutCard.tsx
git commit -m "refactor: redesign CheckoutCard to Order Summary style aligned with reference video"
```

---

## Task 4: Add to Cart 按钮点击反馈

**Files:**
- Modify: `src/components/cards/ProductCard.tsx`

**Step 1: 添加按压动画和状态管理**

```tsx
import React from 'react'
import { View, Text, Image, Pressable, ActivityIndicator } from 'react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import type { ProductCardData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = {
  product: ProductCardData
  onPress?: (productId: string) => void
  onAddToCart?: (productId: string) => void
  compact?: boolean
  addToCartState?: 'idle' | 'loading' | 'added'  // ← 新增
}

const STOCK_COLORS = {
  in_stock: 'text-chat-success',
  low_stock: 'text-chat-warning',
  pre_order: 'text-chat-info',
  out_of_stock: 'text-gray-400',
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

export function ProductCard({ product, onPress, onAddToCart, compact = false, addToCartState = 'idle' }: Props) {
  const { t } = useTranslation()
  const btnScale = useSharedValue(1)

  const btnAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: btnScale.value }],
  }))

  const STOCK_I18N: Record<string, string> = {
    in_stock: 'product.inStock',
    low_stock: 'product.lowStock',
    pre_order: 'product.preOrder',
    out_of_stock: 'product.outOfStock',
  }

  if (compact) {
    return (
      <Pressable onPress={() => onPress?.(product.productId)} className="w-[160px] bg-white rounded-xl border border-chat-border p-2">
        <Image source={{ uri: product.imageUrl }} className="w-full aspect-square rounded-lg bg-gray-100 mb-2" />
        <Text className="text-xs text-gray-900 font-medium" numberOfLines={2}>{product.productName}</Text>
        <Text className="text-sm font-bold text-gray-900 mt-1">{formatPrice(product.estimatedTotalPrice, product.displayCurrency)}</Text>
        <Text className="text-xs text-gray-400 line-through">{formatPrice(product.originalPrice, product.originalCurrency)}</Text>
      </Pressable>
    )
  }

  return (
    <Pressable testID={`product-card-${product.productId}`} onPress={() => onPress?.(product.productId)} className="mt-2 w-full bg-white rounded-xl border border-chat-border p-3">
      <View className="flex-row gap-x-3">
        <Image source={{ uri: product.imageUrl }} className="w-20 h-20 rounded-lg bg-gray-100" />
        <View className="flex-1">
          <Text className="text-sm font-medium text-gray-900" numberOfLines={2}>{product.productName}</Text>
          <View className="flex-row items-baseline gap-x-2 mt-1">
            <Text className="text-base font-bold text-gray-900">
              {t('product.estimatedPrice')} {formatPrice(product.estimatedTotalPrice, product.displayCurrency)}
            </Text>
            <Text className="text-xs text-gray-400 line-through">{formatPrice(product.originalPrice, product.originalCurrency)}</Text>
          </View>
          <View className="flex-row items-center gap-x-2 mt-1">
            <Text className={`text-xs ${STOCK_COLORS[product.stockStatus]}`}>{t(STOCK_I18N[product.stockStatus] ?? product.stockStatus)}</Text>
            <View className="flex-row items-center gap-x-0.5"><Ionicons name="cube-outline" size={12} color="#9CA3AF" /><Text className="text-xs text-gray-400"> {t('product.deliveryDays', { days: product.estimatedDeliveryDays })}</Text></View>
          </View>
        </View>
      </View>
      {product.recommendReason && (
        <View className="bg-yellow-50 rounded-lg px-3 py-1.5 mt-2">
          <View className="flex-row items-center gap-x-1"><Ionicons name="bulb-outline" size={12} color="#854D0E" /><Text className="text-xs text-yellow-800">{product.recommendReason}</Text></View>
        </View>
      )}
      <View className="flex-row gap-x-2 mt-2">
        <AnimatedPressable
          testID={`add-to-cart-btn-${product.productId}`}
          onPressIn={() => { btnScale.value = withTiming(0.95, { duration: 100 }) }}
          onPressOut={() => { btnScale.value = withTiming(1, { duration: 100 }) }}
          onPress={() => { if (addToCartState === 'idle') onAddToCart?.(product.productId) }}
          disabled={addToCartState !== 'idle'}
          className={`flex-1 rounded-lg py-2 items-center flex-row justify-center gap-x-1 ${
            addToCartState === 'added' ? 'bg-gray-200' : 'bg-chat-user'
          }`}
          style={[btnAnimStyle, addToCartState === 'loading' ? { opacity: 0.7 } : undefined]}
        >
          {addToCartState === 'loading' && <ActivityIndicator size="small" color="#FFFFFF" />}
          {addToCartState === 'added' && <Ionicons name="checkmark" size={14} color="#6B7280" />}
          <Text className={`text-xs font-medium ${addToCartState === 'added' ? 'text-gray-500' : 'text-white'}`}>
            {addToCartState === 'loading' ? 'Adding...' : addToCartState === 'added' ? 'Added' : t('product.addToCart')}
          </Text>
        </AnimatedPressable>
        <Pressable
          onPress={() => onPress?.(product.productId)}
          className="flex-1 border border-chat-border rounded-lg py-2 items-center"
        >
          <Text className="text-gray-700 text-xs font-medium">{t('product.viewDetail')}</Text>
        </Pressable>
      </View>
    </Pressable>
  )
}
```

**Step 2: 验证编译通过**

Run: `npx tsc --noEmit`
Expected: 无错误

**Step 3: Commit**

```bash
git add src/components/cards/ProductCard.tsx
git commit -m "feat: add press animation and loading/added states to Add to Cart button"
```

---

## Task 5: 更新 seed 数据验证完整链路

**Files:**
- Modify: `src/services/chat-test-seed.ts`

**Step 1: 在 seedRichCardMessages 中添加 shopping_cart 消息**

在 `seedRichCardMessages` 函数的 messages 数组中，在 `seed_rich_3`（加购确认）和 `seed_rich_4`（用户结算）之间插入购物车消息：

```typescript
    // 4. AI 回复加购确认 + 购物车卡片
    {
      id: `seed_rich_3_${now}`,
      role: 'assistant',
      content: [
        {
          type: 'action_confirm',
          action: {
            actionType: 'add_to_cart',
            productName: 'Winona Clear Sunscreen SPF50+ PA++++',
            skuInfo: '50ml / SPF50+ PA++++',
            price: 29.99,
            qty: 1,
            actionId: 'act_cart_001',
          },
        },
        {
          type: 'shopping_cart',
          cart: {
            items: [
              { productName: '薇诺娜舒敏保湿特护霜', price: 32, qty: 2 },
              { productName: '薇诺娜清透防晒乳 SPF50+ PA++++', price: 29.99, qty: 1 },
            ],
            subtotal: 93.99,
            currency: 'USD',
            itemCount: 3,
            actionId: 'act_proceed_checkout',
          },
        },
        { type: 'text', text: '已将薇诺娜防晒霜加入购物车，需要继续选购还是去结算？' },
      ],
      timestamp: baseTime + 80_000,
    },
```

**Step 2: 验证编译通过**

Run: `npx tsc --noEmit`
Expected: 无错误

**Step 3: Commit**

```bash
git add src/services/chat-test-seed.ts
git commit -m "feat: add shopping_cart block to seed data for full shopping flow testing"
```
