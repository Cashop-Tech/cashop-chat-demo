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
