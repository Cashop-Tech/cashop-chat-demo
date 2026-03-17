# Conversational Shopping Demo Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a mobile interactive prototype of Cashop's conversational shopping experience — a fully functional AI chat interface with 14 card types, mock streaming responses, and Bottom Sheet scene invocation.

**Architecture:** Expo Router file-based routing with 5-tab layout. Zustand store manages chat state with streaming support. A mock stream simulator replaces real SSE, delivering character-by-character text and block-by-block cards via callbacks. FlashList (inverted) renders message history; streaming message renders outside the list as a sticky bottom element. NativeWind for styling, i18next for 8-language i18n.

**Tech Stack:** Expo 55, React Native 0.83, React 19, Expo Router 5, Zustand 5, NativeWind 4, Reanimated 3, Gesture Handler, @gorhom/bottom-sheet 5, @shopify/flash-list 2, i18next 25, react-i18next 16, expo-localization 55

**Design Doc:** `docs/plans/2026-03-17-conversational-shopping-demo-design.md`

---

## Phase 1: Project Scaffolding

### Task 1: Create Expo Project & Install Dependencies

**Files:**
- Create: `package.json`
- Create: `app.json`
- Create: `tsconfig.json`
- Create: `.gitignore`

**Step 1: Create project**

Run:
```bash
cd /Users/mengxiang/Desktop
npx create-expo-app@latest cashop-chat-demo --template blank-typescript
```
Expected: Project created with Expo 55 + RN 0.83 + React 19

**Step 2: Install core dependencies**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx expo install expo-router expo-linking expo-constants expo-splash-screen expo-localization react-native-safe-area-context react-native-screens react-native-reanimated react-native-gesture-handler
```
Expected: All packages installed without errors

**Step 3: Install UI & state dependencies**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npm install zustand @gorhom/bottom-sheet @shopify/flash-list i18next react-i18next
```
Expected: All packages installed

**Step 4: Install NativeWind**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx expo install nativewind tailwindcss
```
Expected: NativeWind 4 + Tailwind installed

**Step 5: Install test dependencies**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npm install -D jest @testing-library/react-native @testing-library/jest-native jest-expo @types/jest
```
Expected: Test tooling installed

**Step 6: Update package.json entry point**

Change `"main"` in package.json from `"index.ts"` to `"expo-router/entry"`. Add test script.

```json
{
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "ios": "expo start --ios",
    "web": "expo start --web",
    "test": "jest --watchAll=false",
    "test:watch": "jest",
    "lint": "expo lint"
  }
}
```

**Step 7: Configure app.json**

```json
{
  "expo": {
    "name": "Cashop Chat Demo",
    "slug": "cashop-chat-demo",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "light",
    "scheme": "cashop-chat-demo",
    "splash": {
      "image": "./assets/splash-icon.png",
      "resizeMode": "contain",
      "backgroundColor": "#ffffff"
    },
    "ios": {
      "supportsTablet": true
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#ffffff"
      }
    },
    "web": {
      "favicon": "./assets/favicon.png",
      "bundler": "metro"
    },
    "plugins": [
      "expo-router",
      "expo-localization"
    ]
  }
}
```

**Step 8: Remove old entry files**

Delete `App.tsx` and `index.ts` (replaced by expo-router/entry).

**Step 9: Verify project starts**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx expo start --ios
```
Expected: Expo starts without crash (will show error about missing app/ routes, that's OK)

**Step 10: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add -A
git commit -m "feat: scaffold Expo 55 project with all dependencies"
```

---

### Task 2: Configure NativeWind + Tailwind

**Files:**
- Create: `tailwind.config.js`
- Create: `global.css`
- Create: `nativewind-env.d.ts`
- Modify: `tsconfig.json`
- Create: `metro.config.js`
- Create: `babel.config.js`

**Step 1: Create tailwind.config.js**

```javascript
// tailwind.config.js
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        'chat-user': '#000000',
        'chat-ai': '#F5F5F5',
        'chat-border': '#E5E5E5',
        'chat-success': '#22C55E',
        'chat-warning': '#F59E0B',
        'chat-error': '#EF4444',
        'chat-info': '#3B82F6',
      },
    },
  },
  plugins: [],
};
```

**Step 2: Create global.css**

```css
/* global.css */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**Step 3: Create nativewind-env.d.ts**

```typescript
/// <reference types="nativewind/types" />
```

**Step 4: Create babel.config.js**

```javascript
// babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: [
      "react-native-reanimated/plugin",
    ],
  };
};
```

**Step 5: Create metro.config.js**

```javascript
// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

module.exports = withNativeWind(config, { input: "./global.css" });
```

**Step 6: Update tsconfig.json**

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": [
    "**/*.ts",
    "**/*.tsx",
    ".expo/types/**/*.ts",
    "expo-env.d.ts",
    "nativewind-env.d.ts"
  ]
}
```

**Step 7: Configure jest (jest.config.js)**

```javascript
// jest.config.js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterSetup: [],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|nativewind|react-native-reanimated)',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
```

**Step 8: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add tailwind.config.js global.css nativewind-env.d.ts babel.config.js metro.config.js tsconfig.json jest.config.js
git commit -m "feat: configure NativeWind 4, Tailwind CSS, and Jest"
```

---

## Phase 2: Foundation (Types, Utils, i18n)

### Task 3: Chat Type Definitions

**Files:**
- Create: `src/types/chat.ts`

**Step 1: Write type definitions**

```typescript
// src/types/chat.ts

export type ChatMessage = {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: ChatContent[]
  timestamp: number
}

export type ChatContent =
  | { type: 'text'; text: string }
  | { type: 'product_card'; product: ProductCardData }
  | { type: 'product_list'; products: ProductCardData[] }
  | { type: 'order_card'; order: OrderCardData }
  | { type: 'logistics_card'; logistics: MultiSegmentLogisticsData }
  | { type: 'action_confirm'; action: ActionConfirmData }
  | { type: 'checkout_card'; checkout: CheckoutCardData }
  | { type: 'size_recommendation'; size: SizeRecommendData }
  | { type: 'duty_calculator'; duty: DutyCalculatorData }
  | { type: 'shipping_compare'; options: ShippingOptionData[] }
  | { type: 'price_breakdown'; breakdown: PriceBreakdownData }
  | { type: 'restricted_item_warning'; warning: RestrictedItemData }
  | { type: 'disclaimer'; text: string }
  | { type: 'system_notification'; notification: SystemNotification }
  | { type: 'quick_replies'; replies: QuickReply[] }
  | { type: 'feedback_request'; messageId: string }

export type ProductCardData = {
  productId: string
  productName: string
  imageUrl: string
  originalPrice: number
  originalCurrency: string
  estimatedTotalPrice: number
  displayCurrency: string
  estimatedDeliveryDays: string
  authenticity: string
  stockStatus: 'in_stock' | 'low_stock' | 'pre_order' | 'out_of_stock'
  sourcingChannel?: string
  recommendReason?: string
  restrictionInfo?: string
}

export type OrderCardData = {
  orderNo: string
  status: string
  items: { productName: string; imageUrl: string; qty: number; price: number }[]
  totalPrice: number
  createdAt: number
}

export type LogisticsSegment = {
  status: 'completed' | 'in_progress' | 'pending'
  label: string
  timestamp?: string
}

export type MultiSegmentLogisticsData = {
  orderNo: string
  segments: LogisticsSegment[]
  estimatedArrival: string
}

export type ActionConfirmData = {
  actionType: 'add_to_cart' | 'remove' | 'delete'
  productName: string
  skuInfo?: string
  price: number
  qty: number
  actionId: string
}

export type CheckoutCardData = {
  productName: string
  imageUrl: string
  originalPrice: number
  originalCurrency: string
  estimatedTotalPrice: number
  priceBreakdown: {
    productPrice: number
    shippingFee: number
    estimatedDuty: number
    serviceFee: number
  }
  address: {
    name: string
    phone: string
    addressLine: string
  }
  estimatedDeliveryDays: string
  priceValidUntil: number
  actionId: string
}

export type SizeRecommendData = {
  productName: string
  recommendedSize: string
  sizeChart: { size: string; bust?: string; waist?: string; length?: string }[]
  reason: string
}

export type DutyCalculatorData = {
  productName: string
  category: string
  dutyRate: string
  estimatedDuty: number
  disclaimer: string
}

export type ShippingOptionData = {
  method: string
  estimatedDays: string
  price: number
  features: string[]
}

export type PriceBreakdownData = {
  items: { label: string; amount: number }[]
  total: number
  currency: string
}

export type RestrictedItemData = {
  reason: string
  category: string
}

export type SystemNotification = {
  title: string
  message: string
  level: 'info' | 'warning' | 'error'
}

export type QuickReply = {
  text: string
  style: 'primary' | 'secondary' | 'destructive'
  action?: string
}

export type ChatSession = {
  id: string
  title: string
  lastMessage: string
  updatedAt: number
  messageCount: number
}

export type ChatContext = {
  source: 'product_detail' | 'search' | 'cart' | 'order' | 'manual'
  data: ProductContext | SearchContext | CartContext | OrderContext
  userRole: 'Guest' | 'Consumer' | 'VIP' | 'Seller'
}

export type ProductContext = {
  productId: string
  productName: string
  skuId?: string
  price: number
  imageUrl: string
}

export type SearchContext = {
  keyword: string
  resultCount: number
}

export type CartContext = {
  items: { productId: string; productName: string; qty: number; weight?: number }[]
  totalWeight?: number
  packageCapacityRemaining?: number
}

export type OrderContext = {
  orderNo: string
  status: string
}
```

**Step 2: Verify types compile**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx tsc --noEmit src/types/chat.ts 2>&1 || echo "Type check via full project later"
```
Expected: No errors (or deferred to full project type-check)

**Step 3: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/types/chat.ts
git commit -m "feat: add all chat type definitions (14 content types)"
```

---

### Task 4: Utility Functions

**Files:**
- Create: `src/utils/format.ts`
- Create: `src/utils/__tests__/format.test.ts`

**Step 1: Write failing tests**

```typescript
// src/utils/__tests__/format.test.ts
import { formatPrice, formatCountdown } from '../format'

describe('formatPrice', () => {
  it('formats CNY price with ¥ symbol', () => {
    expect(formatPrice(899, 'CNY')).toBe('¥899')
  })

  it('formats large number with commas', () => {
    expect(formatPrice(12800, 'JPY')).toBe('¥12,800')
  })

  it('formats USD with $ symbol', () => {
    expect(formatPrice(99, 'USD')).toBe('$99')
  })

  it('uses currency code as fallback symbol', () => {
    expect(formatPrice(100, 'GBP')).toBe('GBP100')
  })

  it('defaults to CNY when no currency provided', () => {
    expect(formatPrice(500)).toBe('¥500')
  })
})

