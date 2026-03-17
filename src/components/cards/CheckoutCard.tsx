import React, { useState, useEffect } from 'react'
import { View, Text, Pressable, Image } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import type { CheckoutCardData } from '@/types/chat'
import { formatPrice, formatCountdown } from '@/utils/format'

type Props = {
  checkout: CheckoutCardData
  onConfirm?: (actionId: string) => void
  onCancel?: (actionId: string) => void
}

export function CheckoutCard({ checkout, onConfirm, onCancel }: Props) {
  const { t } = useTranslation()
  const [countdown, setCountdown] = useState(formatCountdown(checkout.priceValidUntil))

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(formatCountdown(checkout.priceValidUntil))
    }, 1000)
    return () => clearInterval(timer)
  }, [checkout.priceValidUntil])

  const { priceBreakdown } = checkout

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <Text className="text-sm font-semibold text-gray-900 mb-3">{t('checkout.title')}</Text>

      <View className="flex-row items-center gap-x-3 mb-3">
        <Image source={{ uri: checkout.imageUrl }} className="w-14 h-14 rounded-lg bg-gray-100" />
        <View className="flex-1">
          <Text className="text-sm text-gray-900" numberOfLines={1}>{checkout.productName}</Text>
          <Text className="text-lg font-bold text-gray-900">{formatPrice(checkout.estimatedTotalPrice)}</Text>
        </View>
      </View>

      <View className="bg-gray-50 rounded-lg p-3 mb-3 gap-y-1">
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.productPrice')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.productPrice)}</Text></View>
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.shippingFee')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.shippingFee)}</Text></View>
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.estimatedDuty')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.estimatedDuty)}</Text></View>
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.serviceFee')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.serviceFee)}</Text></View>
        <View className="border-t border-chat-border mt-1 pt-1 flex-row justify-between">
          <Text className="text-sm font-semibold text-gray-900">{t('checkout.total')}</Text>
          <Text className="text-sm font-bold text-gray-900">{formatPrice(checkout.estimatedTotalPrice)}</Text>
        </View>
      </View>

      <View className="bg-gray-50 rounded-lg p-3 mb-3">
        <View className="flex-row items-center gap-x-1 mb-1"><Ionicons name="location-outline" size={12} color="#6B7280" /><Text className="text-xs text-gray-500">{checkout.address.name} {checkout.address.phone}</Text></View>
        <Text className="text-xs text-gray-700">{checkout.address.addressLine}</Text>
      </View>

      <View className="flex-row items-center justify-between mb-3">
        <Text className="text-xs text-gray-400">{t('checkout.priceValidUntil')} {countdown}</Text>
        <View className="flex-row items-center gap-x-0.5"><Ionicons name="cube-outline" size={12} color="#9CA3AF" /><Text className="text-xs text-gray-400"> {checkout.estimatedDeliveryDays}</Text></View>
      </View>

      <View className="flex-row gap-x-3">
        <Pressable onPress={() => onConfirm?.(checkout.actionId)} className="flex-1 bg-chat-user rounded-lg py-3 items-center">
          <Text className="text-white font-semibold">{t('action.confirmPayment')}</Text>
        </Pressable>
        <Pressable onPress={() => onCancel?.(checkout.actionId)} className="border border-chat-border rounded-lg px-4 py-3 items-center">
          <Text className="text-gray-600 text-sm">{t('action.modify')}</Text>
        </Pressable>
      </View>
    </View>
  )
}
