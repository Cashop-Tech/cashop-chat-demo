import React from 'react'
import { View, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

export default function CategoryScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View className="flex-1 bg-white items-center justify-center" style={{ paddingTop: insets.top }}>
      <Ionicons name="grid-outline" size={40} color="#9CA3AF" style={{ marginBottom: 16 }} />
      <Text className="text-lg font-semibold text-gray-900">{t('tabs.category')}</Text>
      <Text className="text-sm text-gray-400 mt-2">{t('placeholder.pageDescription')}</Text>
    </View>
  )
}
