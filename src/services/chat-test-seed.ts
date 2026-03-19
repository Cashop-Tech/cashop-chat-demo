/**
 * 测试数据注入 — 仅 dev 环境使用
 * 生成 30 条模拟聊天记录写入 SQLite，覆盖多种消息类型
 */
import type { ChatMessage } from '@/types/chat'
import { chatStorage } from './chat-storage'

const SEED_COUNT = 30

/** 用户/AI 交替对话，模拟真实聊天场景 */
const seedConversation: Array<{ role: 'user' | 'assistant'; text: string }> = [
  { role: 'user', text: '你好，我想买一双运动鞋' },
  { role: 'assistant', text: '你好！我是你的跨境购物助手。你有想要的品牌或款式吗？比如 Nike、Adidas 还是 New Balance？' },
  { role: 'user', text: '想看看 Nike Dunk' },
  { role: 'assistant', text: '找到了！Nike Dunk Low 熊猫配色最近很火，日本直邮价格比国内便宜不少。要我帮你比价吗？' },
  { role: 'user', text: '帮我比一下价格' },
  { role: 'assistant', text: '对比了 3 个渠道：\n1. 日本官网 ¥12,800 JPY（约 ¥615 CNY）\n2. StockX ¥$105 USD（约 ¥760 CNY）\n3. 得物 ¥899 CNY\n\n日本直邮最划算，加上运费和关税到手约 ¥780' },
  { role: 'user', text: '关税大概多少？' },
  { role: 'assistant', text: '运动鞋关税税率约 30%，预估关税 ¥180 左右。如果走行邮税通道，低于 ¥50 可以免征。' },
  { role: 'user', text: '有什么尺码推荐吗' },
  { role: 'assistant', text: 'Nike Dunk 偏小半码，建议比平时穿的大半码。如果平时穿 42，建议选 42.5（JP 27.0）。' },
  { role: 'user', text: '好的，那帮我看看 42.5 有货吗' },
  { role: 'assistant', text: '42.5 码有货！当前库存 3 双，日本仓直发。要加入购物车吗？' },
  { role: 'user', text: '先不急，我再看看其他款' },
  { role: 'assistant', text: '没问题！还有几款不错的推荐：\n- Nike Air Force 1 白色 ¥680\n- Adidas Samba 黑白 ¥590\n- New Balance 530 银白 ¥520\n\n想了解哪一款？' },
  { role: 'user', text: 'New Balance 530 怎么样' },
  { role: 'assistant', text: 'NB 530 是复古跑鞋，银白配色很百搭。日本价格约 ¥11,990 JPY，到手价约 ¥520 CNY，比国内便宜 ¥200 左右。' },
  { role: 'user', text: '物流要多久？' },
  { role: 'assistant', text: 'EMS 国际快递 7-14 天到货，海运集运 20-30 天但运费更低，DHL 特快 3-7 天但运费最高。推荐 EMS，性价比最好。' },
  { role: 'user', text: '选 EMS 吧' },
  { role: 'assistant', text: '好的！EMS 运费 ¥60，预估到手价 ¥580。确认下单吗？' },
  { role: 'user', text: '等等，我想看看 SK-II 神仙水' },
  { role: 'assistant', text: '日本买 SK-II 很划算！230ml 神仙水日本免税店价格约 ¥23,980 JPY（约 ¥1,150 CNY），国内专柜价 ¥1,540。' },
  { role: 'user', text: '化妆品关税高吗？' },
  { role: 'assistant', text: '化妆品关税确实较高，税率 50%。但如果走行邮税通道且税额低于 ¥50 可以免征。建议单独包装，不要和其他商品混装。' },
  { role: 'user', text: '能帮我算一下到手价吗' },
  { role: 'assistant', text: 'SK-II 神仙水 230ml 到手价明细：\n- 商品价 ¥1,150\n- 国际运费 ¥45\n- 预估关税 ¥245\n- 服务费 ¥10\n合计约 ¥1,450，比国内便宜 ¥90' },
  { role: 'user', text: '还是比较划算的' },
  { role: 'assistant', text: '是的！特别是 315ml 大容量装更划算，到手价约 ¥1,780，比国内省 ¥220。要我帮你看看大容量的吗？' },
  { role: 'user', text: '好的，帮我看看' },
  { role: 'assistant', text: '315ml 大容量装有货，日本免税店价 ¥33,000 JPY。我帮你计算了到手价约 ¥1,780 CNY，已加入推荐清单。' },
]

