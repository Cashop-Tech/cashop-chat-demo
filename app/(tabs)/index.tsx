import React, { useState, useCallback } from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'
import { seedTestMessages, clearTestMessages, clearAllMessages } from '@/services/chat-test-seed'
import { useChatStore } from '@/store/chat-store'

export default function HomeScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { t } = useTranslation()
  const [seedStatus, setSeedStatus] = useState('')

  const handleSeed = useCallback(async () => {
    try {
      setSeedStatus('seeding...')
      const n = await seedTestMessages()
      await useChatStore.getState().initMessages()
      setSeedStatus(`Seeded ${n} messages`)
    } catch (e) {
      setSeedStatus('Error')
    }
  }, [])

  const handleSeedRich = useCallback(async () => {
    try {
      setSeedStatus('seeding rich...')
      const { seedRichCardMessages } = await import('@/services/chat-test-seed')
      const n = await seedRichCardMessages()
      await useChatStore.getState().initMessages()
      setSeedStatus(`Seeded ${n} rich messages`)
    } catch (e) {
      setSeedStatus('Error')
    }
  }, [])

  const handleClearSeed = useCallback(async () => {
    try {
      await clearTestMessages()
      await useChatStore.getState().initMessages()
      setSeedStatus('Cleared')
    } catch (e) {
      setSeedStatus('Error')
    }
  }, [])

  const handleClearAll = useCallback(async () => {
    try {
      await clearAllMessages()
      await useChatStore.getState().initMessages()
      setSeedStatus('All cleared')
    } catch (e) {
      setSeedStatus('Error')
    }
  }, [])

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      <View className="flex-1 items-center justify-center">
        <Ionicons name="home-outline" size={40} color="#9CA3AF" style={{ marginBottom: 16 }} />
        <Text className="text-lg font-semibold text-gray-900">{t('tabs.home')}</Text>
        <Text className="text-sm text-gray-400 mt-2">{t('placeholder.pageDescription')}</Text>
        {__DEV__ && (
          <View className="flex-row mt-4 gap-2">
            <Pressable testID="test-seed-btn" onPress={handleSeed} className="px-3 py-1.5 bg-gray-200 rounded">
              <Text className="text-xs text-gray-600">Seed</Text>
            </Pressable>
            <Pressable testID="test-clear-btn" onPress={handleClearSeed} className="px-3 py-1.5 bg-gray-200 rounded">
              <Text className="text-xs text-gray-600">Clear</Text>
            </Pressable>
            <Pressable testID="test-seed-rich-btn" onPress={handleSeedRich} className="px-3 py-1.5 bg-gray-200 rounded">
              <Text className="text-xs text-gray-600">Rich</Text>
            </Pressable>
            <Pressable testID="test-clear-all-btn" onPress={handleClearAll} className="px-3 py-1.5 bg-red-100 rounded">
              <Text className="text-xs text-red-600">Clear All</Text>
            </Pressable>
          </View>
        )}
        {seedStatus !== '' && (
          <Text testID="test-seed-status" className="text-sm text-green-600 mt-2">{seedStatus}</Text>
        )}
      </View>

      {/* AI chat floating button */}
      <Pressable
        testID="chat-fab"
        onPress={() => router.push('/chat')}
        className="absolute right-5 bottom-5 w-14 h-14 rounded-full bg-black items-center justify-center"
        style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 }}
      >
        <Ionicons name="chatbubble-ellipses" size={24} color="#FFFFFF" />
      </Pressable>
    </View>
  )
}
