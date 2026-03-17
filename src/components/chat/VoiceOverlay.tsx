import React from 'react'
import { View, Text } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Ionicons } from '@expo/vector-icons'

type Props = {
  isRecording: boolean
  isCancelling: boolean
}

export function VoiceOverlay({ isRecording, isCancelling }: Props) {
  const { t } = useTranslation()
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
          {isCancelling ? t('chat.releaseToCancel') : t('chat.recording')}
        </Text>
      </View>
    </View>
  )
}
