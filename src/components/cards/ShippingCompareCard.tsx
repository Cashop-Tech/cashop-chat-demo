import React from 'react'
import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { ShippingOptionData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = { options: ShippingOptionData[] }

export function ShippingCompareCard({ options }: Props) {
  const { t } = useTranslation()

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <Text className="text-sm font-semibold text-gray-900 mb-3">{t('shipping.title')}</Text>
      <View className="gap-y-2">
        {options.map((opt, i) => (
          <View key={i} className="bg-gray-50 rounded-lg p-3">
            <View className="flex-row justify-between items-center mb-1">
              <Text className="text-sm font-medium text-gray-900">{opt.method}</Text>
              <Text className="text-sm font-bold text-gray-900">{formatPrice(opt.price)}</Text>
            </View>
            <Text className="text-xs text-gray-500 mb-1">⏱ {opt.estimatedDays}</Text>
            <View className="flex-row flex-wrap gap-x-1">
              {opt.features.map((f, j) => (
                <Text key={j} className="text-xs text-chat-info">• {f}</Text>
              ))}
            </View>
          </View>
        ))}
      </View>
    </View>
  )
}
