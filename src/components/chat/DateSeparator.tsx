import React from 'react'
import { View, Text } from 'react-native'

type Props = { label: string }

export function DateSeparator({ label }: Props) {
  return (
    <View className="items-center py-3">
      <View className="bg-gray-100 rounded-full px-3 py-1">
        <Text className="text-[11px] text-gray-400">{label}</Text>
      </View>
    </View>
  )
}
