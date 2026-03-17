import React from 'react'
import { View, Text, Image } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { OrderCardData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = { order: OrderCardData }

export function OrderCard({ order }: Props) {
  const { t } = useTranslation()

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-sm font-semibold text-gray-900">{t('order.title')} #{order.orderNo}</Text>
        <View className="bg-chat-info/10 rounded-full px-2 py-0.5">
          <Text className="text-xs text-chat-info">{order.status}</Text>
        </View>
      </View>
      {order.items.map((item, i) => (
        <View key={i} className="flex-row items-center gap-x-3 mb-2">
          <Image source={{ uri: item.imageUrl }} className="w-12 h-12 rounded-lg bg-gray-100" />
          <View className="flex-1">
            <Text className="text-sm text-gray-900" numberOfLines={1}>{item.productName}</Text>
            <Text className="text-xs text-gray-400">x{item.qty}</Text>
          </View>
          <Text className="text-sm font-medium text-gray-900">{formatPrice(item.price, order.displayCurrency)}</Text>
        </View>
      ))}
      <View className="border-t border-chat-border pt-2 flex-row justify-between">
        <Text className="text-sm text-gray-500">{t('checkout.total')}</Text>
        <Text className="text-sm font-bold text-gray-900">{formatPrice(order.totalPrice, order.displayCurrency)}</Text>
      </View>
    </View>
  )
}
