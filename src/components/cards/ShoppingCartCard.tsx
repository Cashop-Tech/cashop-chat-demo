import React, { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import type { ShoppingCartData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = {
  cart: ShoppingCartData
  onCheckout?: (actionId: string) => void
}

export function ShoppingCartCard({ cart, onCheckout }: Props) {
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
