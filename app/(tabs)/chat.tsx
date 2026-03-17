import React from 'react'
import { View, Text, Pressable } from 'react-native'
import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'
import { ChatPanel } from '@/components/chat/ChatPanel'

const TAB_BAR_HEIGHT = 49

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const keyboard = useAnimatedKeyboard()
  const tabBarTotal = TAB_BAR_HEIGHT + insets.bottom

  const animatedStyle = useAnimatedStyle(() => {
    const kbHeight = keyboard.height.value
    // Subtract tab bar height since the chat view sits above the tab bar
    const offset = kbHeight > 0 ? kbHeight - tabBarTotal : 0
    return { paddingBottom: Math.max(0, offset) }
  })

  return (
    <Animated.View
      style={[{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top }, animatedStyle]}
    >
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

      {/* Chat */}
      <ChatPanel />
    </Animated.View>
  )
}
