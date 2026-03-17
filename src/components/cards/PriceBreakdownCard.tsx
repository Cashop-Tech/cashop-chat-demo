import React from 'react'
import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { PriceBreakdownData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = { breakdown: PriceBreakdownData }

export function PriceBreakdownCard({ breakdown }: Props) {
  const { t } = useTranslation()

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <Text className="text-sm font-semibold text-gray-900 mb-3">{t('priceBreakdown.title')}</Text>
      <View className="gap-y-1.5">
        {breakdown.items.map((item, i) => (
          <View key={i} className="flex-row justify-between">
            <Text className="text-sm text-gray-500">{item.label}</Text>
            <Text className="text-sm text-gray-700">{formatPrice(item.amount, breakdown.currency)}</Text>
          </View>
        ))}
        <View className="border-t border-chat-border pt-2 mt-1 flex-row justify-between">
          <Text className="text-sm font-semibold text-gray-900">{t('checkout.total')}</Text>
          <Text className="text-base font-bold text-gray-900">{formatPrice(breakdown.total, breakdown.currency)}</Text>
        </View>
      </View>
    </View>
  )
}
