# 视频交互对齐设计

**Goal:** 对齐参考视频中的购物链路交互效果，补全 Shopping Cart Card、改版 Checkout Card、添加消息入场动画和按钮点击反馈。

**参考视频交互流程：** 搜索 → 商品列表 → Add to Cart → Shopping Cart Card → Checkout → Order Summary Card → Confirm & Pay → 继续对话

---

## 1. 新消息 opacity 淡入动画

**改动文件：** `ChatMessageItem.tsx` + `ChatPanel.tsx`

**机制：**
- `ChatPanel` 维护 `animatedIds = useRef(new Set<string>())`
- `renderItem` 中判断：`!animatedIds.current.has(item.id)` 且 `!isLoadingHistory` → 传 `isNew={true}`，并立即 add 到 Set
- `ChatMessageItem` 收到 `isNew={true}` 时，用 reanimated `useSharedValue` + `useAnimatedStyle` 做 300ms opacity 0→1 淡入
- `isNew={false}` 时 opacity 直接为 1，无动画

**安全性：**
- 纯 opacity 不改变布局尺寸 → 不干扰 `maintainVisibleContentPosition`
- `animatedIds` 是 ref 而非 state → 不触发重渲染
- FlatList 回收重挂载时 id 已在 Set 中 → 不重复播放
- 流式消息是原地更新同一条 message → 不触发

**不做的事：**
- 不加 translateY/translateX 位移
- 不用 `entering` prop
- 历史消息加载不触发动画

---

## 2. Shopping Cart Card 新组件

**新增文件：** `src/components/cards/ShoppingCartCard.tsx`
**修改文件：** `src/types/chat.ts` + `src/components/cards/ContentRenderer.tsx`

### 数据结构

```typescript
type ShoppingCartData = {
  items: Array<{
    productName: string
    price: number
    qty: number
  }>
  subtotal: number
  currency: string       // 'USD'
  itemCount: number      // 总件数
  actionId: string       // Proceed to Checkout 按钮的 action ID
}

// ChatContent 新增：
| { type: 'shopping_cart'; cart: ShoppingCartData }
```

### 视觉设计

- 外框：白色圆角卡片，1px 浅灰 border
- 标题行：🛒 **Shopping Cart (N items)** 左对齐，14px 加粗
- 商品行列表：每行左 `商品名`，右 `$价格 x数量`，13px，行间距 8px
- 分隔线：1px #F0F0F0
- 小计行：左 **Subtotal** 加粗，右 **$金额** 加粗，15px
- CTA 按钮：全宽圆角 8px，背景 #E91E8C 粉色，白字 "Proceed to Checkout →"，高 44px
- 按压态：opacity 0.85

### 交互

- 点击 CTA → `onActionConfirm(actionId)`
- 点击后变灰色 "Checkout requested"，防重复

---

## 3. Checkout Card 改版（Order Summary 风格）

**修改文件：** `src/components/cards/CheckoutCard.tsx`

### 视觉改版

- 标题行：✓ Order Summary，14px 加粗
- 价格明细表格：
  - Subtotal → 右对齐金额
  - Shipping → 右对齐金额
  - Tax (7%) → 右对齐金额
  - 分隔线
  - **Total** → 加粗 16px
- 物流行：📦 7-12 business days · Free tracking included，12px 灰色
- CTA：全宽粉色按钮 "Confirm & Pay $XX.XX"

### 与当前设计差异

| 项目 | 当前 | 改版 |
|------|------|------|
| 头部 | 商品图片+名称+价格 | ✓ Order Summary 标题 |
| 价格 | productPrice/shipping/duty/service | Subtotal/Shipping/Tax/Total |
| 收货地址 | 显示完整地址 | 移除 |
| 倒计时 | 价格有效期 | 移除 |
| CTA | 确认+修改两按钮 | 单按钮 Confirm & Pay |

### 数据映射

复用现有 `checkout_card` type，渲染层映射：
- `priceBreakdown.productPrice` → Subtotal
- `priceBreakdown.shippingFee` → Shipping
- `priceBreakdown.estimatedDuty + serviceFee` → Tax
- `estimatedTotalPrice` → Total

---

## 4. Add to Cart 按钮点击反馈

**修改文件：** `src/components/cards/ProductCard.tsx`

### 动画

- 按压态：reanimated scale 0.95 + opacity 0.85，100ms，onPressIn/onPressOut 驱动
- 点击后 loading 态：文字 "Adding..." + ActivityIndicator，背景变浅
- 已加购态：✓ Added，灰色背景，禁用

### Props 新增

- `buttonState?: 'idle' | 'loading' | 'added'` — 由父级控制
