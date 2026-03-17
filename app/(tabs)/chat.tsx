import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { ChatPanel } from '@/components/chat/ChatPanel'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-chat-border">
        <View className="flex-row items-center gap-x-2">
          <Text className="text-lg">🤖</Text>
          <Text className="text-base font-semibold text-gray-900">{t('chat.title')}</Text>
        </View>
        <Pressable>
          <Text className="text-lg">📋</Text>
        </Pressable>
      </View>

      {/* Chat */}
      <ChatPanel />
    </View>
  )
}