export async function seedTestMessages(): Promise<number> {
  const now = Date.now()
  const messages: ChatMessage[] = []

  for (let i = 0; i < Math.min(SEED_COUNT, seedConversation.length); i++) {
    const conv = seedConversation[i]
    messages.push({
      id: `seed_${i}_${now}`,
      role: conv.role,
      content: [{ type: 'text', text: conv.text }],
      // 每条消息间隔 30 秒，从 15 分钟前开始
      timestamp: now - (SEED_COUNT - i) * 30_000,
    })
  }

  await chatStorage.saveMessages(messages)
  return messages.length
}

export async function clearTestMessages(): Promise<void> {
  // 清除所有 seed_ 开头的消息 — 通过逐条删除
  const recent = await chatStorage.getRecentMessages(100)
  for (const msg of recent) {
    if (msg.id.startsWith('seed_')) {
      await chatStorage.deleteMessage(msg.id)
    }
  }
}

/** 清除所有消息（包括非 seed 消息），用于 E2E 测试环境重置 */
export async function clearAllMessages(): Promise<void> {
  await chatStorage.clearAllMessages()
}

/** 注入含富卡片的购物链路对话（8 条消息） */
export async function seedRichCardMessages(): Promise<number> {
  const now = Date.now()
  const baseTime = now - 300_000

  const messages: ChatMessage[] = [
    // 1. 用户搜索
    {
      id: `seed_rich_0_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '帮我找一些适合敏感肌的防晒和护肤品' }],
      timestamp: baseTime,
    },
    // 2. AI 回复商品列表
    {
      id: `seed_rich_1_${now}`,
      role: 'assistant',
      content: [
        { type: 'text', text: '为你找到了以下适合敏感肌的热门产品：' },
        {
          type: 'product_list',
          products: [
            {
              productId: 'SPU001',
              productName: 'Winona Clear Sunscreen SPF50+ PA++++',
              imageUrl: 'https://placehold.co/200x200/FFF0F5/333?text=SPU001',
              originalPrice: 29.99,
              originalCurrency: 'USD',
              estimatedTotalPrice: 41.56,
              displayCurrency: 'USD',
              estimatedDeliveryDays: '7-12 business days',
              authenticity: '官方授权',
              stockStatus: 'in_stock',
              recommendReason: '敏感肌专用，温和不刺激',
            },
            {
              productId: 'SPU002',
              productName: 'Biohyalux Hyaluronic Acid Ampoule',
              imageUrl: 'https://placehold.co/200x200/FFF0F5/333?text=SPU002',
              originalPrice: 25,
              originalCurrency: 'USD',
              estimatedTotalPrice: 36.5,
              displayCurrency: 'USD',
              estimatedDeliveryDays: '7-12 business days',
              authenticity: '官方授权',
              stockStatus: 'in_stock',
              recommendReason: '玻尿酸密集补水',
            },
            {
              productId: 'SPU003',
              productName: 'Winona Soothing Moisturizer Cream',
              imageUrl: 'https://placehold.co/200x200/FFF0F5/333?text=SPU003',
              originalPrice: 32,
              originalCurrency: 'USD',
              estimatedTotalPrice: 44.8,
              displayCurrency: 'USD',
              estimatedDeliveryDays: '7-12 business days',
              authenticity: '官方授权',
              stockStatus: 'low_stock',
              recommendReason: '深层保湿舒缓修护',
            },
          ],
        },
      ],
      timestamp: baseTime + 15_000,
    },
    // 3. 用户加购
    {
      id: `seed_rich_2_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '帮我把第一个防晒霜加入购物车' }],
      timestamp: baseTime + 60_000,
    },
    // 4. AI 回复加购确认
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
    // 5. 用户结算
    {
      id: `seed_rich_4_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '直接结算吧' }],
      timestamp: baseTime + 130_000,
    },
    // 6. AI 回复结算预览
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
        { type: 'text', text: '请确认以上订单信息，价格在 30 分钟内有效。' },
      ],
      timestamp: baseTime + 160_000,
    },
    // 7. 用户继续对话
    {
      id: `seed_rich_6_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '我再想想，先不付款了，有没有什么优惠活动？' }],
      timestamp: baseTime + 220_000,
    },
    // 8. AI 文本回复
    {
      id: `seed_rich_7_${now}`,
      role: 'assistant',
      content: [
        {
          type: 'text',
          text: '没问题！目前有新人首单立减 $5 的活动，满 $50 还可以享受包邮优惠。你可以再挑一件凑单哦～',
        },
      ],
      timestamp: baseTime + 250_000,
    },
  ]

  await chatStorage.saveMessages(messages)
  return messages.length
}

