import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'
import { ChatPanel } from '@/components/chat/ChatPanel'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-chat-border">
        <View className="flex-row items-center gap-x-2">
          <Ionicons name="chatbubble-ellipses" size={20} color="#000" />
          <Text className="text-base font-semibold text-gray-900">{t('chat.title')}</Text>
        </View>
        <Pressable>
          <Ionicons name="time-outline" size={22} color="#374151" />
        </Pressable>
      </View>

      {/* Chat — 键盘/面板逻辑全部在内部处理 */}
      <ChatPanel />
    </View>
  )
}
