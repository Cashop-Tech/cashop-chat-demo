import React from 'react'
import { View, Text } from 'react-native'

type Props = { text: string }

export function DisclaimerCard({ text }: Props) {
  return (
    <View className="mt-1 w-full">
      <Text className="text-xs text-gray-400 leading-4">{text}</Text>
    </View>
  )
}
