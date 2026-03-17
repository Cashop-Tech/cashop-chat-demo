import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import type { SizeRecommendData } from '@/types/chat'

type Props = { size: SizeRecommendData }

export function SizeRecommendCard({ size }: Props) {
  const { t } = useTranslation()

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <Text className="text-sm font-semibold text-gray-900 mb-2">{t('size.title')}</Text>
      <View className="bg-chat-info/10 rounded-lg px-3 py-2 mb-3">
        <Text className="text-xs text-gray-500">{t('size.recommended')}</Text>
        <Text className="text-base font-bold text-chat-info">{size.recommendedSize}</Text>
      </View>
      <Text className="text-xs font-medium text-gray-500 mb-1">{t('size.sizeChart')}</Text>
      <View className="bg-gray-50 rounded-lg p-2 mb-3">
        {size.sizeChart.map((row, i) => (
          <View key={i} className={`flex-row justify-between py-1 ${row.size.includes(size.recommendedSize.split(' ')[0]) ? 'bg-chat-info/5' : ''}`}>
            <Text className="text-xs text-gray-700 flex-1">{row.size}</Text>
            {row.length && <Text className="text-xs text-gray-500">{row.length}</Text>}
          </View>
        ))}
      </View>
      <View className="bg-yellow-50 rounded-lg px-3 py-2">
        <View className="flex-row items-center gap-x-1"><Ionicons name="bulb-outline" size={12} color="#854D0E" /><Text className="text-xs text-yellow-800">{size.reason}</Text></View>
      </View>
    </View>
  )
}
