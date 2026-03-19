import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

type Props = {
  onQuickAction: (action: string) => void
}

const QUICK_ACTIONS = [
  { key: 'find', icon: 'search-outline' as const },
  { key: 'logistics', icon: 'cube-outline' as const },
  { key: 'outfit', icon: 'shirt-outline' as const },
  { key: 'size', icon: 'resize-outline' as const },
] as const

export function ChatWelcome({ onQuickAction }: Props) {
  const { t } = useTranslation()

  return (
    <View testID="welcome-container" className="flex-1 items-center justify-center px-8">
      <Ionicons name="chatbubble-ellipses" size={36} color="#000" />
      <Text className="text-lg font-semibold text-gray-900 mb-1 mt-2">
        {t('chat.welcome')}
      </Text>

      <View className="flex-row flex-wrap justify-center gap-x-3 gap-y-3 mt-6 mb-8">
        {QUICK_ACTIONS.map((action) => (
          <Pressable
            key={action.key}
            onPress={() => onQuickAction(action.key)}
            className="w-[72px] h-[72px] bg-gray-50 rounded-2xl items-center justify-center active:bg-gray-100"
          >
            <Ionicons name={action.icon} size={22} color="#374151" style={{ marginBottom: 4 }} />
            <Text className="text-xs text-gray-700">
              {t(`chat.quickActions.${action.key}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="bg-gray-50 rounded-xl px-4 py-3 w-full">
        <View className="flex-row items-center gap-x-1 mb-1">
          <Ionicons name="bulb-outline" size={12} color="#9CA3AF" />
          <Text className="text-xs text-gray-400">{t('chat.tryAsk')}</Text>
        </View>
        <Text className="text-sm text-gray-600">{t('chat.tryAskExample')}</Text>
      </View>
    </View>
  )
}