describe('formatCountdown', () => {
  it('returns formatted time for future timestamp', () => {
    const future = Date.now() + 5 * 60 * 1000 + 30 * 1000 // 5:30
    const result = formatCountdown(future)
    expect(result).toMatch(/^5:3[0-1]$/) // Allow 1s tolerance
  })

  it('returns expired for past timestamp', () => {
    const past = Date.now() - 1000
    expect(formatCountdown(past)).toBe('已过期')
  })
})
```

**Step 2: Run tests to verify they fail**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx jest src/utils/__tests__/format.test.ts --no-coverage 2>&1 | tail -5
```
Expected: FAIL — Cannot find module '../format'

**Step 3: Implement format utils**

```typescript
// src/utils/format.ts

const CURRENCY_SYMBOLS: Record<string, string> = {
  CNY: '¥',
  JPY: '¥',
  USD: '$',
  EUR: '€',
}

export function formatPrice(amount: number, currency: string = 'CNY'): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? currency
  return `${symbol}${amount.toLocaleString('en-US')}`
}

export function formatCountdown(targetTime: number): string {
  const diff = targetTime - Date.now()
  if (diff <= 0) return '已过期'
  const minutes = Math.floor(diff / 60000)
  const seconds = Math.floor((diff % 60000) / 1000)
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}
```

**Step 4: Run tests to verify they pass**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx jest src/utils/__tests__/format.test.ts --no-coverage 2>&1 | tail -5
```
Expected: PASS — all tests passing

**Step 5: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/utils/format.ts src/utils/__tests__/format.test.ts
git commit -m "feat: add formatPrice and formatCountdown utils with tests"
```

---

### Task 5: i18n Setup

**Files:**
- Create: `src/i18n/index.ts`
- Create: `src/i18n/locales/zh.json`
- Create: `src/i18n/locales/en.json`
- Create: `src/i18n/locales/ja.json`
- Create: `src/i18n/locales/de.json`
- Create: `src/i18n/locales/fr.json`
- Create: `src/i18n/locales/it.json`
- Create: `src/i18n/locales/es.json`
- Create: `src/i18n/locales/tr.json`

**Step 1: Create Chinese translations (complete)**

```json
{
  "chat": {
    "title": "Cashop 购物助手",
    "welcome": "Hi！我是你的跨境购物助手，有什么可以帮你？",
    "welcomePersonalized": "我注意到你最近在看 Nike 运动鞋，要我帮你比个价吗？",
    "inputPlaceholder": "输入消息...",
    "tryAsk": "试试问我：",
    "tryAskExample": "帮我找一双 AJ1 黑红 43 码",
    "stopGenerating": "停止生成",
    "history": "历史记录",
    "quickActions": {
      "find": "找货",
      "logistics": "查物流",
      "outfit": "搭配",
      "size": "尺码"
    },
    "feedback": {
      "helpful": "有帮助",
      "notHelpful": "没帮助",
      "reasons": {
        "inaccurate": "推荐不准",
        "wrongPrice": "价格信息有误",
        "misunderstood": "没有理解我的意思",
        "other": "其他"
      }
    }
  },
  "product": {
    "estimatedPrice": "到手约",
    "originalPrice": "原价",
    "estimatedDelivery": "预估到货",
    "authenticity": "正品保障",
    "addToCart": "加购",
    "viewDetail": "查看详情",
    "askAI": "问AI",
    "inStock": "有货",
    "lowStock": "库存紧张",
    "preOrder": "预购",
    "outOfStock": "已售罄",
    "recommendReason": "推荐理由"
  },
  "action": {
    "confirm": "确认",
    "cancel": "取消",
    "confirmAddToCart": "确认加购",
    "confirmPayment": "确认支付",
    "modify": "修改",
    "addedToCart": "已加入购物车"
  },
  "checkout": {
    "title": "确认下单",
    "productPrice": "商品价",
    "shippingFee": "国际运费",
    "estimatedDuty": "预估关税",
    "serviceFee": "代购服务费",
    "total": "合计",
    "priceValidUntil": "价格有效至",
    "estimatedDelivery": "预估到手"
  },
  "logistics": {
    "title": "物流状态",
    "estimatedArrival": "预计到达",
    "viewDetail": "查看详情",
    "contactSupport": "咨询客服"
  },
  "duty": {
    "title": "关税预估",
    "category": "申报品类",
    "rate": "税率",
    "estimated": "预估关税",
    "disclaimer": "仅供参考，实际税费以海关核定为准"
  },
  "size": {
    "title": "尺码推荐",
    "recommended": "推荐尺码",
    "sizeChart": "尺码对照表",
    "reason": "推荐理由"
  },
  "shipping": {
    "title": "物流方式对比",
    "method": "物流方式",
    "estimatedDays": "预估时效",
    "price": "运费",
    "features": "特点"
  },
  "restricted": {
    "title": "无法代购提醒",
    "description": "该商品属于跨境禁运/限制品类",
    "viewList": "查看禁运品清单",
    "changProduct": "换个商品"
  },
  "order": {
    "title": "订单",
    "status": "状态"
  },
  "priceBreakdown": {
    "title": "费用明细"
  },
  "tabs": {
    "home": "首页",
    "category": "分类",
    "chat": "AI",
    "cart": "购物车",
    "profile": "我的"
  },
  "placeholder": {
    "comingSoon": "即将上线",
    "pageDescription": "此页面仅为演示占位"
  }
}
```

**Step 2: Create English translations (complete)**

```json
{
  "chat": {
    "title": "Cashop Shopping Assistant",
    "welcome": "Hi! I'm your cross-border shopping assistant. How can I help?",
    "welcomePersonalized": "I noticed you've been looking at Nike sneakers. Want me to compare prices?",
    "inputPlaceholder": "Type a message...",
    "tryAsk": "Try asking:",
    "tryAskExample": "Find me an AJ1 Black Red size 43",
    "stopGenerating": "Stop generating",
    "history": "History",
    "quickActions": {
      "find": "Find",
      "logistics": "Track",
      "outfit": "Style",
      "size": "Size"
    },
    "feedback": {
      "helpful": "Helpful",
      "notHelpful": "Not helpful",
      "reasons": {
        "inaccurate": "Inaccurate recommendation",
        "wrongPrice": "Wrong price info",
        "misunderstood": "Didn't understand me",
        "other": "Other"
      }
    }
  },
  "product": {
    "estimatedPrice": "Est. total",
    "originalPrice": "Original",
    "estimatedDelivery": "Est. delivery",
    "authenticity": "Authentic guaranteed",
    "addToCart": "Add to Cart",
    "viewDetail": "View Detail",
    "askAI": "Ask AI",
    "inStock": "In Stock",
    "lowStock": "Low Stock",
    "preOrder": "Pre-order",
    "outOfStock": "Sold Out",
    "recommendReason": "Why we recommend"
  },
  "action": {
    "confirm": "Confirm",
    "cancel": "Cancel",
    "confirmAddToCart": "Confirm Add to Cart",
    "confirmPayment": "Confirm Payment",
    "modify": "Modify",
    "addedToCart": "Added to cart"
  },
  "checkout": {
    "title": "Confirm Order",
    "productPrice": "Product",
    "shippingFee": "Intl. Shipping",
    "estimatedDuty": "Est. Duty",
    "serviceFee": "Service Fee",
    "total": "Total",
    "priceValidUntil": "Price valid until",
    "estimatedDelivery": "Est. delivery"
  },
  "logistics": {
    "title": "Shipping Status",
    "estimatedArrival": "Est. arrival",
    "viewDetail": "View Detail",
    "contactSupport": "Contact Support"
  },
  "duty": {
    "title": "Duty Estimate",
    "category": "Category",
    "rate": "Rate",
    "estimated": "Est. Duty",
    "disclaimer": "For reference only. Actual duty subject to customs assessment."
  },
  "size": {
    "title": "Size Recommendation",
    "recommended": "Recommended Size",
    "sizeChart": "Size Chart",
    "reason": "Why this size"
  },
  "shipping": {
    "title": "Shipping Comparison",
    "method": "Method",
    "estimatedDays": "Est. Days",
    "price": "Price",
    "features": "Features"
  },
  "restricted": {
    "title": "Cannot Purchase",
    "description": "This item is restricted for cross-border shipping",
    "viewList": "View restricted items",
    "changProduct": "Find another product"
  },
  "order": {
    "title": "Order",
    "status": "Status"
  },
  "priceBreakdown": {
    "title": "Price Breakdown"
  },
  "tabs": {
    "home": "Home",
    "category": "Category",
    "chat": "AI",
    "cart": "Cart",
    "profile": "Profile"
  },
  "placeholder": {
    "comingSoon": "Coming Soon",
    "pageDescription": "This page is a demo placeholder"
  }
}
```

**Step 3: Create placeholder locale files (ja, de, fr, it, es, tr)**

Each file contains the same keys as en.json but values prefixed with language code. Example for ja.json:

```json
{
  "chat": {
    "title": "Cashop ショッピングアシスタント",
    "welcome": "こんにちは！越境ショッピングアシスタントです。何かお手伝いしましょうか？",
    "welcomePersonalized": "[ja] Nike...",
    "inputPlaceholder": "メッセージを入力...",
    "tryAsk": "質問してみて：",
    "tryAskExample": "[ja] AJ1...",
    "stopGenerating": "生成を停止",
    "history": "履歴",
    "quickActions": { "find": "探す", "logistics": "配送", "outfit": "コーデ", "size": "サイズ" },
    "feedback": { "helpful": "[ja]", "notHelpful": "[ja]", "reasons": { "inaccurate": "[ja]", "wrongPrice": "[ja]", "misunderstood": "[ja]", "other": "[ja]" } }
  },
  "product": { "estimatedPrice": "[ja]", "originalPrice": "[ja]", "estimatedDelivery": "[ja]", "authenticity": "[ja]", "addToCart": "カートに追加", "viewDetail": "詳細", "askAI": "AIに聞く", "inStock": "[ja]", "lowStock": "[ja]", "preOrder": "[ja]", "outOfStock": "[ja]", "recommendReason": "[ja]" },
  "action": { "confirm": "確認", "cancel": "キャンセル", "confirmAddToCart": "[ja]", "confirmPayment": "[ja]", "modify": "[ja]", "addedToCart": "[ja]" },
  "checkout": { "title": "[ja]", "productPrice": "[ja]", "shippingFee": "[ja]", "estimatedDuty": "[ja]", "serviceFee": "[ja]", "total": "[ja]", "priceValidUntil": "[ja]", "estimatedDelivery": "[ja]" },
  "logistics": { "title": "[ja]", "estimatedArrival": "[ja]", "viewDetail": "[ja]", "contactSupport": "[ja]" },
  "duty": { "title": "[ja]", "category": "[ja]", "rate": "[ja]", "estimated": "[ja]", "disclaimer": "[ja]" },
  "size": { "title": "[ja]", "recommended": "[ja]", "sizeChart": "[ja]", "reason": "[ja]" },
  "shipping": { "title": "[ja]", "method": "[ja]", "estimatedDays": "[ja]", "price": "[ja]", "features": "[ja]" },
  "restricted": { "title": "[ja]", "description": "[ja]", "viewList": "[ja]", "changProduct": "[ja]" },
  "order": { "title": "[ja]", "status": "[ja]" },
  "priceBreakdown": { "title": "[ja]" },
  "tabs": { "home": "ホーム", "category": "カテゴリ", "chat": "AI", "cart": "カート", "profile": "マイページ" },
  "placeholder": { "comingSoon": "[ja]", "pageDescription": "[ja]" }
}
```

