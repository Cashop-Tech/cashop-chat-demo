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
  const [acted, setActed] = useState<'confirmed' | 'cancelled' | null>(null)
  const expired = countdown === ''

  useEffect(() => {
    const timer = setInterval(() => {
      const val = formatCountdown(checkout.priceValidUntil)
      setCountdown(val)
      if (val === '') clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [checkout.priceValidUntil])

  const { priceBreakdown, displayCurrency: cur } = checkout

  return (
    <View testID="checkout-card" className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <Text className="text-sm font-semibold text-gray-900 mb-3">{t('checkout.title')}</Text>

      <View className="flex-row items-center gap-x-3 mb-3">
        <Image source={{ uri: checkout.imageUrl }} className="w-14 h-14 rounded-lg bg-gray-100" />
        <View className="flex-1">
          <Text className="text-sm text-gray-900" numberOfLines={1}>{checkout.productName}</Text>
          <Text className="text-lg font-bold text-gray-900">{formatPrice(checkout.estimatedTotalPrice, cur)}</Text>
        </View>
      </View>

      <View className="bg-gray-50 rounded-lg p-3 mb-3 gap-y-1">
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.productPrice')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.productPrice, cur)}</Text></View>
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.shippingFee')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.shippingFee, cur)}</Text></View>
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.estimatedDuty')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.estimatedDuty, cur)}</Text></View>
        <View className="flex-row justify-between"><Text className="text-xs text-gray-500">{t('checkout.serviceFee')}</Text><Text className="text-xs text-gray-700">{formatPrice(priceBreakdown.serviceFee, cur)}</Text></View>
        <View className="border-t border-chat-border mt-1 pt-1 flex-row justify-between">
          <Text className="text-sm font-semibold text-gray-900">{t('checkout.total')}</Text>
          <Text className="text-sm font-bold text-gray-900">{formatPrice(checkout.estimatedTotalPrice, cur)}</Text>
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

      {acted ? (
        <View className="flex-row items-center justify-center py-3 gap-x-1">
          <Ionicons
            name={acted === 'confirmed' ? 'checkmark-circle' : 'close-circle'}
            size={16}
            color={acted === 'confirmed' ? '#22C55E' : '#9CA3AF'}
          />
          <Text className={`text-sm font-medium ${acted === 'confirmed' ? 'text-chat-success' : 'text-gray-400'}`}>
            {acted === 'confirmed' ? t('action.confirmPayment') : t('action.cancel')}
          </Text>
        </View>
      ) : (
        <View className="flex-row gap-x-3">
          <Pressable
            testID="checkout-confirm-btn"
            onPress={() => { if (expired) return; setActed('confirmed'); onConfirm?.(checkout.actionId) }}
            className={`flex-1 rounded-lg py-3 items-center ${expired ? 'bg-gray-300' : 'bg-chat-user'}`}
            disabled={expired}
          >
            <Text className="text-white font-semibold">{t('action.confirmPayment')}</Text>
          </Pressable>
          <Pressable
            onPress={() => { setActed('cancelled'); onCancel?.(checkout.actionId) }}
            className="border border-chat-border rounded-lg px-4 py-3 items-center"
          >
            <Text className="text-gray-600 text-sm">{t('action.modify')}</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}
