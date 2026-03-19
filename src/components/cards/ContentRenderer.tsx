import React from 'react'
import { Image } from 'react-native'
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
import { ShoppingCartCard } from './ShoppingCartCard'

type Props = {
  content: ChatContent
  onProductPress?: (productId: string) => void
  onAddToCart?: (productName: string) => void
  onActionConfirm?: (actionId: string) => void
  onActionCancel?: (actionId: string) => void
}

export function ContentRenderer({ content, onProductPress, onAddToCart, onActionConfirm, onActionCancel }: Props) {
  switch (content.type) {
    case 'text':
      return null
    case 'product_card':
      return <ProductCard product={content.product} onPress={onProductPress} onAddToCart={onAddToCart} />
    case 'product_list':
      return <ProductList products={content.products} onProductPress={onProductPress} />
    case 'action_confirm':
      return <ActionConfirmCard action={content.action} onConfirm={onActionConfirm} onCancel={onActionCancel} />
    case 'checkout_card':
      return <CheckoutCard checkout={content.checkout} onConfirm={onActionConfirm} />
    case 'shopping_cart':
      return <ShoppingCartCard cart={content.cart} onCheckout={onActionConfirm} />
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
    case 'image':
      return <Image source={{ uri: content.uri }} className="mt-2 w-full aspect-square rounded-xl bg-gray-100" resizeMode="cover" />
    case 'quick_replies':
    case 'feedback_request':
      return null
    default: {
      const _exhaustive: never = content
      return null
    }
  }
}