For de/fr/it/es/tr: same structure, all values `"[xx]"` placeholder except tabs which get their native labels.

**Step 4: Create i18n initializer**

```typescript
// src/i18n/index.ts
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import * as Localization from 'expo-localization'

import zh from './locales/zh.json'
import en from './locales/en.json'
import ja from './locales/ja.json'
import de from './locales/de.json'
import fr from './locales/fr.json'
import it from './locales/it.json'
import es from './locales/es.json'
import tr from './locales/tr.json'

const resources = {
  zh: { translation: zh },
  en: { translation: en },
  ja: { translation: ja },
  de: { translation: de },
  fr: { translation: fr },
  it: { translation: it },
  es: { translation: es },
  tr: { translation: tr },
}

const deviceLanguage = Localization.getLocales()[0]?.languageCode ?? 'zh'
const supportedLangs = Object.keys(resources)
const defaultLang = supportedLangs.includes(deviceLanguage) ? deviceLanguage : 'zh'

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: defaultLang,
    fallbackLng: 'zh',
    interpolation: {
      escapeValue: false,
    },
  })

export default i18n
```

**Step 5: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/i18n/ src/types/
git commit -m "feat: add i18n setup with 8 locales (zh/en complete, 6 placeholder)"
```

---

## Phase 3: Mock Engine

### Task 6: Mock Product Data

**Files:**
- Create: `src/mock/data.ts`

**Step 1: Create mock data**

```typescript
// src/mock/data.ts
import type { ProductCardData } from '@/types/chat'

export const mockProducts: ProductCardData[] = [
  {
    productId: 'p001',
    productName: 'Nike Dunk Low Retro "Panda"',
    imageUrl: 'https://picsum.photos/seed/nike-dunk/400/400',
    originalPrice: 12800,
    originalCurrency: 'JPY',
    estimatedTotalPrice: 899,
    displayCurrency: 'CNY',
    estimatedDeliveryDays: '7-14',
    authenticity: '官方渠道采购 · 支持验货',
    stockStatus: 'in_stock',
    sourcingChannel: '日本官网',
    recommendReason: '比国内专柜便宜 40%',
  },
  {
    productId: 'p002',
    productName: 'New Balance 990v6 灰色',
    imageUrl: 'https://picsum.photos/seed/nb990/400/400',
    originalPrice: 22000,
    originalCurrency: 'JPY',
    estimatedTotalPrice: 1299,
    displayCurrency: 'CNY',
    estimatedDeliveryDays: '10-18',
    authenticity: '日本专柜采购 · 正品保障',
    stockStatus: 'in_stock',
    sourcingChannel: '日本专柜',
    recommendReason: '经典配色，日本限定',
  },
  {
    productId: 'p003',
    productName: 'ASICS Gel-Kayano 14 银色',
    imageUrl: 'https://picsum.photos/seed/asics/400/400',
    originalPrice: 18500,
    originalCurrency: 'JPY',
    estimatedTotalPrice: 1089,
    displayCurrency: 'CNY',
    estimatedDeliveryDays: '7-14',
    authenticity: '官方渠道采购',
    stockStatus: 'low_stock',
    sourcingChannel: '日本官网',
    recommendReason: '热门款式，库存紧张',
  },
  {
    productId: 'p004',
    productName: 'SK-II 神仙水 230ml',
    imageUrl: 'https://picsum.photos/seed/skii/400/400',
    originalPrice: 23100,
    originalCurrency: 'JPY',
    estimatedTotalPrice: 1180,
    displayCurrency: 'CNY',
    estimatedDeliveryDays: '5-10',
    authenticity: '日本免税店采购',
    stockStatus: 'in_stock',
    sourcingChannel: '日本免税店',
    recommendReason: '比国内专柜便宜 35%，免税价',
  },
  {
    productId: 'p005',
    productName: 'Loewe Puzzle Small 手提包',
    imageUrl: 'https://picsum.photos/seed/loewe/400/400',
    originalPrice: 355000,
    originalCurrency: 'JPY',
    estimatedTotalPrice: 15800,
    displayCurrency: 'CNY',
    estimatedDeliveryDays: '10-20',
    authenticity: '日本专柜采购 · 支持验货',
    stockStatus: 'in_stock',
    sourcingChannel: '日本专柜',
    recommendReason: '日本价差约 20%',
  },
]
```

**Step 2: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/mock/data.ts
git commit -m "feat: add mock product data (5 products across categories)"
```

---

### Task 7: Stream Simulator

**Files:**
- Create: `src/mock/stream-simulator.ts`
- Create: `src/mock/conversations.ts`
- Create: `src/mock/__tests__/stream-simulator.test.ts`

**Step 1: Write failing test**

```typescript
// src/mock/__tests__/stream-simulator.test.ts
import { simulateStream } from '../stream-simulator'

describe('simulateStream', () => {
  it('calls onTextDelta for text content', async () => {
    const deltas: string[] = []
    const done = jest.fn()

    const cancel = simulateStream('帮我找 Nike', {
      onTextDelta: (d) => deltas.push(d),
      onContentBlock: jest.fn(),
      onQuickReplies: jest.fn(),
      onDone: done,
    })

    // Wait for stream to complete
    await new Promise(resolve => setTimeout(resolve, 5000))

    expect(deltas.length).toBeGreaterThan(0)
    expect(done).toHaveBeenCalledTimes(1)
  }, 10000)

  it('calls onContentBlock for card content', async () => {
    const blocks: any[] = []
    const done = jest.fn()

    simulateStream('帮我找 Nike Dunk', {
      onTextDelta: jest.fn(),
      onContentBlock: (b) => blocks.push(b),
      onQuickReplies: jest.fn(),
      onDone: done,
    })

    await new Promise(resolve => setTimeout(resolve, 8000))

    expect(blocks.length).toBeGreaterThan(0)
    expect(blocks[0].type).toBe('product_card')
    expect(done).toHaveBeenCalled()
  }, 15000)

  it('returns cancel function that stops streaming', async () => {
    const deltas: string[] = []
    const done = jest.fn()

    const cancel = simulateStream('帮我搭配', {
      onTextDelta: (d) => deltas.push(d),
      onContentBlock: jest.fn(),
      onQuickReplies: jest.fn(),
      onDone: done,
    })

    await new Promise(resolve => setTimeout(resolve, 200))
    cancel()
    const countAtCancel = deltas.length

    await new Promise(resolve => setTimeout(resolve, 2000))
    expect(deltas.length).toBe(countAtCancel) // No more deltas after cancel
    expect(done).not.toHaveBeenCalled()
  }, 5000)

  it('returns default response for unknown input', async () => {
    const deltas: string[] = []
    const done = jest.fn()

    simulateStream('xyzabc随机输入', {
      onTextDelta: (d) => deltas.push(d),
      onContentBlock: jest.fn(),
      onQuickReplies: jest.fn(),
      onDone: done,
    })

    await new Promise(resolve => setTimeout(resolve, 5000))
    expect(deltas.length).toBeGreaterThan(0)
    expect(done).toHaveBeenCalled()
  }, 10000)
})
```

**Step 2: Run test to verify it fails**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx jest src/mock/__tests__/stream-simulator.test.ts --no-coverage 2>&1 | tail -5
```
Expected: FAIL — Cannot find module '../stream-simulator'

**Step 3: Create conversation definitions**

```typescript
// src/mock/conversations.ts
import type { ChatContent, QuickReply } from '@/types/chat'
import { mockProducts } from './data'

export type ConversationRule = {
  trigger: RegExp
  contents: ChatContent[]
  quickReplies: QuickReply[]
}

