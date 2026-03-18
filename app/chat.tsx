import React, { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { ChatPanel } from '@/components/chat/ChatPanel'
import { ChatSearchBar } from '@/components/chat/ChatSearchBar'

export default function ChatScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()
  const router = useRouter()
  const [showSearch, setShowSearch] = useState(false)

  if (showSearch) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <ChatSearchBar onClose={() => setShowSearch(false)} />
      </View>
    )
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#FFFFFF', paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-chat-border">
        <Pressable onPress={() => router.back()} className="w-8 h-8 items-center justify-center">
          <Ionicons name="chevron-back" size={24} color="#374151" />
        </Pressable>
        <Text className="text-base font-semibold text-gray-900">{t('chat.title')}</Text>
        <Pressable onPress={() => setShowSearch(true)} className="w-8 h-8 items-center justify-center">
          <Ionicons name="search-outline" size={20} color="#374151" />
        </Pressable>
      </View>

      <ChatPanel />
    </View>
  )
}
