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
          displayCurrency: 'CNY',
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
          displayCurrency: 'CNY',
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