export const conversationRules: ConversationRule[] = [
  // 1. Nike / 单品推荐
  {
    trigger: /nike|dunk|熊猫|panda/i,
    contents: [
      { type: 'text', text: '找到了！这是目前最热门的 Nike Dunk Low 熊猫配色，日本直邮价格很有优势 👇' },
      { type: 'product_card', product: mockProducts[0] },
    ],
    quickReplies: [
      { text: '加购', style: 'primary', action: 'add_to_cart' },
      { text: '算到手价', style: 'secondary', action: 'price_breakdown' },
      { text: '看尺码', style: 'secondary', action: 'size_guide' },
      { text: '有其他颜色吗', style: 'secondary' },
    ],
  },
  // 2. 运动鞋 / 多品推荐
  {
    trigger: /运动鞋|鞋|找货|sneaker|帮我找/i,
    contents: [
      { type: 'text', text: '为你找到 3 款高性价比运动鞋，按到手价从低到高排列：' },
      { type: 'product_list', products: mockProducts.slice(0, 3) },
    ],
    quickReplies: [
      { text: '买最便宜的', style: 'primary' },
      { text: '帮我比价', style: 'secondary' },
      { text: '还有别的推荐吗', style: 'secondary' },
    ],
  },
  // 3. 尺码推荐
  {
    trigger: /尺码|码数|size|身高|体重/i,
    contents: [
      {
        type: 'size_recommendation',
        size: {
          productName: 'Nike Dunk Low',
          recommendedSize: 'JP 27.0 (US 9 / CN 42.5)',
          sizeChart: [
            { size: 'JP 26.0 / CN 41', length: '26.0cm' },
            { size: 'JP 26.5 / CN 42', length: '26.5cm' },
            { size: 'JP 27.0 / CN 42.5', length: '27.0cm' },
            { size: 'JP 27.5 / CN 43', length: '27.5cm' },
            { size: 'JP 28.0 / CN 44', length: '28.0cm' },
          ],
          reason: '根据你的身高 175cm 体重 70kg，建议选 JP 27.0（CN 42.5）。Nike Dunk 偏小半码，建议比平时大半码。',
        },
      },
    ],
    quickReplies: [
      { text: '就选这个码', style: 'primary' },
      { text: '再看看其他码', style: 'secondary' },
    ],
  },
  // 4. 关税
  {
    trigger: /关税|税率?|duty|海关/i,
    contents: [
      {
        type: 'duty_calculator',
        duty: {
          productName: 'Nike Dunk Low',
          category: '运动鞋',
          dutyRate: '30%',
          estimatedDuty: 180,
          disclaimer: '关税预估仅供参考，实际税费以海关核定为准',
        },
      },
    ],
    quickReplies: [
      { text: '算上关税到手多少', style: 'primary' },
      { text: '有免税的渠道吗', style: 'secondary' },
    ],
  },
  // 5. 物流
  {
    trigger: /物流|包裹|快递|到哪|查物流|运输/i,
    contents: [
      { type: 'text', text: '你最近的包裹状态如下：' },
      {
        type: 'logistics_card',
        logistics: {
          orderNo: 'CSP20260316001',
          segments: [
            { status: 'completed', label: '日本采购完成', timestamp: '03-14 10:00' },
            { status: 'completed', label: '日本境内发货', timestamp: '03-14 14:30' },
            { status: 'in_progress', label: '国际运输中', timestamp: '03-15 09:00' },
            { status: 'pending', label: '海关清关' },
            { status: 'pending', label: '国内配送' },
          ],
          estimatedArrival: '03-25 ~ 03-30',
        },
      },
    ],
    quickReplies: [
      { text: '能加急吗', style: 'secondary' },
      { text: '转人工客服', style: 'secondary' },
    ],
  },
  // 6. 加购
  {
    trigger: /加购|加入购物车|add.?to.?cart/i,
    contents: [
      {
        type: 'action_confirm',
        action: {
          actionType: 'add_to_cart',
          productName: 'Nike Dunk Low "Panda"',
          skuInfo: '黑白 / JP 27.0 / CN 42.5',
          price: 899,
          qty: 1,
          actionId: 'act_001',
        },
      },
    ],
    quickReplies: [],
  },
  // 7. 下单/支付
  {
    trigger: /下单|支付|checkout|结算|确认支付/i,
    contents: [
      {
        type: 'checkout_card',
        checkout: {
          productName: 'Nike Dunk Low "Panda" 42.5 码',
          imageUrl: 'https://picsum.photos/seed/nike-dunk/400/400',
          originalPrice: 12800,
          originalCurrency: 'JPY',
          estimatedTotalPrice: 899,
          priceBreakdown: {
            productPrice: 780,
            shippingFee: 60,
            estimatedDuty: 49,
            serviceFee: 10,
          },
          address: {
            name: '张三',
            phone: '138****1234',
            addressLine: '上海市浦东新区陆家嘴环路 1000 号',
          },
          estimatedDeliveryDays: '7-14 个工作日',
          priceValidUntil: Date.now() + 30 * 60 * 1000,
          actionId: 'checkout_001',
        },
      },
    ],
    quickReplies: [],
  },
  // 8. SK-II/护肤 → 组合回复
  {
    trigger: /sk-?ii|神仙水|资生堂|化妆品|护肤/i,
    contents: [
      { type: 'text', text: '日本买 SK-II 确实划算！免税店价格优势很大 👇' },
      { type: 'product_card', product: mockProducts[3] },
      {
        type: 'duty_calculator',
        duty: {
          productName: 'SK-II 神仙水 230ml',
          category: '化妆品',
          dutyRate: '50%',
          estimatedDuty: 245,
          disclaimer: '关税预估仅供参考，实际税费以海关核定为准',
        },
      },
      { type: 'disclaimer', text: '⚠️ 化妆品关税较高，建议关注是否走行邮税（低于 50 元免征）' },
    ],
    quickReplies: [
      { text: '加购', style: 'primary', action: 'add_to_cart' },
      { text: '算到手价', style: 'secondary' },
      { text: '凑单还差多少包邮', style: 'secondary' },
    ],
  },
  // 9. 搭配
  {
    trigger: /搭配|配什么|穿搭|outfit|风格/i,
    contents: [
      {
        type: 'text',
        text: '搭配 Nike Dunk Low 熊猫配色，我推荐这几种风格：\n\n**1. 休闲日系风** 🇯🇵\n宽松牛仔裤 + 白色基础T恤 + 黑色渔夫帽\n\n**2. 街头运动风** 🏀\n束脚工装裤 + Oversized 卫衣 + 棒球帽\n\n**3. 简约通勤风** 💼\n直筒西裤 + Polo衫 + 简约手表\n\n要我帮你找这些搭配单品吗？',
      },
    ],
    quickReplies: [
      { text: '找日系风搭配', style: 'primary' },
      { text: '找街头风搭配', style: 'secondary' },
      { text: '看其他鞋搭配', style: 'secondary' },
    ],
  },
  // 10. 禁运品
  {
    trigger: /禁运|处方药|违禁/i,
    contents: [
      {
        type: 'restricted_item_warning',
        warning: {
          reason: '处方药品 - 不支持跨境邮寄',
          category: '药品',
        },
      },
    ],
    quickReplies: [
      { text: '查看禁运品清单', style: 'secondary' },
      { text: '换个商品', style: 'primary' },
    ],
  },
  // 11. 物流对比
  {
    trigger: /物流方式|运费|包邮|怎么寄/i,
    contents: [
      { type: 'text', text: '为你对比了 3 种物流方式：' },
      {
        type: 'shipping_compare',
        options: [
          { method: 'EMS 国际快递', estimatedDays: '7-14 天', price: 80, features: ['可追踪', '有保险', '速度快'] },
          { method: '海运集运', estimatedDays: '20-30 天', price: 30, features: ['价格低', '适合大件', '按重量计费'] },
          { method: 'DHL 特快', estimatedDays: '3-7 天', price: 150, features: ['最快', '全程可追踪', '优先清关'] },
        ],
      },
    ],
    quickReplies: [
      { text: '选 EMS', style: 'primary' },
      { text: '选最便宜的', style: 'secondary' },
    ],
  },
  // 12. 到手价 / 费用明细
  {
    trigger: /到手价|费用明细|breakdown|多少钱/i,
    contents: [
      {
        type: 'price_breakdown',
        breakdown: {
          items: [
            { label: '商品价（日元折算）', amount: 780 },
            { label: '国际运费（EMS）', amount: 60 },
            { label: '预估关税', amount: 49 },
            { label: '代购服务费', amount: 10 },
          ],
          total: 899,
          currency: 'CNY',
        },
      },
      { type: 'disclaimer', text: '⚠️ 关税预估仅供参考，实际税费以海关核定为准' },
    ],
    quickReplies: [
      { text: '下单', style: 'primary' },
      { text: '换更便宜的物流', style: 'secondary' },
    ],
  },
  // 13. 订单查询
  {
    trigger: /订单|order/i,
    contents: [
      {
        type: 'order_card',
        order: {
          orderNo: 'CSP20260316001',
          status: '国际运输中',
          items: [
            { productName: 'Nike Dunk Low "Panda"', imageUrl: 'https://picsum.photos/seed/nike-dunk/200/200', qty: 1, price: 899 },
          ],
          totalPrice: 899,
          createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
        },
      },
    ],
    quickReplies: [
      { text: '查物流', style: 'primary' },
      { text: '申请退款', style: 'destructive' },
    ],
  },
  // 14. 比价
  {
    trigger: /比价|便宜|哪个好|性价比/i,
    contents: [
      { type: 'text', text: '帮你对比了 3 款运动鞋的价格：' },
      { type: 'product_list', products: mockProducts.slice(0, 3) },
      {
        type: 'system_notification',
        notification: {
          title: '汇率提示',
          message: '当前日元汇率 1 JPY ≈ 0.048 CNY，近一周下降 1.2%，买入时机不错',
          level: 'info',
        },
      },
    ],
    quickReplies: [
      { text: '买最便宜的', style: 'primary' },
      { text: '看看其他品牌', style: 'secondary' },
    ],
  },
]

export const defaultContents: ChatContent[] = [
  {
    type: 'text',
    text: '我可以帮你找货、比价、查物流、推荐尺码和搭配。试试告诉我你想买什么？',
  },
]

export const defaultQuickReplies: QuickReply[] = [
  { text: '帮我找 Nike Dunk', style: 'primary' },
  { text: '查看物流', style: 'secondary' },
  { text: '护肤品推荐', style: 'secondary' },
]
```

**Step 4: Create stream simulator**

```typescript
// src/mock/stream-simulator.ts
import type { ChatContent, QuickReply } from '@/types/chat'
import { conversationRules, defaultContents, defaultQuickReplies } from './conversations'

type StreamCallbacks = {
  onTextDelta: (delta: string) => void
  onContentBlock: (block: ChatContent) => void
  onQuickReplies: (replies: QuickReply[]) => void
  onDone: (messageId: string) => void
}

export function simulateStream(
  userText: string,
  callbacks: StreamCallbacks,
): () => void {
  let cancelled = false
  const cancel = () => { cancelled = true }

  const matched = conversationRules.find(r => r.trigger.test(userText))
  const contents = matched?.contents ?? defaultContents
  const quickReplies = matched?.quickReplies ?? defaultQuickReplies
  const messageId = `ai_${Date.now()}`

  ;(async () => {
    // Thinking delay
    await sleep(400)
    if (cancelled) return

    for (const block of contents) {
      if (cancelled) return

      if (block.type === 'text') {
        // Stream text character by character
        for (const char of block.text) {
          if (cancelled) return
          callbacks.onTextDelta(char)
          const delay = /[\s\n]/.test(char) ? 10 : /[a-zA-Z0-9]/.test(char) ? 20 : 30
          await sleep(delay)
        }
        await sleep(100)
      } else {
        // Non-text blocks arrive whole
        await sleep(200)
        if (cancelled) return
        callbacks.onContentBlock(block)
      }
    }

    if (cancelled) return

    if (quickReplies.length > 0) {
      await sleep(150)
      if (cancelled) return
      callbacks.onQuickReplies(quickReplies)
    }

    if (!cancelled) {
      callbacks.onDone(messageId)
    }
  })()

  return cancel
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
```

**Step 5: Run tests**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx jest src/mock/__tests__/stream-simulator.test.ts --no-coverage 2>&1 | tail -10
```
Expected: PASS — all 4 tests passing

**Step 6: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/mock/
git commit -m "feat: add mock stream simulator with 14 conversation rules"
```

---

## Phase 4: Chat Store

### Task 8: Zustand Chat Store

**Files:**
- Create: `src/store/chat-store.ts`
- Create: `src/store/__tests__/chat-store.test.ts`

**Step 1: Write failing tests**

```typescript
// src/store/__tests__/chat-store.test.ts
import { useChatStore } from '../chat-store'
import { act } from '@testing-library/react-native'

// Reset store between tests
beforeEach(() => {
  useChatStore.setState({
    messages: [],
    isStreaming: false,
    streamingText: '',
    streamingContents: [],
    quickReplies: [],
    context: null,
    _cancelStream: null,
  })
})

describe('ChatStore', () => {
  it('starts with empty state', () => {
    const state = useChatStore.getState()
    expect(state.messages).toEqual([])
    expect(state.isStreaming).toBe(false)
    expect(state.streamingText).toBe('')
  })

  it('sendMessage adds user message and starts streaming', () => {
    const { sendMessage } = useChatStore.getState()
    act(() => sendMessage('hello'))

    const state = useChatStore.getState()
    expect(state.messages).toHaveLength(1)
    expect(state.messages[0].role).toBe('user')
    expect(state.messages[0].content[0]).toEqual({ type: 'text', text: 'hello' })
    expect(state.isStreaming).toBe(true)
  })

  it('does not send while already streaming', () => {
    const { sendMessage } = useChatStore.getState()
    act(() => sendMessage('first'))
    act(() => sendMessage('second'))

    const state = useChatStore.getState()
    // Only one user message (second was ignored)
    expect(state.messages).toHaveLength(1)
  })

  it('cancelStream stops streaming', () => {
    const { sendMessage, cancelStream } = useChatStore.getState()
    act(() => sendMessage('hello'))
    expect(useChatStore.getState().isStreaming).toBe(true)

    act(() => cancelStream())
    expect(useChatStore.getState().isStreaming).toBe(false)
  })

  it('setContext and clearContext work', () => {
    const { setContext, clearContext } = useChatStore.getState()

    act(() => setContext({
      source: 'product_detail',
      data: { productId: 'p001', productName: 'Test', price: 100, imageUrl: '' },
      userRole: 'Consumer',
    }))
    expect(useChatStore.getState().context).not.toBeNull()

    act(() => clearContext())
    expect(useChatStore.getState().context).toBeNull()
  })

  it('completes streaming and adds assistant message', async () => {
    const { sendMessage } = useChatStore.getState()
    act(() => sendMessage('随机输入'))

    // Wait for stream to complete
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 8000))
    })

    const state = useChatStore.getState()
    expect(state.isStreaming).toBe(false)
    expect(state.messages).toHaveLength(2)
    expect(state.messages[1].role).toBe('assistant')
  }, 15000)
})
```

**Step 2: Run tests to verify they fail**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx jest src/store/__tests__/chat-store.test.ts --no-coverage 2>&1 | tail -5
```
Expected: FAIL — Cannot find module '../chat-store'

