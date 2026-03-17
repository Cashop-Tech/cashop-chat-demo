import React from 'react'
import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { MultiSegmentLogisticsData } from '@/types/chat'

type Props = { logistics: MultiSegmentLogisticsData }

const STATUS_COLORS = {
  completed: { dot: 'bg-chat-success', line: 'bg-chat-success', text: 'text-gray-700' },
  in_progress: { dot: 'bg-chat-info', line: 'bg-gray-200', text: 'text-chat-info font-medium' },
  pending: { dot: 'bg-gray-300', line: 'bg-gray-200', text: 'text-gray-400' },
}

export function LogisticsCard({ logistics }: Props) {
  const { t } = useTranslation()

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <View className="flex-row justify-between items-center mb-3">
        <Text className="text-sm font-semibold text-gray-900">{t('logistics.title')}</Text>
        <Text className="text-xs text-gray-400">{t('logistics.estimatedArrival')} {logistics.estimatedArrival}</Text>
      </View>
      {logistics.segments.map((seg, i) => {
        const colors = STATUS_COLORS[seg.status]
        const isLast = i === logistics.segments.length - 1
        return (
          <View key={i} className="flex-row">
            <View className="items-center mr-3">
              <View className={`w-3 h-3 rounded-full ${colors.dot}`} />
              {!isLast && <View className={`w-0.5 flex-1 min-h-[24px] ${colors.line}`} />}
            </View>
            <View className="flex-1 pb-3">
              <Text className={`text-sm ${colors.text}`}>{seg.label}</Text>
              {seg.timestamp && <Text className="text-xs text-gray-400 mt-0.5">{seg.timestamp}</Text>}
            </View>
          </View>
        )
      })}
    </View>
  )
}
