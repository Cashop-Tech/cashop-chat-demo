import React from 'react'
import { View, Text, Pressable } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useRouter } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

export default function HomeScreen() {
  const insets = useSafeAreaInsets()
  const router = useRouter()
  const { t } = useTranslation()

  return (
    <View className="flex-1 bg-white" style={{ paddingTop: insets.top }}>
      <View className="flex-1 items-center justify-center">
        <Ionicons name="home-outline" size={40} color="#9CA3AF" style={{ marginBottom: 16 }} />
        <Text className="text-lg font-semibold text-gray-900">{t('tabs.home')}</Text>
        <Text className="text-sm text-gray-400 mt-2">{t('placeholder.pageDescription')}</Text>
      </View>

      {/* AI chat floating button */}
      <Pressable
        onPress={() => router.push('/chat')}
        className="absolute right-5 bottom-5 w-14 h-14 rounded-full bg-black items-center justify-center"
        style={{ shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 5 }}
      >
        <Ionicons name="chatbubble-ellipses" size={24} color="#FFFFFF" />
      </Pressable>
    </View>
  )
}