**Step 3: Implement chat store**

```typescript
// src/store/chat-store.ts
import { create } from 'zustand'
import type { ChatMessage, ChatContent, QuickReply, ChatContext } from '@/types/chat'
import { simulateStream } from '@/mock/stream-simulator'

type ChatStore = {
  messages: ChatMessage[]
  isStreaming: boolean
  streamingText: string
  streamingContents: ChatContent[]
  quickReplies: QuickReply[]
  context: ChatContext | null
  _cancelStream: (() => void) | null

  sendMessage: (text: string) => void
  cancelStream: () => void
  setContext: (ctx: ChatContext) => void
  clearContext: () => void
  clearQuickReplies: () => void
  handleQuickReply: (reply: QuickReply) => void
  confirmAction: (actionId: string) => void
  cancelAction: (actionId: string) => void
}

export const useChatStore = create<ChatStore>((set, get) => ({
  messages: [],
  isStreaming: false,
  streamingText: '',
  streamingContents: [],
  quickReplies: [],
  context: null,
  _cancelStream: null,

  sendMessage: (text: string) => {
    if (get().isStreaming) return

    const userMessage: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: [{ type: 'text', text }],
      timestamp: Date.now(),
    }

    set({
      messages: [...get().messages, userMessage],
      isStreaming: true,
      streamingText: '',
      streamingContents: [],
      quickReplies: [],
    })

    let textBuffer = ''
    let flushTimer: ReturnType<typeof setTimeout> | null = null

    const flushBuffer = () => {
      if (textBuffer) {
        set((s) => ({ streamingText: s.streamingText + textBuffer }))
        textBuffer = ''
      }
      flushTimer = null
    }

    const cancel = simulateStream(text, {
      onTextDelta: (delta) => {
        textBuffer += delta
        if (!flushTimer) {
          flushTimer = setTimeout(flushBuffer, 32)
        }
      },
      onContentBlock: (block) => {
        flushBuffer()
        set((s) => ({ streamingContents: [...s.streamingContents, block] }))
      },
      onQuickReplies: (replies) => {
        set({ quickReplies: replies })
      },
      onDone: (messageId) => {
        flushBuffer()
        const { streamingText, streamingContents, context } = get()

        const assistantMessage: ChatMessage = {
          id: messageId,
          role: 'assistant',
          content: [
            ...(streamingText ? [{ type: 'text' as const, text: streamingText }] : []),
            ...streamingContents,
          ],
          timestamp: Date.now(),
        }

        set((s) => ({
          messages: [...s.messages, assistantMessage],
          isStreaming: false,
          streamingText: '',
          streamingContents: [],
          _cancelStream: null,
        }))

        // Clear context after first message
        if (context) set({ context: null })
      },
    })

    set({ _cancelStream: cancel })
  },

  cancelStream: () => {
    get()._cancelStream?.()
    set({
      isStreaming: false,
      streamingText: '',
      streamingContents: [],
      _cancelStream: null,
    })
  },

  setContext: (ctx) => set({ context: ctx }),
  clearContext: () => set({ context: null }),
  clearQuickReplies: () => set({ quickReplies: [] }),

  handleQuickReply: (reply) => {
    get().clearQuickReplies()
    get().sendMessage(reply.action ?? reply.text)
  },

  confirmAction: (_actionId) => {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}`,
      role: 'system',
      content: [{ type: 'text', text: '✅ 操作已确认' }],
      timestamp: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
  },

  cancelAction: (_actionId) => {
    const msg: ChatMessage = {
      id: `sys_${Date.now()}`,
      role: 'system',
      content: [{ type: 'text', text: '已取消' }],
      timestamp: Date.now(),
    }
    set((s) => ({ messages: [...s.messages, msg] }))
  },
}))
```

**Step 4: Run tests**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx jest src/store/__tests__/chat-store.test.ts --no-coverage 2>&1 | tail -10
```
Expected: PASS — all 6 tests passing

**Step 5: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/store/
git commit -m "feat: add Zustand chat store with streaming support"
```

---

## Phase 5: Chat UI Components

### Task 9: StreamingText + TypingIndicator

**Files:**
- Create: `src/components/chat/StreamingText.tsx`
- Create: `src/components/chat/TypingIndicator.tsx`

**Step 1: StreamingText component**

```tsx
// src/components/chat/StreamingText.tsx
import React from 'react'
import { Text } from 'react-native'
import Animated, {
  useAnimatedStyle,
  withRepeat,
  withTiming,
  useSharedValue,
} from 'react-native-reanimated'
import { useEffect } from 'react'

type Props = {
  text: string
  isStreaming: boolean
}

export function StreamingText({ text, isStreaming }: Props) {
  const cursorOpacity = useSharedValue(1)

  useEffect(() => {
    if (isStreaming) {
      cursorOpacity.value = withRepeat(
        withTiming(0, { duration: 500 }),
        -1,
        true,
      )
    } else {
      cursorOpacity.value = 0
    }
  }, [isStreaming, cursorOpacity])

  const cursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.value,
  }))

  // Simple markdown: **bold** and *italic*
  const segments = parseSimpleMarkdown(text)

  return (
    <Text className="text-sm leading-6">
      {segments.map((seg, i) => (
        <Text
          key={i}
          className={seg.bold ? 'font-bold' : seg.italic ? 'italic' : ''}
        >
          {seg.text}
        </Text>
      ))}
      {isStreaming && (
        <Animated.Text style={cursorStyle} className="text-sm">
          ▊
        </Animated.Text>
      )}
    </Text>
  )
}

type Segment = { text: string; bold?: boolean; italic?: boolean }

function parseSimpleMarkdown(text: string): Segment[] {
  const segments: Segment[] = []
  const regex = /\*\*(.+?)\*\*|\*(.+?)\*/g
  let lastIndex = 0
  let match: RegExpExecArray | null

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ text: text.slice(lastIndex, match.index) })
    }
    if (match[1]) segments.push({ text: match[1], bold: true })
    else if (match[2]) segments.push({ text: match[2], italic: true })
    lastIndex = regex.lastIndex
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) })
  }

  return segments.length > 0 ? segments : [{ text }]
}
```

**Step 2: TypingIndicator component**

```tsx
// src/components/chat/TypingIndicator.tsx
import React, { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withDelay,
} from 'react-native-reanimated'

export function TypingIndicator() {
  const dot1 = useSharedValue(0.3)
  const dot2 = useSharedValue(0.3)
  const dot3 = useSharedValue(0.3)

  useEffect(() => {
    dot1.value = withRepeat(withTiming(1, { duration: 600 }), -1, true)
    dot2.value = withDelay(200, withRepeat(withTiming(1, { duration: 600 }), -1, true))
    dot3.value = withDelay(400, withRepeat(withTiming(1, { duration: 600 }), -1, true))
  }, [dot1, dot2, dot3])

  const style1 = useAnimatedStyle(() => ({ opacity: dot1.value, transform: [{ scale: 0.8 + dot1.value * 0.4 }] }))
  const style2 = useAnimatedStyle(() => ({ opacity: dot2.value, transform: [{ scale: 0.8 + dot2.value * 0.4 }] }))
  const style3 = useAnimatedStyle(() => ({ opacity: dot3.value, transform: [{ scale: 0.8 + dot3.value * 0.4 }] }))

  return (
    <View className="flex-row items-center gap-x-1.5 px-4 py-3">
      <View className="bg-chat-ai rounded-2xl rounded-bl-sm px-4 py-3 flex-row items-center gap-x-1">
        <Animated.View style={style1} className="w-2 h-2 rounded-full bg-gray-400" />
        <Animated.View style={style2} className="w-2 h-2 rounded-full bg-gray-400" />
        <Animated.View style={style3} className="w-2 h-2 rounded-full bg-gray-400" />
      </View>
    </View>
  )
}
```

**Step 3: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/chat/StreamingText.tsx src/components/chat/TypingIndicator.tsx
git commit -m "feat: add StreamingText with cursor animation and TypingIndicator"
```

---

### Task 10: ChatInput

**Files:**
- Create: `src/components/chat/ChatInput.tsx`

**Step 1: Implement**

```tsx
// src/components/chat/ChatInput.tsx
import React, { useState, useCallback } from 'react'
import { View, TextInput, Pressable, Text, Keyboard } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

type Props = {
  onSend: (text: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled = false }: Props) {
  const [text, setText] = useState('')
  const { t } = useTranslation()
  const insets = useSafeAreaInsets()

  const handleSend = useCallback(() => {
    const trimmed = text.trim()
    if (!trimmed || disabled) return
    onSend(trimmed)
    setText('')
    Keyboard.dismiss()
  }, [text, disabled, onSend])

  const canSend = text.trim().length > 0 && !disabled

  return (
    <View
      className="flex-row items-end gap-x-2 px-4 py-2 border-t border-chat-border bg-white"
      style={{ paddingBottom: Math.max(insets.bottom, 8) }}
    >
      <View className="flex-1 bg-gray-50 rounded-3xl px-4 py-2.5 min-h-[40px] max-h-[120px] justify-center">
        <TextInput
          className="text-sm leading-5 text-gray-900"
          placeholder={t('chat.inputPlaceholder')}
          placeholderTextColor="#9CA3AF"
          value={text}
          onChangeText={setText}
          multiline
          maxLength={500}
          editable={!disabled}
          returnKeyType="send"
          blurOnSubmit
          onSubmitEditing={handleSend}
        />
      </View>

      <Pressable
        onPress={handleSend}
        disabled={!canSend}
        className={`w-10 h-10 rounded-full items-center justify-center ${
          canSend ? 'bg-chat-user' : 'bg-gray-200'
        }`}
      >
        <Text className={`text-base ${canSend ? 'text-white' : 'text-gray-400'}`}>
          ➤
        </Text>
      </Pressable>
    </View>
  )
}
```

