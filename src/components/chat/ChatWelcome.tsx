import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'

type Props = {
  onQuickAction: (action: string) => void
}

const QUICK_ACTIONS = [
  { key: 'find', emoji: '🔍' },
  { key: 'logistics', emoji: '📦' },
  { key: 'outfit', emoji: '👗' },
  { key: 'size', emoji: '📏' },
] as const

export function ChatWelcome({ onQuickAction }: Props) {
  const { t } = useTranslation()

  return (
    <View className="flex-1 items-center justify-center px-8">
      <Text className="text-4xl mb-2">🤖</Text>
      <Text className="text-lg font-semibold text-gray-900 mb-1">
        {t('chat.welcome')}
      </Text>

      <View className="flex-row flex-wrap justify-center gap-x-3 gap-y-3 mt-6 mb-8">
        {QUICK_ACTIONS.map((action) => (
          <Pressable
            key={action.key}
            onPress={() => onQuickAction(action.key)}
            className="w-[72px] h-[72px] bg-gray-50 rounded-2xl items-center justify-center active:bg-gray-100"
          >
            <Text className="text-xl mb-1">{action.emoji}</Text>
            <Text className="text-xs text-gray-700">
              {t(`chat.quickActions.${action.key}`)}
            </Text>
          </Pressable>
        ))}
      </View>

      <View className="bg-gray-50 rounded-xl px-4 py-3 w-full">
        <Text className="text-xs text-gray-400 mb-1">💡 {t('chat.tryAsk')}</Text>
        <Text className="text-sm text-gray-600">{t('chat.tryAskExample')}</Text>
      </View>
    </View>
  )
}