/** 注入长文本消息（2 条），AI 回复超过 200 字触发折叠 */
export async function seedLongTextMessages(): Promise<number> {
  const now = Date.now()
  const baseTime = now - 120_000

  const longText =
    '薇诺娜清透防晒乳 SPF50+ PA++++ 是专为敏感肌肤研发的高倍防晒产品。' +
    '它采用了物理防晒与化学防晒相结合的配方，能够有效阻挡 UVA 和 UVB 紫外线对皮肤的伤害。' +
    '产品质地轻薄透气，涂抹后不会出现假白或搓泥的现象，非常适合日常通勤和户外活动使用。' +
    '其核心成分包括青刺果油、马齿苋提取物和透明质酸钠，这些天然植物萃取成分能够在防晒的同时为肌肤提供舒缓和保湿的双重功效。' +
    '青刺果油富含不饱和脂肪酸，可以修护肌肤屏障；马齿苋提取物具有抗炎镇静的作用，有效缓解日晒后的泛红和不适感。' +
    '经过多项皮肤科临床测试验证，该产品对敏感肌、干性肌肤以及易过敏人群均具有良好的耐受性。' +
    '使用时建议在出门前 15 分钟均匀涂抹于面部和颈部，用量约为一枚硬币大小，每隔 2-3 小时补涂一次效果更佳。' +
    '包装采用 50ml 便携管装设计，方便随身携带。' +
    '目前海外直邮价格仅需 $29.99，加上运费和关税到手价约 $41.56，相比国内专柜价格优惠了将近 30%，性价比非常高'

  const messages: ChatMessage[] = [
    {
      id: `seed_long_0_${now}`,
      role: 'user',
      content: [{ type: 'text', text: '详细介绍一下薇诺娜防晒霜' }],
      timestamp: baseTime,
    },
    {
      id: `seed_long_1_${now}`,
      role: 'assistant',
      content: [{ type: 'text', text: longText }],
      timestamp: baseTime + 30_000,
    },
  ]

  await chatStorage.saveMessages(messages)
  return messages.length
}

/** 注入 120 条交替对话，用于压力测试和搜索测试 */
export async function seedManyMessages(): Promise<number> {
  const now = Date.now()
  const topics = ['Nike Dunk', 'SK-II 神仙水', '敏感肌防晒', 'New Balance 530', '玻尿酸面膜']
  const messages: ChatMessage[] = []

  for (let i = 0; i < 120; i++) {
    const topic = topics[Math.floor(i / 2) % topics.length]
    const round = Math.floor(i / (topics.length * 2)) + 1
    const isUser = i % 2 === 0

    messages.push({
      id: `seed_many_${i}_${now}`,
      role: isUser ? 'user' : 'assistant',
      content: [
        {
          type: 'text',
          text: isUser
            ? `我想了解 ${topic} 的更多信息 (第${round}轮)`
            : `关于 ${topic}，这是一款非常受欢迎的产品。它在海外市场有着极高的口碑和销量，目前我们平台提供官方授权渠道直邮，保证正品。如果你感兴趣，可以加入购物车或者继续了解更多详情。`,
        },
      ],
      timestamp: now - (120 - i) * 30_000,
    })
  }

  await chatStorage.saveMessages(messages)
  return messages.length
}
