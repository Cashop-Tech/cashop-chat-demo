import React from 'react'
import { View, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'

export default function CategoryScreen() {
  const insets = useSafeAreaInsets()
  const { t } = useTranslation()

  return (
    <View className="flex-1 bg-white items-center justify-center" style={{ paddingTop: insets.top }}>
      <Text className="text-4xl mb-4">📂</Text>
      <Text className="text-lg font-semibold text-gray-900">{t('tabs.category')}</Text>
      <Text className="text-sm text-gray-400 mt-2">{t('placeholder.pageDescription')}</Text>
    </View>
  )
}