**Step 2: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/chat/ChatInput.tsx
git commit -m "feat: add ChatInput component with send button"
```

---

### Task 11: QuickReplies + FeedbackButtons

**Files:**
- Create: `src/components/chat/QuickReplies.tsx`
- Create: `src/components/chat/FeedbackButtons.tsx`

**Step 1: QuickReplies**

```tsx
// src/components/chat/QuickReplies.tsx
import React from 'react'
import { ScrollView, Pressable, Text } from 'react-native'
import type { QuickReply } from '@/types/chat'

type Props = {
  replies: QuickReply[]
  onPress: (reply: QuickReply) => void
}

export function QuickReplies({ replies, onPress }: Props) {
  if (replies.length === 0) return null

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerClassName="gap-x-2 px-4 py-2"
    >
      {replies.map((reply, index) => (
        <Pressable
          key={index}
          onPress={() => onPress(reply)}
          className={`rounded-full px-4 py-2 border ${
            reply.style === 'primary'
              ? 'bg-chat-user border-chat-user'
              : reply.style === 'destructive'
              ? 'bg-white border-chat-error'
              : 'bg-white border-chat-border'
          }`}
        >
          <Text
            className={`text-sm font-medium ${
              reply.style === 'primary'
                ? 'text-white'
                : reply.style === 'destructive'
                ? 'text-chat-error'
                : 'text-gray-700'
            }`}
          >
            {reply.text}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  )
}
```

**Step 2: FeedbackButtons**

```tsx
// src/components/chat/FeedbackButtons.tsx
import React, { useState } from 'react'
import { View, Pressable, Text } from 'react-native'
import { useTranslation } from 'react-i18next'

type Props = {
  messageId: string
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative', reason?: string) => void
}

const NEGATIVE_REASONS = [
  'inaccurate',
  'wrongPrice',
  'misunderstood',
  'other',
] as const

export function FeedbackButtons({ messageId, onFeedback }: Props) {
  const [state, setState] = useState<'idle' | 'positive' | 'negative' | 'expanded'>('idle')
  const { t } = useTranslation()

  if (state === 'positive') {
    return (
      <View className="flex-row items-center gap-x-1 mt-1">
        <Text className="text-xs text-chat-success">👍 {t('chat.feedback.helpful')}</Text>
      </View>
    )
  }

  if (state === 'negative') {
    return (
      <View className="flex-row items-center gap-x-1 mt-1">
        <Text className="text-xs text-gray-400">👎 {t('chat.feedback.notHelpful')}</Text>
      </View>
    )
  }

  if (state === 'expanded') {
    return (
      <View className="mt-2 gap-y-1">
        {NEGATIVE_REASONS.map((reason) => (
          <Pressable
            key={reason}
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
        ))}
      </View>
    )
  }

  return (
    <View className="flex-row items-center gap-x-3 mt-1">
      <Pressable
        onPress={() => {
          onFeedback?.(messageId, 'positive')
          setState('positive')
        }}
      >
        <Text className="text-xs text-gray-300">👍</Text>
      </Pressable>
      <Pressable onPress={() => setState('expanded')}>
        <Text className="text-xs text-gray-300">👎</Text>
      </Pressable>
    </View>
  )
}
```

**Step 3: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/chat/QuickReplies.tsx src/components/chat/FeedbackButtons.tsx
git commit -m "feat: add QuickReplies and FeedbackButtons components"
```

---

### Task 12: ChatWelcome

**Files:**
- Create: `src/components/chat/ChatWelcome.tsx`

**Step 1: Implement**

```tsx
// src/components/chat/ChatWelcome.tsx
import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'

type Props = {
  onQuickAction: (action: string) => void
}

const QUICK_ACTIONS = [
  { key: 'find', emoji: '🔍' },
  { key: 'logistics', emoji: '📦' },
  { key: 'outfit', emoji: '👗' },
  { key: 'size', emoji: '📏' },
] as const

export function ChatWelcome({ onQuickAction }: Props) {
  const { t } = useTranslation()

  return (
    <View className="flex-1 items-center justify-center px-8">
      <Text className="text-4xl mb-2">🤖</Text>
      <Text className="text-lg font-semibold text-gray-900 mb-1">
        {t('chat.welcome')}
      </Text>

      <View className="flex-row flex-wrap justify-center gap-x-3 gap-y-3 mt-6 mb-8">
        {QUICK_ACTIONS.map((action) => (
          <Pressable
            key={action.key}
            onPress={() => onQuickAction(action.key)}
            className="w-[72px] h-[72px] bg-gray-50 rounded-2xl items-center justify-center active:bg-gray-100"
          >
            <Text className="text-xl mb-1">{action.emoji}</Text>
            <Text className="text-xs text-gray-700">
              {t(`chat.quickActions.${action.key}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="bg-gray-50 rounded-xl px-4 py-3 w-full">
        <Text className="text-xs text-gray-400 mb-1">💡 {t('chat.tryAsk')}</Text>
        <Text className="text-sm text-gray-600">{t('chat.tryAskExample')}</Text>
      </View>
    </View>
  )
}
```

**Step 2: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/chat/ChatWelcome.tsx
git commit -m "feat: add ChatWelcome screen with quick actions"
```

---

## Phase 6: Card Renderers (14 types)

### Task 13: ContentRenderer Registry + All Card Components

> This is a large task with 14 card components + 1 registry. Each card is a pure display component. Implementation follows a consistent pattern: receive typed props, render with NativeWind classes.

**Files:**
- Create: `src/components/cards/ContentRenderer.tsx`
- Create: `src/components/cards/ProductCard.tsx`
- Create: `src/components/cards/ProductList.tsx`
- Create: `src/components/cards/ActionConfirmCard.tsx`
- Create: `src/components/cards/CheckoutCard.tsx`
- Create: `src/components/cards/OrderCard.tsx`
- Create: `src/components/cards/LogisticsCard.tsx`
- Create: `src/components/cards/DutyCalculatorCard.tsx`
- Create: `src/components/cards/SizeRecommendCard.tsx`
- Create: `src/components/cards/ShippingCompareCard.tsx`
- Create: `src/components/cards/PriceBreakdownCard.tsx`
- Create: `src/components/cards/RestrictedItemCard.tsx`
- Create: `src/components/cards/DisclaimerCard.tsx`
- Create: `src/components/cards/SystemNotificationCard.tsx`

**Step 1: ContentRenderer registry**

```tsx
// src/components/cards/ContentRenderer.tsx
import React from 'react'
import type { ChatContent } from '@/types/chat'
import { ProductCard } from './ProductCard'
import { ProductList } from './ProductList'
import { ActionConfirmCard } from './ActionConfirmCard'
import { CheckoutCard } from './CheckoutCard'
import { OrderCard } from './OrderCard'
import { LogisticsCard } from './LogisticsCard'
import { DutyCalculatorCard } from './DutyCalculatorCard'
import { SizeRecommendCard } from './SizeRecommendCard'
import { ShippingCompareCard } from './ShippingCompareCard'
import { PriceBreakdownCard } from './PriceBreakdownCard'
import { RestrictedItemCard } from './RestrictedItemCard'
import { DisclaimerCard } from './DisclaimerCard'
import { SystemNotificationCard } from './SystemNotificationCard'

type Props = {
  content: ChatContent
  onProductPress?: (productId: string) => void
  onActionConfirm?: (actionId: string) => void
  onActionCancel?: (actionId: string) => void
}

export function ContentRenderer({ content, onProductPress, onActionConfirm, onActionCancel }: Props) {
  switch (content.type) {
    case 'text':
      return null // Text handled separately in ChatMessageItem
    case 'product_card':
      return <ProductCard product={content.product} onPress={onProductPress} />
    case 'product_list':
      return <ProductList products={content.products} onProductPress={onProductPress} />
    case 'action_confirm':
      return <ActionConfirmCard action={content.action} onConfirm={onActionConfirm} onCancel={onActionCancel} />
    case 'checkout_card':
      return <CheckoutCard checkout={content.checkout} onConfirm={onActionConfirm} onCancel={onActionCancel} />
    case 'order_card':
      return <OrderCard order={content.order} />
    case 'logistics_card':
      return <LogisticsCard logistics={content.logistics} />
    case 'duty_calculator':
      return <DutyCalculatorCard duty={content.duty} />
    case 'size_recommendation':
      return <SizeRecommendCard size={content.size} />
    case 'shipping_compare':
      return <ShippingCompareCard options={content.options} />
    case 'price_breakdown':
      return <PriceBreakdownCard breakdown={content.breakdown} />
    case 'restricted_item_warning':
      return <RestrictedItemCard warning={content.warning} />
    case 'disclaimer':
      return <DisclaimerCard text={content.text} />
    case 'system_notification':
      return <SystemNotificationCard notification={content.notification} />
    case 'quick_replies':
    case 'feedback_request':
      return null // Handled at ChatPanel level
    default:
      return null
  }
}
```

**Step 2: Implement all 13 card components**

Each card follows the pattern: typed props → NativeWind layout → i18n labels.

Full code for each card component is provided in the implementation. Key design notes:

- **ProductCard**: Image (80x80) + info column + action buttons. Uses `formatPrice()`. Stock badge colored by status.
- **ProductList**: Horizontal `ScrollView` with compact ProductCards (width 160).
- **ActionConfirmCard**: Confirm/Cancel buttons. Confirm = black, Cancel = gray outline.
- **CheckoutCard**: Full price breakdown table + address + countdown timer + confirm payment button.
- **OrderCard**: Order number header + item list + total.
- **LogisticsCard**: Vertical timeline with colored dots (green=done, blue=current, gray=pending).
- **DutyCalculatorCard**: Category + rate + amount + disclaimer.
- **SizeRecommendCard**: Recommended size highlight + table + AI reason.
- **ShippingCompareCard**: 3 options side by side, each with features list.
- **PriceBreakdownCard**: Itemized table + total line.
- **RestrictedItemCard**: Red alert box.
- **DisclaimerCard**: Small gray text with warning icon.
- **SystemNotificationCard**: Info/warning/error colored bar.

