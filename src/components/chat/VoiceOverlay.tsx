import React from 'react'
import { View, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  isRecording: boolean
  isCancelling: boolean
}

export function VoiceOverlay({ isRecording, isCancelling }: Props) {
  if (!isRecording) return null

  return (
    <View className="absolute inset-0 items-center justify-center z-50" pointerEvents="none">
      <View className={`w-40 h-40 rounded-2xl items-center justify-center ${
        isCancelling ? 'bg-red-500/90' : 'bg-black/70'
      }`}>
        <Ionicons
          name={isCancelling ? 'close-circle' : 'mic'}
          size={48}
          color="white"
        />
        <Text className="text-white text-sm mt-3 font-medium">
          {isCancelling ? '松开取消' : '正在录音...'}
        </Text>
      </View>
    </View>
  )
}
