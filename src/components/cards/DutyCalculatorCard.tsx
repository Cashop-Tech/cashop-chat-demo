import React from 'react'
import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import type { DutyCalculatorData } from '@/types/chat'
import { formatPrice } from '@/utils/format'

type Props = { duty: DutyCalculatorData }

export function DutyCalculatorCard({ duty }: Props) {
  const { t } = useTranslation()

  return (
    <View className="mt-2 w-full bg-white rounded-xl border border-chat-border p-4">
      <Text className="text-sm font-semibold text-gray-900 mb-3">{t('duty.title')}</Text>
      <View className="gap-y-2">
        <View className="flex-row justify-between"><Text className="text-sm text-gray-500">{t('duty.category')}</Text><Text className="text-sm text-gray-700">{duty.category}</Text></View>
        <View className="flex-row justify-between"><Text className="text-sm text-gray-500">{t('duty.rate')}</Text><Text className="text-sm text-gray-700">{duty.dutyRate}</Text></View>
        <View className="flex-row justify-between border-t border-chat-border pt-2">
          <Text className="text-sm font-medium text-gray-900">{t('duty.estimated')}</Text>
          <Text className="text-sm font-bold text-chat-warning">{formatPrice(duty.estimatedDuty)}</Text>
        </View>
      </View>
      <Text className="text-xs text-gray-400 mt-2">{duty.disclaimer}</Text>
    </View>
  )
}
