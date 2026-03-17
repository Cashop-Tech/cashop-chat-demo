import React, { useState } from 'react'
import { View, Pressable, Text } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useTranslation } from 'react-i18next'

type Props = {
  messageId: string
  onFeedback?: (messageId: string, feedback: 'positive' | 'negative', reason?: string) => void
}

const NEGATIVE_REASONS = [
  'inaccurate',
  'wrongPrice',
  'misunderstood',
  'other',
] as const

export function FeedbackButtons({ messageId, onFeedback }: Props) {
  const [state, setState] = useState<'idle' | 'positive' | 'negative' | 'expanded'>('idle')
  const { t } = useTranslation()

  if (state === 'positive') {
    return (
      <View className="flex-row items-center gap-x-1 mt-1">
        <Ionicons name="thumbs-up" size={12} color="#22C55E" />
        <Text className="text-xs text-chat-success">{t('chat.feedback.helpful')}</Text>
      </View>
    )
  }

  if (state === 'negative') {
    return (
      <View className="flex-row items-center gap-x-1 mt-1">
        <Ionicons name="thumbs-down" size={12} color="#9CA3AF" />
        <Text className="text-xs text-gray-400">{t('chat.feedback.notHelpful')}</Text>
      </View>
    )
  }

  if (state === 'expanded') {
    return (
      <View className="mt-2 gap-y-1">
        {NEGATIVE_REASONS.map((reason) => (
          <Pressable
            key={reason}
            onPress={() => {
              onFeedback?.(messageId, 'negative', reason)
              setState('negative')
            }}
            className="bg-gray-50 rounded-lg px-3 py-1.5"
          >
            <Text className="text-xs text-gray-600">
              {t(`chat.feedback.reasons.${reason}`)}
            </Text>
          </Pressable>
        ))}
      </View>
    )
  }

  return (
    <View className="flex-row items-center gap-x-3 mt-1">
      <Pressable
        onPress={() => {
          onFeedback?.(messageId, 'positive')
          setState('positive')
        }}
      >
        <Ionicons name="thumbs-up-outline" size={14} color="#D1D5DB" />
      </Pressable>
      <Pressable onPress={() => setState('expanded')}>
        <Ionicons name="thumbs-down-outline" size={14} color="#D1D5DB" />
      </Pressable>
    </View>
  )
}
