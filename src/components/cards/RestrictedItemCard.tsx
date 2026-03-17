import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import type { RestrictedItemData } from '@/types/chat'

type Props = { warning: RestrictedItemData }

export function RestrictedItemCard({ warning }: Props) {
  const { t } = useTranslation()

  return (
    <View className="mt-2 w-full bg-chat-error/5 rounded-xl border border-chat-error/30 p-4">
      <View className="flex-row items-center gap-x-2 mb-2">
        <Ionicons name="alert-circle" size={20} color="#EF4444" />
        <Text className="text-sm font-semibold text-chat-error">{t('restricted.title')}</Text>
      </View>
      <Text className="text-sm text-gray-700 mb-1">{t('restricted.description')}</Text>
      <Text className="text-sm text-chat-error font-medium">{warning.reason}</Text>
      <Text className="text-xs text-gray-400 mt-1">{t('restricted.category')}{warning.category}</Text>
    </View>
  )
}
