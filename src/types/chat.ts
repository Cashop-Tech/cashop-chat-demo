export type ChatMessage = {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: ChatContent[]
  timestamp: number
  status?: 'sending' | 'sent' | 'failed' | 'streaming'
}

export type ChatContent =
  | { type: 'text'; text: string }
  | { type: 'product_card'; product: ProductCardData }
  | { type: 'product_list'; products: ProductCardData[] }
  | { type: 'order_card'; order: OrderCardData }
  | { type: 'logistics_card'; logistics: MultiSegmentLogisticsData }
  | { type: 'action_confirm'; action: ActionConfirmData }
  | { type: 'checkout_card'; checkout: CheckoutCardData }
  | { type: 'shopping_cart'; cart: ShoppingCartData }
  | { type: 'size_recommendation'; size: SizeRecommendData }
  | { type: 'duty_calculator'; duty: DutyCalculatorData }
  | { type: 'shipping_compare'; options: ShippingOptionData[] }
  | { type: 'price_breakdown'; breakdown: PriceBreakdownData }
  | { type: 'restricted_item_warning'; warning: RestrictedItemData }
  | { type: 'disclaimer'; text: string }
  | { type: 'system_notification'; notification: SystemNotification }
  | { type: 'quick_replies'; replies: QuickReply[] }
  | { type: 'feedback_request'; messageId: string }
  | { type: 'image'; uri: string }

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
  displayCurrency: string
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

export type CheckoutCardData = {
  productName?: string
  imageUrl?: string
  originalPrice?: number
  originalCurrency?: string
  estimatedTotalPrice: number
  displayCurrency: string
  priceBreakdown: {
    productPrice: number
    shippingFee: number
    estimatedDuty: number
    serviceFee: number
  }
  address?: {
    name: string
    phone: string
    addressLine: string
  }
  estimatedDeliveryDays: string
  priceValidUntil?: number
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