> **Implementation instruction**: Implement each card component in its own file. Use `formatPrice` from `@/utils/format`. Use `useTranslation` for all user-facing labels. All cards use `className` with NativeWind classes. Each card is wrapped in a `View` with `className="mt-2 w-full"` for consistent spacing in the message flow.

**Step 3: Commit all cards**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/cards/
git commit -m "feat: add all 14 card renderers with ContentRenderer registry"
```

---

## Phase 7: Chat Core

### Task 14: ChatMessageItem

**Files:**
- Create: `src/components/chat/ChatMessageItem.tsx`

**Step 1: Implement**

```tsx
// src/components/chat/ChatMessageItem.tsx
import React from 'react'
import { View, Text } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import type { ChatMessage, ChatContent } from '@/types/chat'
import { StreamingText } from './StreamingText'
import { ContentRenderer } from '../cards/ContentRenderer'
import { FeedbackButtons } from './FeedbackButtons'

type Props = {
  message: ChatMessage
  isStreaming?: boolean
  streamingText?: string
  streamingContents?: ChatContent[]
  onProductPress?: (productId: string) => void
  onActionConfirm?: (actionId: string) => void
  onActionCancel?: (actionId: string) => void
}

export function ChatMessageItem({
  message,
  isStreaming = false,
  streamingText,
  streamingContents,
  onProductPress,
  onActionConfirm,
  onActionCancel,
}: Props) {
  const isUser = message.role === 'user'
  const isSystem = message.role === 'system'

  if (isSystem) {
    return (
      <Animated.View entering={FadeInDown.duration(200)} className="items-center py-2">
        <View className="bg-gray-100 rounded-full px-3 py-1">
          <Text className="text-xs text-gray-500">
            {message.content[0]?.type === 'text' ? message.content[0].text : ''}
          </Text>
        </View>
      </Animated.View>
    )
  }

  return (
    <Animated.View
      entering={FadeInDown.duration(250).springify()}
      className={`flex-row ${isUser ? 'justify-end' : 'justify-start'} px-4 mb-3`}
    >
      <View className={`max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
        {/* Text bubble */}
        {message.content.some(c => c.type === 'text') && (
          <View
            className={`rounded-2xl px-4 py-3 ${
              isUser
                ? 'bg-chat-user rounded-br-sm'
                : 'bg-chat-ai rounded-bl-sm'
            }`}
          >
            {message.content
              .filter((c): c is Extract<ChatContent, { type: 'text' }> => c.type === 'text')
              .map((block, i) => (
                <Text
                  key={i}
                  className={`text-sm leading-6 ${isUser ? 'text-white' : 'text-gray-900'}`}
                >
                  {block.text}
                </Text>
              ))}
          </View>
        )}

        {/* Streaming text (only for active streaming) */}
        {isStreaming && streamingText && (
          <View className="bg-chat-ai rounded-2xl rounded-bl-sm px-4 py-3 mt-1">
            <StreamingText text={streamingText} isStreaming />
          </View>
        )}

        {/* Content blocks (cards) */}
        {message.content
          .filter(c => c.type !== 'text' && c.type !== 'quick_replies' && c.type !== 'feedback_request')
          .map((block, i) => (
            <ContentRenderer
              key={i}
              content={block}
              onProductPress={onProductPress}
              onActionConfirm={onActionConfirm}
              onActionCancel={onActionCancel}
            />
          ))}

        {/* Streaming content blocks */}
        {isStreaming && streamingContents?.map((block, i) => (
          <ContentRenderer
            key={`s-${i}`}
            content={block}
            onProductPress={onProductPress}
            onActionConfirm={onActionConfirm}
            onActionCancel={onActionCancel}
          />
        ))}

        {/* Feedback buttons for assistant messages */}
        {!isUser && !isStreaming && message.role === 'assistant' && (
          <FeedbackButtons messageId={message.id} />
        )}
      </View>
    </Animated.View>
  )
}
```

**Step 2: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/chat/ChatMessageItem.tsx
git commit -m "feat: add ChatMessageItem with streaming support and card rendering"
```

---

### Task 15: ChatPanel (Main Container)

**Files:**
- Create: `src/components/chat/ChatPanel.tsx`

**Step 1: Implement**

```tsx
// src/components/chat/ChatPanel.tsx
import React, { useEffect, useRef, useCallback } from 'react'
import { View, Pressable, Text } from 'react-native'
import { FlashList } from '@shopify/flash-list'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useChatStore } from '@/store/chat-store'
import { ChatMessageItem } from './ChatMessageItem'
import { ChatInput } from './ChatInput'
import { ChatWelcome } from './ChatWelcome'
import { QuickReplies } from './QuickReplies'
import { TypingIndicator } from './TypingIndicator'
import type { ChatMessage } from '@/types/chat'

const WELCOME_PROMPTS: Record<string, string> = {
  find: '帮我找货',
  logistics: '查看我的物流',
  outfit: '帮我搭配',
  size: '尺码咨询',
}

export function ChatPanel() {
  const {
    messages,
    isStreaming,
    streamingText,
    streamingContents,
    quickReplies,
    sendMessage,
    cancelStream,
    handleQuickReply,
    confirmAction,
    cancelAction,
  } = useChatStore()
  const { t } = useTranslation()
  const router = useRouter()
  const listRef = useRef<FlashList<ChatMessage>>(null)
  const hasTriggeredWelcome = useRef(false)

  // Auto-trigger personalized welcome after 1s
  useEffect(() => {
    if (messages.length === 0 && !hasTriggeredWelcome.current) {
      hasTriggeredWelcome.current = true
      const timer = setTimeout(() => {
        // Simulate AI sending personalized greeting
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

  // Inverted list data (newest at bottom = index 0 in inverted)
  const invertedMessages = [...messages].reverse()

  return (
    <View className="flex-1 bg-white">
      {!hasMessages ? (
        <ChatWelcome onQuickAction={(key) => sendMessage(WELCOME_PROMPTS[key] ?? key)} />
      ) : (
        <View className="flex-1">
          <FlashList
            ref={listRef}
            data={invertedMessages}
            inverted
            estimatedItemSize={80}
            renderItem={({ item }) => (
              <ChatMessageItem
                message={item}
                onProductPress={handleProductPress}
                onActionConfirm={confirmAction}
                onActionCancel={cancelAction}
              />
            )}
            keyExtractor={(item) => item.id}
            ListHeaderComponent={
              // Header = bottom of inverted list (newest content)
              <>
                {/* Streaming message (sticky outside list) */}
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
                {/* Typing indicator (before first delta arrives) */}
                {isStreaming && !streamingText && streamingContents.length === 0 && (
                  <TypingIndicator />
                )}
              </>
            }
          />
        </View>
      )}

      {/* Quick replies */}
      <QuickReplies replies={quickReplies} onPress={handleQuickReply} />

      {/* Stop generating */}
      {isStreaming && (
        <View className="items-center py-1">
          <Pressable onPress={cancelStream} className="rounded-full px-4 py-1.5 border border-chat-border">
            <Text className="text-xs text-gray-500">{t('chat.stopGenerating')}</Text>
          </Pressable>
        </View>
      )}

      {/* Input bar */}
      <ChatInput onSend={sendMessage} disabled={isStreaming} />
    </View>
  )
}
```

**Step 2: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/chat/ChatPanel.tsx
git commit -m "feat: add ChatPanel with FlashList inverted, streaming, and welcome flow"
```

---

## Phase 8: Pages & Routing

### Task 16: Root Layout + Tab Layout + Placeholder Pages

**Files:**
- Create: `app/_layout.tsx`
- Create: `app/(tabs)/_layout.tsx`
- Create: `app/(tabs)/index.tsx`
- Create: `app/(tabs)/category.tsx`
- Create: `app/(tabs)/chat.tsx`
- Create: `app/(tabs)/cart.tsx`
- Create: `app/(tabs)/profile.tsx`

**Step 1: Root layout**

```tsx
// app/_layout.tsx
import '../global.css'
import React from 'react'
import { Stack } from 'expo-router'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import '@/i18n'

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="product/[id]"
            options={{ headerShown: true, title: '', presentation: 'card' }}
          />
        </Stack>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
```

**Step 2: Tab layout**

```tsx
// app/(tabs)/_layout.tsx
import React from 'react'
import { Tabs } from 'expo-router'
import { Text } from 'react-native'
import { useTranslation } from 'react-i18next'

export default function TabLayout() {
  const { t } = useTranslation()

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#000000',
        tabBarInactiveTintColor: '#9CA3AF',
        tabBarStyle: { borderTopColor: '#E5E5E5' },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>🏠</Text>,
        }}
      />
      <Tabs.Screen
        name="category"
        options={{
          title: t('tabs.category'),
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>📂</Text>,
        }}
      />
      <Tabs.Screen
        name="chat"
        options={{
          title: t('tabs.chat'),
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 22 }}>💬</Text>,
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: t('tabs.cart'),
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>🛒</Text>,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 20 }}>👤</Text>,
        }}
      />
    </Tabs>
  )
}
```

**Step 3: Chat page**

```tsx
// app/(tabs)/chat.tsx
import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { ChatPanel } from '@/components/chat/ChatPanel'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-chat-border">
        <View className="flex-row items-center gap-x-2">
          <Text className="text-lg">🤖</Text>
          <Text className="text-base font-semibold text-gray-900">{t('chat.title')}</Text>
        </View>
        <Pressable>
          <Text className="text-lg">📋</Text>
        </Pressable>
      </View>

      {/* Chat */}
      <ChatPanel />
    </View>
  )
}
```

**Step 4: Placeholder pages (index, category, cart, profile)**

Each placeholder follows the same pattern:

```tsx
// app/(tabs)/index.tsx (and category.tsx, cart.tsx, profile.tsx — change title accordingly)
import React from 'react'
import { View, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'

export default function HomeScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View className="flex-1 bg-white items-center justify-center" style={{ paddingTop: insets.top }}>
      <Text className="text-4xl mb-4">🏠</Text>
      <Text className="text-lg font-semibold text-gray-900">{t('tabs.home')}</Text>
      <Text className="text-sm text-gray-400 mt-2">{t('placeholder.pageDescription')}</Text>
    </View>
  )
}
```

**Step 5: Verify app runs**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx expo start --ios
```
Expected: App launches with 5 tabs, AI tab shows chat interface

**Step 6: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add app/
git commit -m "feat: add 5-tab layout with chat page and placeholder pages"
```

---

## Phase 9: Product Detail + Bottom Sheet

### Task 17: Product Detail Page

**Files:**
- Create: `app/product/[id].tsx`

**Step 1: Implement**

```tsx
// app/product/[id].tsx
import React, { useState, useMemo } from 'react'
import { View, Text, Pressable, Image, ScrollView } from 'react-native'
import { useLocalSearchParams, useRouter, Stack } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { mockProducts } from '@/mock/data'
import { formatPrice } from '@/utils/format'
import { ChatBottomSheet } from '@/components/chat/ChatBottomSheet'
import { useChatStore } from '@/store/chat-store'
import type { ChatContext } from '@/types/chat'

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const { t } = useTranslation()
  const [showChat, setShowChat] = useState(false)
  const setContext = useChatStore((s) => s.setContext)

  const product = useMemo(
    () => mockProducts.find((p) => p.productId === id) ?? mockProducts[0],
    [id],
  )

  const handleAskAI = () => {
    const context: ChatContext = {
      source: 'product_detail',
      data: {
        productId: product.productId,
        productName: product.productName,
        price: product.estimatedTotalPrice,
        imageUrl: product.imageUrl,
      },
      userRole: 'Consumer',
    }
    setContext(context)
    setShowChat(true)
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '' }} />
      <View className="flex-1 bg-white">
        <ScrollView className="flex-1">
          {/* Product image */}
          <Image
            source={{ uri: product.imageUrl }}
            className="w-full aspect-square bg-gray-100"
            resizeMode="cover"
          />

          <View className="px-4 py-4">
            {/* Name */}
            <Text className="text-lg font-semibold text-gray-900 mb-2">
              {product.productName}
            </Text>

            {/* Price */}
            <View className="flex-row items-baseline gap-x-2 mb-3">
              <Text className="text-2xl font-bold text-gray-900">
                {t('product.estimatedPrice')} {formatPrice(product.estimatedTotalPrice, product.displayCurrency)}
              </Text>
              <Text className="text-sm text-gray-400 line-through">
                {formatPrice(product.originalPrice, product.originalCurrency)}
              </Text>
            </View>

            {/* Info tags */}
            <View className="flex-row flex-wrap gap-x-2 gap-y-2 mb-4">
              <View className="bg-chat-success/10 rounded-full px-3 py-1">
                <Text className="text-xs text-chat-success">{product.authenticity}</Text>
              </View>
              <View className="bg-chat-info/10 rounded-full px-3 py-1">
                <Text className="text-xs text-chat-info">📦 {product.estimatedDeliveryDays} {t('product.estimatedDelivery')}</Text>
              </View>
              {product.sourcingChannel && (
                <View className="bg-gray-100 rounded-full px-3 py-1">
                  <Text className="text-xs text-gray-600">{product.sourcingChannel}</Text>
                </View>
              )}
            </View>

            {/* Recommend reason */}
            {product.recommendReason && (
              <View className="bg-yellow-50 rounded-xl px-4 py-3 mb-4">
                <Text className="text-sm text-yellow-800">💡 {product.recommendReason}</Text>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Bottom bar */}
        <View className="flex-row gap-x-3 px-4 py-3 border-t border-chat-border">
          <Pressable className="flex-1 bg-chat-user rounded-xl py-3 items-center">
            <Text className="text-white font-semibold">{t('product.addToCart')}</Text>
          </Pressable>
          <Pressable
            onPress={handleAskAI}
            className="flex-1 bg-white border border-chat-user rounded-xl py-3 items-center flex-row justify-center gap-x-1"
          >
            <Text className="text-lg">💬</Text>
            <Text className="text-chat-user font-semibold">{t('product.askAI')}</Text>
          </Pressable>
        </View>

        {/* Chat Bottom Sheet */}
        <ChatBottomSheet
          visible={showChat}
          onClose={() => setShowChat(false)}
          product={product}
        />
      </View>
    </>
  )
}
```

**Step 2: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add app/product/
git commit -m "feat: add product detail page with Ask AI entry"
```

---

### Task 18: ChatBottomSheet

**Files:**
- Create: `src/components/chat/ChatBottomSheet.tsx`

**Step 1: Implement**

```tsx
// src/components/chat/ChatBottomSheet.tsx
import React, { useRef, useCallback, useMemo, useEffect } from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import BottomSheet, { BottomSheetView } from '@gorhom/bottom-sheet'
import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { useChatStore } from '@/store/chat-store'
import { ChatInput } from './ChatInput'
import { QuickReplies } from './QuickReplies'
import { formatPrice } from '@/utils/format'
import type { ProductCardData, QuickReply } from '@/types/chat'

type Props = {
  visible: boolean
  onClose: () => void
  product: ProductCardData
}

export function ChatBottomSheet({ visible, onClose, product }: Props) {
  const bottomSheetRef = useRef<BottomSheet>(null)
  const snapPoints = useMemo(() => ['40%', '85%'], [])
  const { t } = useTranslation()
  const router = useRouter()
  const { sendMessage, isStreaming, streamingText } = useChatStore()

  useEffect(() => {
    if (visible) {
      bottomSheetRef.current?.snapToIndex(0)
    } else {
      bottomSheetRef.current?.close()
    }
  }, [visible])

  const handleExpandFull = useCallback(() => {
    onClose()
    router.push('/(tabs)/chat')
  }, [onClose, router])

  const contextQuickReplies: QuickReply[] = useMemo(() => [
    { text: t('size.title'), style: 'secondary', action: `尺码 ${product.productName}` },
    { text: '比价', style: 'secondary', action: `比价 ${product.productName}` },
    { text: '凑单', style: 'secondary', action: '凑单还差多少包邮' },
  ], [product.productName, t])

  const handleSend = useCallback((text: string) => {
    sendMessage(text)
  }, [sendMessage])

  const handleQuickReply = useCallback((reply: QuickReply) => {
    sendMessage(reply.action ?? reply.text)
  }, [sendMessage])

  if (!visible) return null

  return (
    <BottomSheet
      ref={bottomSheetRef}
      index={0}
      snapPoints={snapPoints}
      enablePanDownToClose
      onClose={onClose}
      backgroundStyle={{ borderTopLeftRadius: 20, borderTopRightRadius: 20 }}
      handleIndicatorStyle={{ backgroundColor: '#D1D5DB', width: 40 }}
    >
      <BottomSheetView style={{ flex: 1 }}>
        {/* Header */}
        <View className="flex-row items-center justify-between px-4 pb-2">
          <View className="flex-row items-center gap-x-2">
            <Text className="text-base">🤖</Text>
            <Text className="text-sm font-semibold text-gray-900">AI 助手</Text>
          </View>
          <Pressable onPress={handleExpandFull}>
            <Text className="text-xs text-chat-info">展开全屏 →</Text>
          </Pressable>
        </View>

        {/* Context card */}
        <View className="mx-4 mb-3 flex-row items-center gap-x-3 bg-gray-50 rounded-xl p-3">
          <Image
            source={{ uri: product.imageUrl }}
            className="w-12 h-12 rounded-lg bg-gray-200"
          />
          <View className="flex-1">
            <Text className="text-sm font-medium text-gray-900" numberOfLines={1}>
              {product.productName}
            </Text>
            <Text className="text-sm font-bold text-gray-900">
              {formatPrice(product.estimatedTotalPrice, product.displayCurrency)}
            </Text>
          </View>
        </View>

        {/* Quick actions */}
        <QuickReplies replies={contextQuickReplies} onPress={handleQuickReply} />

        {/* Streaming preview */}
        {isStreaming && streamingText && (
          <View className="mx-4 my-2 bg-chat-ai rounded-2xl px-4 py-3">
            <Text className="text-sm text-gray-900">{streamingText}▊</Text>
          </View>
        )}

        {/* Spacer */}
        <View className="flex-1" />

        {/* Input */}
        <ChatInput onSend={handleSend} disabled={isStreaming} />
      </BottomSheetView>
    </BottomSheet>
  )
}
```

**Step 2: Verify Bottom Sheet works**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx expo start --ios
```
Expected: Navigate to product detail (click product card in chat) → tap "问AI" → Bottom Sheet slides up with context card

**Step 3: Commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add src/components/chat/ChatBottomSheet.tsx
git commit -m "feat: add ChatBottomSheet for scene invocation from product detail"
```

---

## Phase 10: Polish

### Task 19: Final Integration & Verification

**Step 1: Run type check**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx tsc --noEmit
```
Expected: No type errors

**Step 2: Run all tests**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx jest --no-coverage
```
Expected: All tests pass

**Step 3: Run on iOS simulator**

Run:
```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
npx expo start --ios
```

**Verify each scenario manually:**

1. ✅ App launches → 5 tabs visible → AI tab in center
2. ✅ AI tab → Welcome screen → 4 quick actions → example prompt
3. ✅ 1.5s later → personalized recommendation appears with quick replies
4. ✅ Type "帮我找 Nike Dunk" → streaming text + product_card appears
5. ✅ Type "尺码" → size_recommendation card
6. ✅ Type "关税" → duty_calculator card
7. ✅ Type "物流" → logistics_card with timeline
8. ✅ Type "加购" → action_confirm card with confirm/cancel
9. ✅ Type "下单" → checkout_card with price breakdown
10. ✅ Type "SK-II" → product_card + duty_calculator + disclaimer combo
11. ✅ Type "搭配" → rich Markdown text with bold
12. ✅ Type "禁运品" → restricted_item_warning red alert
13. ✅ Type "物流方式" → shipping_compare card
14. ✅ Type "到手价" → price_breakdown + disclaimer
15. ✅ Type "订单" → order_card
16. ✅ Type "比价" → product_list + system_notification
17. ✅ Tap product card → navigates to product detail page
18. ✅ Product detail → tap "问AI" → Bottom Sheet opens → context card shown
19. ✅ Quick replies work → send pre-defined queries
20. ✅ Stop generating button works
21. ✅ 👍/👎 feedback buttons on AI messages
22. ✅ Switch language (device settings) → UI labels update

**Step 4: Final commit**

```bash
cd /Users/mengxiang/Desktop/cashop-chat-demo
git add -A
git commit -m "feat: complete conversational shopping demo with all 14 card types"
```

---

## Task Dependency Graph

```
Task 1 (Scaffold) → Task 2 (NativeWind)
                         ↓
              ┌──────────┼──────────┐
              ↓          ↓          ↓
        Task 3 (Types) Task 4 (Utils) Task 5 (i18n)
              ↓          ↓
        Task 6 (Mock Data)
              ↓
        Task 7 (Stream Simulator)
              ↓
        Task 8 (Chat Store)
              ↓
    ┌─────────┼──────────┐
    ↓         ↓          ↓
Task 9    Task 10    Task 11
(Stream)  (Input)    (QuickReplies)
    ↓         ↓          ↓
    └─────────┼──────────┘
              ↓
        Task 12 (Welcome)
              ↓
        Task 13 (Card Renderers)
              ↓
        Task 14 (MessageItem)
              ↓
        Task 15 (ChatPanel)
              ↓
        Task 16 (Pages + Tabs)
              ↓
    ┌─────────┴──────────┐
    ↓                    ↓
Task 17 (Product)  Task 18 (BottomSheet)
    └─────────┬──────────┘
              ↓
        Task 19 (Verify)
```

**Parallelizable tasks:** Tasks 3/4/5 can run in parallel. Tasks 9/10/11 can run in parallel. Tasks 17/18 can run in parallel.
